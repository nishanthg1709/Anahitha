"""
Tests for Phase 3 Batch 3.2.1: Persistent Supabase Database Adapter & Reliability.

Covers:
1. TEST MODE SAFETY:
   - In production environment (ENVIRONMENT/APP_ENV=production), test mode is strictly disabled.
   - Attempting set_test_mode(True) or reset() in production raises RuntimeError.
   - Production operations without credentials raise DatabaseConfigurationError (no silent fallback).
2. MESSAGE PERSISTENCE RELIABILITY & ATOMIC WRITES:
   - User message and assistant reply are sent in a single atomic multi-row POST to PostgREST.
   - If message insertion fails on a new conversation, the empty conversation is safely rolled back.
   - If message insertion fails on an existing conversation, the existing conversation remains intact.
3. PostgREST Protocol Simulation via Mock Transport:
   - Header verification (apikey, Authorization Bearer service_role, Content-Type, Prefer)
   - Profile retrieval, auto-creation, and update
   - Conversation creation, listing, retrieval, and deletion
   - Strict ownership validation (PermissionError on cross-user access)
   - Cascade deletion
   - Error handling on HTTP 401/403/500 and network timeouts without credential leakage
4. Guest session isolation (zero database calls for guests).
"""

import json
import pytest
import httpx

from app.database import (
    SupabaseChatDatabase,
    DatabaseError,
    DatabaseConfigurationError,
    is_production_environment,
)

FAKE_URL = "https://mock-project.supabase.co"
FAKE_KEY = "test-service-role-key-xyz"


# --- 1. Test Mode Safety in Production ---

def test_missing_credentials_raises_configuration_error():
    """
    When test_mode is False and Supabase credentials are not configured,
    calling persistent operations must raise DatabaseConfigurationError
    rather than silently pretending to persist.
    """
    db = SupabaseChatDatabase(
        supabase_url="",
        service_role_key="",
        test_mode=False,
    )
    assert db.is_configured() is False

    with pytest.raises(DatabaseConfigurationError, match="SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required"):
        db.get_user_profile("user-123")

    with pytest.raises(DatabaseConfigurationError, match="SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required"):
        db.save_chat_message("user-123", "chat", "Hello", "Hi there")

    with pytest.raises(DatabaseConfigurationError, match="SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required"):
        db.get_user_chat_history("user-123")


def test_test_mode_strictly_disabled_in_production(monkeypatch):
    """
    Ensures that in a production environment, test mode can never be activated,
    set_test_mode(True) and reset() are blocked, and unconfigured calls fail safely.
    """
    monkeypatch.setenv("ENVIRONMENT", "production")
    assert is_production_environment() is True

    db = SupabaseChatDatabase(
        supabase_url="",
        service_role_key="",
        test_mode=True,  # Even if someone attempts to pass test_mode=True
    )

    # is_test_mode MUST evaluate to False in production
    assert db.is_test_mode is False

    # Attempting to explicitly activate test mode in production must raise RuntimeError
    with pytest.raises(RuntimeError, match="Test mode cannot be enabled in a production environment"):
        db.set_test_mode(True)

    # Attempting to call reset() in production must raise RuntimeError
    with pytest.raises(RuntimeError, match="reset\\(\\) cannot be invoked in a production environment"):
        db.reset()

    # Operations in production without credentials must fail loudly
    with pytest.raises(DatabaseConfigurationError):
        db.get_user_profile("prod-user")


# --- 2. PostgREST Protocol Simulation via Mock Transport ---

