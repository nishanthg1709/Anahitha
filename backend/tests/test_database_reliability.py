"""
Regression tests for Phase 2 Batch 2.6:
Database Reliability, Privacy & Data Integrity

Covers:
1. Guest privacy guarantees (guest messages are never saved).
2. Row-Level Security (RLS) isolation and conversation collision forking.
3. Database failure resilience: chat and emergency responses must not fail or crash
   with HTTP 500 when database persistence or history retrieval encounters errors.
4. Protected endpoint error handling (history, conversations, profile, data deletion).
5. Safe data deletion without cross-user leakage.
6. Defensive copy protections preventing in-memory mutation of database records.
7. Input sanitization for database operations.
"""

import pytest
import jwt
from unittest.mock import patch
from fastapi.testclient import TestClient

from main import app
from app.database import db
from app.limiter import rate_limiter

client = TestClient(app)
TEST_JWT_SECRET = "test-secret-key-that-is-at-least-32-bytes-long-for-sha256"


def create_token(user_id: str, email: str = "test@example.com") -> str:
    return jwt.encode(
        {"sub": user_id, "email": email, "role": "authenticated"},
        TEST_JWT_SECRET,
        algorithm="HS256",
    )


@pytest.fixture(autouse=True)
def reset_state(monkeypatch):
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_JWT_SECRET)
    db.reset()
    rate_limiter.reset()


# --- 1. Guest Privacy Invariants ---

@patch("main.generate_companion_reply")
def test_guest_chat_never_stored_in_database(mock_gemini):
    mock_gemini.return_value = ("General wellness tips.", None)

    resp = client.post(
        "/api/chat",
        json={"message": "What are some general tips for healthy sleep?", "mode": "wellness"},
    )
    assert resp.status_code == 200
    assert db.total_stored_messages() == 0
    assert len(db._conversations) == 0


def test_guest_emergency_never_stored_in_database():
    resp = client.post(
        "/api/chat",
        json={"message": "Severe crushing chest pain radiating to left arm", "mode": "chat"},
    )
    assert resp.status_code == 200
    assert resp.json()["emergency"] is True
    assert "112" in resp.json()["reply"]
    assert db.total_stored_messages() == 0
    assert len(db._conversations) == 0


def test_guest_cannot_access_database_endpoints():
    endpoints = [
        ("GET", "/api/chat/history"),
        ("DELETE", "/api/chat/conversations/any-id"),
        ("DELETE", "/api/user/data"),
        ("GET", "/api/user/profile"),
        ("PUT", "/api/user/profile"),
    ]
    for method, path in endpoints:
        if method == "GET":
            r = client.get(path)
        elif method == "DELETE":
            r = client.delete(path)
        elif method == "PUT":
            r = client.put(path, json={"display_name": "Hacker"})
        assert r.status_code == 401, f"Expected 401 for guest on {method} {path}"


# --- 2. RLS Isolation & Conversation Collision Forking ---

@patch("main.generate_companion_reply")
def test_authenticated_user_chat_persists(mock_gemini):
    mock_gemini.return_value = ("Daily walking is great for cardio.", None)
    user_id = "user-alice-1"
    headers = {"Authorization": f"Bearer {create_token(user_id)}"}

    resp = client.post(
        "/api/chat",
        json={"message": "How often should I walk?", "mode": "wellness"},
        headers=headers,
    )
    assert resp.status_code == 200
    conv_id = resp.json()["conversation_id"]
    assert conv_id is not None
    assert db.total_stored_messages() == 2

    hist = db.get_user_chat_history(user_id)
    assert len(hist) == 1
    assert hist[0]["id"] == conv_id


