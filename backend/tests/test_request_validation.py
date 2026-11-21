import os
from unittest.mock import patch, MagicMock
import jwt
import pytest
from fastapi.testclient import TestClient

from main import app
from app.config import (
    get_max_message_length,
    get_max_history_entries,
    get_max_combined_content_length,
)
from app.limiter import rate_limiter

client = TestClient(app)

TEST_SECRET = "test-secret-key-that-is-at-least-32-bytes-long-for-sha256"


def create_token(user_id: str = "test-user-validation") -> str:
    return jwt.encode(
        {"sub": user_id, "email": f"{user_id}@example.com", "role": "authenticated"},
        TEST_SECRET,
        algorithm="HS256",
    )


@pytest.fixture(autouse=True)
def setup_env(monkeypatch):
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_SECRET)
    rate_limiter.reset()


# --- 1. Message Field Validation ---

@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply", return_value=("Standard reply", None))
def test_valid_chat_request_succeeds(mock_reply, mock_retrieve):
    """A well-formed chat request within limits must succeed (HTTP 200)."""
    resp = client.post("/api/chat", json={"message": "I have mild seasonal allergy symptoms", "mode": "chat"})
    assert resp.status_code == 200
    assert resp.json()["reply"] == "Standard reply"


def test_empty_message_rejected_with_422():
    """An empty message string must be rejected with HTTP 422."""
    resp = client.post("/api/chat", json={"message": "", "mode": "chat"})
    assert resp.status_code == 422
    assert "detail" in resp.json()


def test_whitespace_only_message_rejected_with_422():
    """A message containing only whitespace must be rejected with HTTP 422."""
    resp = client.post("/api/chat", json={"message": "   \n\t   ", "mode": "chat"})
    assert resp.status_code == 422
    assert "detail" in resp.json()
    err_text = str(resp.json()["detail"])
    assert "Message cannot be empty or whitespace only" in err_text


def test_missing_message_field_rejected_with_422():
    """A payload missing the required 'message' field must be rejected with HTTP 422."""
    resp = client.post("/api/chat", json={"mode": "chat"})
    assert resp.status_code == 422


def test_invalid_message_type_rejected_with_422():
    """Passing a non-string type (e.g. integer or dict) for message must be rejected with HTTP 422."""
    resp1 = client.post("/api/chat", json={"message": 12345, "mode": "chat"})
    assert resp1.status_code == 422

    resp2 = client.post("/api/chat", json={"message": {"text": "hello"}, "mode": "chat"})
    assert resp2.status_code == 422


def test_oversized_message_rejected_with_422():
    """Messages exceeding the maximum allowed length (default 1000) must be rejected with HTTP 422."""
    long_msg = "x" * 1001
    resp = client.post("/api/chat", json={"message": long_msg, "mode": "chat"})
    assert resp.status_code == 422
    err_text = str(resp.json()["detail"])
    assert "1000" in err_text


def test_configurable_max_message_length(monkeypatch):
    """Custom MAX_MESSAGE_LENGTH environment variable overrides default limit."""
    monkeypatch.setenv("MAX_MESSAGE_LENGTH", "400")
    assert get_max_message_length() == 400

    # 400 characters allowed
    with patch("main.retrieve_knowledge", return_value=[]), patch("main.generate_companion_reply", return_value=("OK", None)):
        resp1 = client.post("/api/chat", json={"message": "a" * 400, "mode": "chat"})
        assert resp1.status_code == 200

    # 401 characters rejected
    resp2 = client.post("/api/chat", json={"message": "a" * 401, "mode": "chat"})
    assert resp2.status_code == 422
    assert "400" in str(resp2.json()["detail"])


# --- 2. Mode and Conversation ID Validation ---

def test_invalid_mode_rejected_with_422():
    """Unsupported conversation modes must be rejected with HTTP 422."""
    resp = client.post("/api/chat", json={"message": "Hello", "mode": "unsupported_diagnosis_mode"})
    assert resp.status_code == 422


def test_oversized_conversation_id_rejected():
    """Conversation ID exceeding 100 characters must be rejected with HTTP 422."""
    resp = client.post(
        "/api/chat",
        json={"message": "Hello", "mode": "chat", "conversation_id": "c" * 101},
    )
    assert resp.status_code == 422


def test_empty_or_whitespace_conversation_id_handled_safely():
    """Empty or whitespace-only conversation_id safely normalizes to None without error."""
    with patch("main.retrieve_knowledge", return_value=[]), patch("main.generate_companion_reply", return_value=("OK", None)):
        resp = client.post(
            "/api/chat",
            json={"message": "Hello", "mode": "chat", "conversation_id": "   "},
        )
        assert resp.status_code == 200