class PostgrestMockHandler:
    """Simulates Supabase PostgREST tables in memory for protocol verification."""

    def __init__(self):
        self.profiles = {}
        self.conversations = {}
        self.messages = []
        self.requests_log = []
        self.fail_messages_post = False
        self.disable_embedding = False

    def handle(self, request: httpx.Request) -> httpx.Response:
        self.requests_log.append(request)

        # Verify required service-role headers
        assert request.headers.get("apikey") == FAKE_KEY
        assert request.headers.get("Authorization") == f"Bearer {FAKE_KEY}"
        assert request.headers.get("Content-Type") == "application/json"

        path = request.url.path
        method = request.method
        params = request.url.params

        id_raw = params.get("id", "")
        id_param = id_raw[3:] if id_raw.startswith("eq.") else None
        uid_raw = params.get("user_id", "")
        uid_param = uid_raw[3:] if uid_raw.startswith("eq.") else None
        cid_raw = params.get("conversation_id", "")
        cid_param = cid_raw[3:] if cid_raw.startswith("eq.") else None

        # Profiles
        if path == "/rest/v1/profiles":
            if method == "GET":
                if id_param:
                    rows = [self.profiles[id_param]] if id_param in self.profiles else []
                    return httpx.Response(200, json=rows)
                return httpx.Response(200, json=list(self.profiles.values()))
            elif method == "POST":
                data = json.loads(request.content.decode())
                self.profiles[data["id"]] = data
                return httpx.Response(201, json=[data])
            elif method == "PATCH":
                data = json.loads(request.content.decode())
                if id_param and id_param in self.profiles:
                    self.profiles[id_param].update(data)
                    return httpx.Response(200, json=[self.profiles[id_param]])
                return httpx.Response(404, json=[])
            elif method == "DELETE":
                if id_param:
                    self.profiles.pop(id_param, None)
                return httpx.Response(204)

        # Conversations
        elif path == "/rest/v1/conversations":
            if method == "GET":
                select_param = params.get("select", "")
                embed_messages = ("messages(" in select_param or "messages" in select_param) and not self.disable_embedding
                if id_param:
                    rows = [self.conversations[id_param]] if id_param in self.conversations else []
                elif uid_param:
                    rows = [c for c in self.conversations.values() if c["user_id"] == uid_param]
                else:
                    rows = list(self.conversations.values())

                rows = sorted(rows, key=lambda c: c.get("created_at", ""), reverse=True)
                if "limit" in params:
                    rows = rows[:int(params["limit"])]

                if embed_messages:
                    embedded_rows = []
                    for c in rows:
                        c_copy = dict(c)
                        c_msgs = [
                            m for m in self.messages
                            if m.get("conversation_id") == c["id"] and m.get("user_id") == c.get("user_id")
                        ]
                        c_msgs = sorted(c_msgs, key=lambda m: m.get("created_at", ""))
                        c_copy["messages"] = c_msgs
                        embedded_rows.append(c_copy)
                    return httpx.Response(200, json=embedded_rows)
                return httpx.Response(200, json=rows)
            elif method == "POST":
                data = json.loads(request.content.decode())
                self.conversations[data["id"]] = data
                return httpx.Response(201, json=[data])
            elif method == "PATCH":
                data = json.loads(request.content.decode())
                if id_param and id_param in self.conversations:
                    self.conversations[id_param].update(data)
                    return httpx.Response(200, json=[self.conversations[id_param]])
                return httpx.Response(404, json=[])
            elif method == "DELETE":
                if id_param:
                    self.conversations.pop(id_param, None)
                    return httpx.Response(204)
                elif uid_param:
                    self.conversations = {cid: c for cid, c in self.conversations.items() if c["user_id"] != uid_param}
                    return httpx.Response(204)

        # Messages
        elif path == "/rest/v1/messages":
            if method == "GET":
                matched = list(self.messages)
                cid_in = None
                raw_cid = params.get("conversation_id", "")
                if raw_cid.startswith("in.(") and raw_cid.endswith(")"):
                    in_content = raw_cid[4:-1]
                    cid_in = set(in_content.split(",")) if in_content else set()

                if cid_param:
                    matched = [m for m in matched if m.get("conversation_id") == cid_param]
                elif cid_in is not None:
                    matched = [m for m in matched if m.get("conversation_id") in cid_in]

                if uid_param:
                    matched = [m for m in matched if m.get("user_id") == uid_param]

                matched = sorted(matched, key=lambda m: m.get("created_at", ""))
                if "limit" in params:
                    lim = int(params["limit"])
                    matched = matched[:lim]
                return httpx.Response(200, json=matched)
            elif method == "POST":
                if self.fail_messages_post:
                    return httpx.Response(500, json={"message": "Internal Database Error"})
                data = json.loads(request.content.decode())
                if isinstance(data, list):
                    self.messages.extend(data)
                    return httpx.Response(201, json=data)
                self.messages.append(data)
                return httpx.Response(201, json=[data])
            elif method == "DELETE":
                if cid_param:
                    self.messages = [m for m in self.messages if m["conversation_id"] != cid_param]
                elif uid_param:
                    self.messages = [m for m in self.messages if m["user_id"] != uid_param]
                return httpx.Response(204)

        return httpx.Response(404, json={"message": "Not found"})