@patch("main.generate_companion_reply")
def test_conversation_collision_forks_new_conversation_for_normal_chat(mock_gemini):
    """
    If User B sends a message claiming User A's conversation_id,
    the backend must not fail with 500 and must not overwrite User A's conversation.
    It must fork a new conversation owned by User B.
    """
    mock_gemini.return_value = ("Advice for User B.", None)
    user_a = "user-alice-1"
    user_b = "user-bob-2"

    # User A creates a conversation
    conv_a_id = db.save_chat_message(user_a, "chat", "Alice's private question", "Alice's reply")
    assert db.total_stored_messages() == 2

    # User B attempts to append to User A's conversation
    token_b = create_token(user_b)
    resp = client.post(
        "/api/chat",
        json={"message": "Bob's message targeting Alice's chat", "mode": "chat", "conversation_id": conv_a_id},
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert resp.status_code == 200
    data = resp.json()
    bob_conv_id = data["conversation_id"]

    # Bob's conversation must NOT be Alice's conversation id
    assert bob_conv_id != conv_a_id

    # Alice's conversation must still contain ONLY Alice's messages
    alice_hist = db.get_user_chat_history(user_a)
    assert len(alice_hist) == 1
    assert len(alice_hist[0]["messages"]) == 2
    assert alice_hist[0]["messages"][0]["content"] == "Alice's private question"

    # Bob's conversation belongs to Bob
    bob_hist = db.get_user_chat_history(user_b)
    assert len(bob_hist) == 1
    assert bob_hist[0]["id"] == bob_conv_id
    assert bob_hist[0]["user_id"] == user_b
    assert bob_hist[0]["messages"][0]["content"] == "Bob's message targeting Alice's chat"


def test_conversation_collision_forks_new_conversation_for_emergency():
    """
    If User B sends an emergency message with User A's conversation_id,
    User B gets immediate emergency response with 112 guidance,
    and a new conversation is forked for User B without modifying User A's chat.
    """
    user_a = "user-alice-emergency"
    user_b = "user-bob-emergency"

    conv_a_id = db.save_chat_message(user_a, "chat", "Alice prior msg", "Alice prior reply")
    assert db.total_stored_messages() == 2

    token_b = create_token(user_b)
    resp = client.post(
        "/api/chat",
        json={
            "message": "I cannot breathe and lips are turning blue",
            "mode": "chat",
            "conversation_id": conv_a_id,
        },
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["emergency"] is True
    assert "112" in data["reply"]
    bob_conv_id = data["conversation_id"]
    assert bob_conv_id != conv_a_id

    # Alice's conversation remains untouched
    alice_hist = db.get_user_chat_history(user_a)
    assert len(alice_hist) == 1
    assert len(alice_hist[0]["messages"]) == 2


# --- 3. Database Failure Resilience ---

@patch("main.db.save_chat_message")
@patch("main.generate_companion_reply")
def test_chat_succeeds_even_when_database_persistence_fails(mock_gemini, mock_save):
    """
    If the database is down or throws during message persistence,
    the user's healthcare question must still receive an answer (HTTP 200).
    """
    mock_gemini.return_value = ("You should stay hydrated and rest.", None)
    mock_save.side_effect = RuntimeError("Database connection timed out")

    user_id = "user-alice-db-down"
    headers = {"Authorization": f"Bearer {create_token(user_id)}"}

    resp = client.post(
        "/api/chat",
        json={"message": "I feel slightly fatigued today.", "mode": "wellness"},
        headers=headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "hydrated" in data["reply"]
    assert data["emergency"] is False


@patch("main.db.save_chat_message")
def test_emergency_succeeds_even_when_database_persistence_fails(mock_save):
    """
    If the database is down during an emergency, the user MUST still receive
    deterministic 112 emergency instructions without an HTTP 500 error.
    """
    mock_save.side_effect = RuntimeError("Database disk full")

    user_id = "user-alice-db-down-emergency"
    headers = {"Authorization": f"Bearer {create_token(user_id)}"}

    resp = client.post(
        "/api/chat",
        json={"message": "Severe anaphylaxis throat swelling shut", "mode": "chat"},
        headers=headers,
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["emergency"] is True
    assert "112" in data["reply"]


@patch("main.db.get_recent_conversation_messages")
@patch("main.generate_companion_reply")
def test_chat_succeeds_even_when_history_retrieval_fails(mock_gemini, mock_history):
    """
    If retrieving multi-turn history from DB fails, the chat endpoint proceeds
    safely with empty history rather than crashing.
    """
    mock_gemini.return_value = ("Drink plenty of fluids.", None)
    mock_history.side_effect = RuntimeError("Database index corrupted")

    user_id = "user-alice-hist-err"
    headers = {"Authorization": f"Bearer {create_token(user_id)}"}

    resp = client.post(
        "/api/chat",
        json={"message": "What should I drink when sick?", "mode": "chat", "conversation_id": "conv-123"},
        headers=headers,
    )
    assert resp.status_code == 200
    assert "fluids" in resp.json()["reply"]


# --- 4. Protected Database Endpoints Safe Failure Handling ---

@patch("main.db.get_user_chat_history")
def test_history_endpoint_handles_db_failure_safely(mock_hist):
    mock_hist.side_effect = RuntimeError("Database unreachable")
    headers = {"Authorization": f"Bearer {create_token('user-err-1')}"}

    resp = client.get("/api/chat/history", headers=headers)
    assert resp.status_code == 500
    assert resp.json()["detail"] == "Failed to retrieve chat history safely"


@patch("main.db.delete_conversation")
def test_delete_conversation_handles_db_failure_safely(mock_del):
    mock_del.side_effect = RuntimeError("Database deadlock")
    headers = {"Authorization": f"Bearer {create_token('user-err-2')}"}

    resp = client.delete("/api/chat/conversations/any-id", headers=headers)
    assert resp.status_code == 500
    assert resp.json()["detail"] == "Failed to delete conversation safely"


@patch("main.db.delete_user_data")
def test_delete_user_data_handles_db_failure_safely(mock_del):
    mock_del.side_effect = RuntimeError("Database connection reset")
    headers = {"Authorization": f"Bearer {create_token('user-err-3')}"}

    resp = client.delete("/api/user/data", headers=headers)
    assert resp.status_code == 500
    assert resp.json()["detail"] == "Failed to delete user data safely"


@patch("main.db.get_user_profile")
def test_get_user_profile_handles_db_failure_safely(mock_prof):
    mock_prof.side_effect = RuntimeError("Profile table locked")
    headers = {"Authorization": f"Bearer {create_token('user-err-4')}"}

    resp = client.get("/api/user/profile", headers=headers)
    assert resp.status_code == 500
    assert resp.json()["detail"] == "Failed to retrieve user profile safely"


@patch("main.db.update_user_profile")
def test_update_user_profile_handles_db_failure_safely(mock_prof):
    mock_prof.side_effect = RuntimeError("Write transaction aborted")
    headers = {"Authorization": f"Bearer {create_token('user-err-5')}"}

    resp = client.put("/api/user/profile", json={"display_name": "New Name"}, headers=headers)
    assert resp.status_code == 500
    assert resp.json()["detail"] == "Failed to update user profile safely"


# --- 5. Data Deletion Isolation & RLS Boundary ---

def test_delete_user_data_completely_isolates_users():
    user_a = "user-del-a"
    user_b = "user-del-b"

    db.save_chat_message(user_a, "chat", "A1", "Reply A1")
    db.save_chat_message(user_a, "chat", "A2", "Reply A2")
    db.save_chat_message(user_b, "chat", "B1", "Reply B1")

    assert db.total_stored_messages() == 6

    # Delete User A's data
    deleted_count = db.delete_user_data(user_a)
    assert deleted_count == 2
    assert db.total_stored_messages() == 2

    # User A has 0 history, User B has 1 conversation with 2 messages
    assert len(db.get_user_chat_history(user_a)) == 0
    b_history = db.get_user_chat_history(user_b)
    assert len(b_history) == 1
    assert len(b_history[0]["messages"]) == 2


# --- 6. Defensive Copy Protections ---

def test_returned_records_are_defensive_copies():
    user_id = "user-defensive-copy"
    conv_id = db.save_chat_message(user_id, "chat", "Original Prompt", "Original Reply")

    history = db.get_user_chat_history(user_id)
    assert len(history) == 1

    # Caller tampers with returned object
    history[0]["title"] = "HACKED_TITLE"
    history[0]["messages"][0]["content"] = "HACKED_CONTENT"

    # Verify internal DB is unchanged
    fresh_history = db.get_user_chat_history(user_id)
    assert fresh_history[0]["title"] != "HACKED_TITLE"
    assert fresh_history[0]["messages"][0]["content"] == "Original Prompt"


# --- 7. Input Sanitization ---

def test_database_handles_blank_or_invalid_inputs_cleanly():
    assert db.save_chat_message(None, "chat", "prompt", "reply") is None
    assert db.save_chat_message("", "chat", "prompt", "reply") is None
    assert db.save_chat_message("   ", "chat", "prompt", "reply") is None

    assert db.get_user_chat_history("") == []
    assert db.get_user_chat_history("   ") == []

    assert db.get_recent_conversation_messages("", "conv") == []
    assert db.get_recent_conversation_messages("user", "") == []

    assert db.delete_conversation("", "conv") is False
    assert db.delete_conversation("user", "") is False

    assert db.delete_user_data("") == 0
    assert db.delete_user_data("   ") == 0