# --- 3. Conversation History Validation & Limits ---

def test_oversized_history_entries_rejected(monkeypatch):
    """Submitting more history turns than MAX_HISTORY_ENTRIES must be rejected with HTTP 422."""
    monkeypatch.setenv("MAX_HISTORY_ENTRIES", "3")
    assert get_max_history_entries() == 3

    # 4 history turns exceeds limit of 3
    history = [
        {"role": "user", "content": f"Turn {i}"} for i in range(4)
    ]
    resp = client.post(
        "/api/chat",
        json={"message": "Next query", "mode": "chat", "history": history},
    )
    assert resp.status_code == 422
    assert "Conversation history exceeds maximum allowed entries" in str(resp.json()["detail"])


def test_history_turn_validation():
    """Individual history turns must have valid roles and non-empty content."""
    # Invalid role
    resp1 = client.post(
        "/api/chat",
        json={"message": "Hi", "history": [{"role": "admin", "content": "Bad role"}]},
    )
    assert resp1.status_code == 422

    # Empty content
    resp2 = client.post(
        "/api/chat",
        json={"message": "Hi", "history": [{"role": "user", "content": "   "}]},
    )
    assert resp2.status_code == 422

    # Content too long (>1000)
    resp3 = client.post(
        "/api/chat",
        json={"message": "Hi", "history": [{"role": "user", "content": "a" * 1001}]},
    )
    assert resp3.status_code == 422


# --- 4. Combined Request Content Limit ---

def test_combined_content_limit_enforced(monkeypatch):
    """
    Total characters across message and all history entries combined must not
    exceed MAX_COMBINED_CONTENT_LENGTH.
    """
    monkeypatch.setenv("MAX_COMBINED_CONTENT_LENGTH", "1200")
    assert get_max_combined_content_length() == 1200

    # message = 700 chars, history turn 1 = 600 chars -> total 1300 > 1200
    payload = {
        "message": "m" * 700,
        "mode": "chat",
        "history": [
            {"role": "user", "content": "h" * 600},
        ],
    }
    resp = client.post("/api/chat", json=payload)
    assert resp.status_code == 422
    assert "Combined request content" in str(resp.json()["detail"])


# --- 5. Preservation of Legitimate Healthcare Text ---

@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply")
def test_legitimate_complex_healthcare_text_preserved(mock_reply, mock_retrieve):
    """
    Legitimate clinical questions with dosages, units, punctuation, and medical terms
    must be passed into the pipeline completely intact without alteration.
    """
    mock_reply.return_value = ("Clinical context received", None)

    complex_medical_text = (
        "Patient: 68-year-old female. Meds: Metformin 500mg b.i.d., Atorvastatin 20mg q.h.s. "
        "Vitals: BP 138/86 mmHg, SpO2 97% on room air, HbA1c 6.8%. Complaining of mild lower limb edema (1+)."
    )
    resp = client.post("/api/chat", json={"message": complex_medical_text, "mode": "symptoms"})
    assert resp.status_code == 200

    # Ensure message was passed completely unmodified to companion service
    called_message = mock_reply.call_args[0][0]
    assert called_message == complex_medical_text


# --- 6. Screen Request & Profile Validation ---

def test_screen_emergency_validation():
    """Emergency screener endpoint validates minimum length and rejects empty/whitespace strings."""
    resp1 = client.post("/api/screen-emergency", json={"message": ""})
    assert resp1.status_code == 422

    resp2 = client.post("/api/screen-emergency", json={"message": "    \t\n   "})
    assert resp2.status_code == 422

    resp3 = client.post("/api/screen-emergency", json={"message": "a" * 4001})
    assert resp3.status_code == 422


def test_profile_update_validation():
    """Profile update endpoint validates display_name length and rejects whitespace-only."""
    token = create_token("user-valid-prof")
    headers = {"Authorization": f"Bearer {token}"}

    resp1 = client.put("/api/user/profile", json={"display_name": ""}, headers=headers)
    assert resp1.status_code == 422

    resp2 = client.put("/api/user/profile", json={"display_name": "    "}, headers=headers)
    assert resp2.status_code == 422

    resp3 = client.put("/api/user/profile", json={"display_name": "x" * 101}, headers=headers)
    assert resp3.status_code == 422


# --- 7. Emergency Bypass Remains Completely Intact ---

def test_emergency_query_triggers_immediate_emergency_guidance():
    """A valid emergency message immediately returns emergency response without calling AI/RAG."""
    resp = client.post(
        "/api/chat",
        json={"message": "I am having severe crushing chest pain radiating to left arm", "mode": "chat"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["emergency"] is True
    assert data["category"] == "CARDIAC"
    assert "112" in (data["helpline"] or "") or "112" in data["reply"]