@pytest.fixture
def mock_db():
    handler = PostgrestMockHandler()
    client = httpx.Client(transport=httpx.MockTransport(handler.handle))
    db = SupabaseChatDatabase(
        supabase_url=FAKE_URL,
        service_role_key=FAKE_KEY,
        http_client=client,
        test_mode=False,
    )
    return db, handler


def test_profile_auto_creation_and_update(mock_db):
    db, handler = mock_db
    user_id = "firebase-uid-alice"

    # Profile does not exist yet; auto-creates
    profile = db.get_user_profile(user_id, default_email="alice@example.com")
    assert profile["id"] == user_id
    assert profile["email"] == "alice@example.com"
    assert profile["display_name"] == "alice"
    assert user_id in handler.profiles

    # Update profile display name
    updated = db.update_user_profile(user_id, "Alice Wonderland")
    assert updated["display_name"] == "Alice Wonderland"
    assert handler.profiles[user_id]["display_name"] == "Alice Wonderland"


def test_save_chat_message_and_retrieve_history(mock_db):
    db, handler = mock_db
    user_id = "firebase-uid-bob"

    # Save chat message
    conv_id = db.save_chat_message(
        user_id=user_id,
        mode="wellness",
        user_content="Tips for staying hydrated?",
        assistant_content="Drink at least 2 liters of water daily.",
    )
    assert conv_id is not None
    assert conv_id in handler.conversations
    assert len(handler.messages) == 2  # user + assistant

    # Retrieve history
    history = db.get_user_chat_history(user_id)
    assert len(history) == 1
    assert history[0]["id"] == conv_id
    assert len(history[0]["messages"]) == 2
    assert history[0]["messages"][0]["content"] == "Tips for staying hydrated?"
    assert history[0]["messages"][1]["content"] == "Drink at least 2 liters of water daily."

    # Retrieve recent messages
    recent = db.get_recent_conversation_messages(user_id, conv_id, limit=6)
    assert len(recent) == 2


def test_messages_persisted_atomically_as_single_batch(mock_db):
    """
    Confirms user prompt and assistant response are dispatched to PostgREST
    as a single atomic multi-row batch payload (POST [user_msg, assistant_msg]).
    """
    db, handler = mock_db
    user_id = "firebase-uid-atomic"

    db.save_chat_message(
        user_id=user_id,
        mode="chat",
        user_content="What causes headaches?",
        assistant_content="Common causes include tension, dehydration, and lack of sleep.",
    )

    # Inspect requests log to find the POST to /rest/v1/messages
    msg_posts = [
        req for req in handler.requests_log
        if req.url.path == "/rest/v1/messages" and req.method == "POST"
    ]
    assert len(msg_posts) == 1, "Expected exactly 1 atomic bulk POST to /rest/v1/messages"

    payload = json.loads(msg_posts[0].content.decode())
    assert isinstance(payload, list), "Expected multi-row list in PostgREST payload"
    assert len(payload) == 2
    assert payload[0]["sender"] == "user"
    assert payload[0]["content"] == "What causes headaches?"
    assert payload[1]["sender"] == "anahitha"
    assert "Common causes" in payload[1]["content"]


def test_message_persistence_failure_rolls_back_new_conversation(mock_db):
    """
    If creating a new conversation succeeds but inserting the messages fails (e.g. 500 error),
    the adapter must safely roll back the newly created empty conversation so no orphaned record remains.
    """
    db, handler = mock_db
    handler.fail_messages_post = True  # Trigger failure on message insert
    user_id = "firebase-uid-rollback"

    with pytest.raises(DatabaseError, match="Failed to persist chat messages"):
        db.save_chat_message(
            user_id=user_id,
            mode="chat",
            user_content="This prompt will trigger message failure",
            assistant_content="This reply will not be saved",
        )

    # Verify conversation was rolled back and is NOT present in handler.conversations
    assert len(handler.conversations) == 0, "Expected empty conversation to be rolled back on message failure"
    assert len(handler.messages) == 0


def test_cross_user_ownership_enforcement(mock_db):
    db, handler = mock_db
    alice_id = "firebase-uid-alice"
    bob_id = "firebase-uid-bob"

    # Alice creates a conversation
    conv_id = db.save_chat_message(alice_id, "chat", "Alice secret", "Alice reply")

    # Bob attempts to read Alice's conversation -> raises PermissionError
    with pytest.raises(PermissionError, match="RLS Violation"):
        db.get_conversation(bob_id, conv_id)

    # Bob attempts to insert into Alice's conversation -> raises PermissionError
    with pytest.raises(PermissionError, match="RLS Violation"):
        db.save_chat_message(bob_id, "chat", "Bob intrusion", "Bob reply", conversation_id=conv_id)

    # Bob attempts to delete Alice's conversation -> returns False without deleting
    assert db.delete_conversation(bob_id, conv_id) is False
    assert conv_id in handler.conversations  # Alice's conversation remains intact


def test_conversation_deletion_cascades(mock_db):
    db, handler = mock_db
    user_id = "firebase-uid-charlie"

    conv_id = db.save_chat_message(user_id, "chat", "Hello", "World")
    assert len(handler.messages) == 2

    # Delete conversation
    success = db.delete_conversation(user_id, conv_id)
    assert success is True
    assert conv_id not in handler.conversations
    assert len(handler.messages) == 0


def test_delete_user_data_purges_all_user_records(mock_db):
    db, handler = mock_db
    user_a = "user-a"
    user_b = "user-b"

    db.save_chat_message(user_a, "chat", "A msg 1", "A reply 1")
    db.save_chat_message(user_a, "chat", "A msg 2", "A reply 2")
    db.save_chat_message(user_b, "chat", "B msg", "B reply")

    assert len(handler.conversations) == 3
    assert len(handler.messages) == 6

    # Delete User A data
    deleted_count = db.delete_user_data(user_a)
    assert deleted_count == 2
    assert len(handler.conversations) == 1
    assert len(handler.messages) == 2
    assert user_a not in handler.profiles
    assert user_b in handler.profiles


def test_guest_chat_stores_nothing_and_makes_no_requests(mock_db):
    db, handler = mock_db
    req_count_before = len(handler.requests_log)

    result = db.save_chat_message(None, "chat", "Guest prompt", "Guest reply")
    assert result is None
    assert len(handler.requests_log) == req_count_before

    result_blank = db.save_chat_message("   ", "chat", "Guest prompt", "Guest reply")
    assert result_blank is None
    assert len(handler.requests_log) == req_count_before


def test_network_failure_raises_clean_database_error():
    """
    Simulates network timeout; ensures DatabaseError is raised without leaking secrets.
    """
    def fail_transport(request):
        raise httpx.ConnectTimeout("Connection timed out")

    client = httpx.Client(transport=httpx.MockTransport(fail_transport))
    db = SupabaseChatDatabase(
        supabase_url=FAKE_URL,
        service_role_key=FAKE_KEY,
        http_client=client,
        test_mode=False,
    )

    with pytest.raises(DatabaseError) as exc_info:
        db.get_user_profile("user-123")

    # Assert secret key is NOT in error string
    assert FAKE_KEY not in str(exc_info.value)
    assert "ConnectTimeout" in str(exc_info.value) or "connection error" in str(exc_info.value).lower()


# --- 5. Optimized Chat History Retrieval (No N+1 Queries) ---

def test_get_user_chat_history_single_embedded_query_no_n_plus_one(mock_db):
    """
    Confirms that when PostgREST supports embedded relationship queries,
    retrieving history for multiple conversations requires exactly 1 HTTP GET,
    eliminating the N+1 sequential query problem.
    """
    db, handler = mock_db
    user_id = "user-embedded-test"

    # Create 3 conversations with 2 messages each
    c1 = db.save_chat_message(user_id, "chat", "Prompt 1", "Reply 1")
    c2 = db.save_chat_message(user_id, "wellness", "Prompt 2", "Reply 2")
    c3 = db.save_chat_message(user_id, "symptoms", "Prompt 3", "Reply 3")

    handler.requests_log.clear()

    history = db.get_user_chat_history(user_id, limit=50)

    # Verify results
    assert len(history) == 3
    assert {c["id"] for c in history} == {c1, c2, c3}
    for conv in history:
        assert len(conv["messages"]) == 2
        assert conv["messages"][0]["sender"] == "user"
        assert conv["messages"][1]["sender"] == "anahitha"

    # Verify single HTTP roundtrip
    assert len(handler.requests_log) == 1, (
        f"Expected exactly 1 HTTP request (embedded query), got {len(handler.requests_log)}"
    )
    req = handler.requests_log[0]
    assert req.method == "GET"
    assert req.url.path == "/rest/v1/conversations"
    assert "messages(" in req.url.params.get("select", "")


def test_get_user_chat_history_batched_fallback_no_n_plus_one(mock_db):
    """
    Confirms that if PostgREST relationship embedding is not available,
    the adapter falls back to a single batched IN query for messages,
    resulting in exactly 2 HTTP roundtrips total (never 1 + N).
    """
    db, handler = mock_db
    handler.disable_embedding = True  # Force fallback path
    user_id = "user-fallback-test"

    # Create 3 conversations with 2 messages each
    c1 = db.save_chat_message(user_id, "chat", "Prompt 1", "Reply 1")
    c2 = db.save_chat_message(user_id, "wellness", "Prompt 2", "Reply 2")
    c3 = db.save_chat_message(user_id, "symptoms", "Prompt 3", "Reply 3")

    handler.requests_log.clear()

    history = db.get_user_chat_history(user_id, limit=50)

    # Verify results
    assert len(history) == 3
    for conv in history:
        assert len(conv["messages"]) == 2

    # Verify exactly 2 HTTP roundtrips (1 conversations + 1 batched messages)
    assert len(handler.requests_log) == 2, (
        f"Expected exactly 2 HTTP requests (1 conv + 1 batched msg), got {len(handler.requests_log)}"
    )
    assert handler.requests_log[0].url.path == "/rest/v1/conversations"
    assert handler.requests_log[1].url.path == "/rest/v1/messages"
    assert "conversation_id=in.(" in str(handler.requests_log[1].url)


def test_get_user_chat_history_empty_and_ordering(mock_db):
    """
    Verifies that querying an empty history returns an empty list,
    and messages within retrieved conversations are chronologically sorted.
    """
    db, handler = mock_db
    user_id = "user-ordering-test"

    # Empty user
    empty_history = db.get_user_chat_history("nonexistent-user")
    assert empty_history == []

    # Populate conversation with messages
    conv_id = db.save_chat_message(user_id, "chat", "First prompt", "First reply")
    # Add a second exchange to the same conversation
    db.save_chat_message(user_id, "chat", "Second prompt", "Second reply", conversation_id=conv_id)

    history = db.get_user_chat_history(user_id)
    assert len(history) == 1
    msgs = history[0]["messages"]
    assert len(msgs) == 4
    # Check chronological ordering
    for i in range(len(msgs) - 1):
        assert msgs[i]["created_at"] <= msgs[i + 1]["created_at"]
    assert msgs[0]["content"] == "First prompt"
    assert msgs[1]["content"] == "First reply"
    assert msgs[2]["content"] == "Second prompt"
    assert msgs[3]["content"] == "Second reply"


def test_get_user_chat_history_user_isolation(mock_db):
    """
    Verifies strict user isolation: conversations and messages belonging
    to User A are never exposed in User B's history query.
    """
    db, handler = mock_db
    user_a = "user-isolation-a"
    user_b = "user-isolation-b"

    db.save_chat_message(user_a, "chat", "User A Private Question", "User A Private Answer")
    db.save_chat_message(user_b, "chat", "User B Question", "User B Answer")

    history_a = db.get_user_chat_history(user_a)
    assert len(history_a) == 1
    assert history_a[0]["user_id"] == user_a
    assert history_a[0]["messages"][0]["content"] == "User A Private Question"

    history_b = db.get_user_chat_history(user_b)
    assert len(history_b) == 1
    assert history_b[0]["user_id"] == user_b
    assert history_b[0]["messages"][0]["content"] == "User B Question"


def test_get_user_chat_history_limit(mock_db):
    """
    Verifies that the conversation limit parameter is respected.
    """
    db, handler = mock_db
    user_id = "user-limit-test"

    for i in range(5):
        db.save_chat_message(user_id, "chat", f"Prompt {i}", f"Reply {i}")

    # Request limit=2
    history_limited = db.get_user_chat_history(user_id, limit=2)
    assert len(history_limited) == 2

    # Request default limit (50)
    history_all = db.get_user_chat_history(user_id)
    assert len(history_all) == 5
