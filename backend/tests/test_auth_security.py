import time
import jwt
import pytest
from unittest.mock import patch
from fastapi.testclient import TestClient
from main import app
from app.auth import decode_supabase_token
from app.database import db
from app.limiter import rate_limiter

client = TestClient(app)

TEST_SECRET = "test-secret-key-that-is-at-least-32-bytes-long-for-sha256"
WRONG_SECRET = "completely-wrong-secret-key-32-bytes-long-for-testing"

@pytest.fixture(autouse=True)
def setup_auth_environment(monkeypatch):
    """Ensure clean database, rate limiter, and standard test JWT secret."""
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_SECRET)
    db.reset()
    rate_limiter.reset()

# 1. A valid signed JWT is accepted
def test_valid_signed_jwt_accepted():
    token = jwt.encode(
        {"sub": "user-valid-123", "email": "valid@example.com", "role": "authenticated"},
        TEST_SECRET,
        algorithm="HS256",
    )
    payload = decode_supabase_token(token)
    assert payload["id"] == "user-valid-123"
    assert payload["email"] == "valid@example.com"
    assert payload["role"] == "authenticated"

    # Also test via HTTP endpoint
    resp = client.get("/api/chat/history", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 200
    assert "conversations" in resp.json()

# 2. An invalid JWT signature is rejected
def test_invalid_jwt_signature_rejected():
    token = jwt.encode(
        {"sub": "attacker-spoofed-user", "email": "attacker@example.com", "role": "authenticated"},
        WRONG_SECRET,
        algorithm="HS256",
    )
    resp = client.get("/api/chat/history", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 401
    assert "Invalid token signature" in resp.json()["detail"] or "credentials" in resp.json()["detail"]

# 3. An unsigned JWT is rejected (algorithm=none or missing signature segment)
def test_unsigned_jwt_rejected():
    # Attempting to forge token with algorithm='none'
    unsigned_token = jwt.encode(
        {"sub": "attacker-unsigned-user", "role": "authenticated"},
        key="",
        algorithm="none",
    )
    resp = client.get("/api/chat/history", headers={"Authorization": f"Bearer {unsigned_token}"})
    assert resp.status_code == 401

    # Attempting with truncated signature (header.payload only)
    segments = unsigned_token.split(".")
    raw_unsigned = f"{segments[0]}.{segments[1]}."
    resp_raw = client.get("/api/chat/history", headers={"Authorization": f"Bearer {raw_unsigned}"})
    assert resp_raw.status_code == 401

# 4. A JWT with an invalid or missing subject is rejected
def test_jwt_missing_or_empty_subject_rejected():
    # Token missing 'sub'
    token_no_sub = jwt.encode(
        {"email": "nosub@example.com", "role": "authenticated"},
        TEST_SECRET,
        algorithm="HS256",
    )
    resp1 = client.get("/api/chat/history", headers={"Authorization": f"Bearer {token_no_sub}"})
    assert resp1.status_code == 401
    assert "missing subject" in resp1.json()["detail"]

    # Token with empty string 'sub'
    token_empty_sub = jwt.encode(
        {"sub": "   ", "email": "empty@example.com"},
        TEST_SECRET,
        algorithm="HS256",
    )
    resp2 = client.get("/api/chat/history", headers={"Authorization": f"Bearer {token_empty_sub}"})
    assert resp2.status_code == 401

    # Token with null 'sub'
    token_null_sub = jwt.encode(
        {"sub": None, "email": "null@example.com"},
        TEST_SECRET,
        algorithm="HS256",
    )
    resp3 = client.get("/api/chat/history", headers={"Authorization": f"Bearer {token_null_sub}"})
    assert resp3.status_code == 401

# 5. An expired JWT is rejected
def test_expired_jwt_rejected():
    past_timestamp = int(time.time()) - 3600  # 1 hour ago
    expired_token = jwt.encode(
        {"sub": "expired-user", "exp": past_timestamp},
        TEST_SECRET,
        algorithm="HS256",
    )
    resp = client.get("/api/chat/history", headers={"Authorization": f"Bearer {expired_token}"})
    assert resp.status_code == 401
    assert "expired" in resp.json()["detail"]

# 6. Missing JWT secret configuration does not bypass authentication (fails safely)
def test_missing_jwt_secret_configuration_fails_safely(monkeypatch):
    monkeypatch.delenv("SUPABASE_JWT_SECRET", raising=False)
    token = jwt.encode(
        {"sub": "any-user", "role": "authenticated"},
        TEST_SECRET,
        algorithm="HS256",
    )
    resp = client.get("/api/chat/history", headers={"Authorization": f"Bearer {token}"})
    assert resp.status_code == 401
    assert "secret is not configured" in resp.json()["detail"]

# 7. Optional authentication still supports guest chat
@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply", return_value=("Guest response", None))
def test_optional_auth_still_supports_guest_chat(mock_gemini, mock_retrieve):
    # No header
    resp1 = client.post("/api/chat", json={"message": "Guest query", "mode": "chat"})
    assert resp1.status_code == 200
    assert resp1.json()["reply"] == "Guest response"
    assert db.total_stored_messages() == 0

    # Bearer null / undefined
    resp2 = client.post(
        "/api/chat",
        json={"message": "Guest with null token", "mode": "chat"},
        headers={"Authorization": "Bearer null"},
    )
    assert resp2.status_code == 200
    assert db.total_stored_messages() == 0

    # Bearer with invalid token does NOT crash or authenticate, falls back to guest mode
    resp3 = client.post(
        "/api/chat",
        json={"message": "Guest with invalid token", "mode": "chat"},
        headers={"Authorization": "Bearer totally-invalid-token"},
    )
    assert resp3.status_code == 200
    assert db.total_stored_messages() == 0

# 8. Guest chat does not gain access to authenticated user data
def test_guest_chat_does_not_gain_access_to_user_data():
    # Pre-populate database with an authenticated user's private data
    victim_id = "victim-user-123"
    conv_id = db.save_chat_message(
        user_id=victim_id,
        mode="symptoms",
        user_content="Victim private symptoms",
        assistant_content="Victim private guidance",
    )
    assert conv_id is not None
    assert db.total_stored_messages() == 2

    # Unauthenticated guest attempts to read history
    resp_hist = client.get("/api/chat/history")
    assert resp_hist.status_code == 401

    # Unauthenticated guest attempts to delete conversation
    resp_del_conv = client.delete(f"/api/chat/conversations/{conv_id}")
    assert resp_del_conv.status_code == 401

    # Unauthenticated guest attempts to delete user data
    resp_del_data = client.delete("/api/user/data")
    assert resp_del_data.status_code == 401

    # Unauthenticated guest attempts to read profile
    resp_prof = client.get("/api/user/profile")
    assert resp_prof.status_code == 401

    # Verify victim's data is 100% intact
    assert db.total_stored_messages() == 2
    assert len(db.get_user_chat_history(victim_id)) == 1

# 9. Protected endpoints remain protected
@pytest.mark.parametrize("endpoint,method,body", [
    ("/api/chat/history", "GET", None),
    ("/api/chat/conversations/dummy-id", "DELETE", None),
    ("/api/user/data", "DELETE", None),
    ("/api/user/profile", "GET", None),
    ("/api/user/profile", "PUT", {"display_name": "New Name"}),
])
def test_protected_endpoints_reject_unauthenticated(endpoint, method, body):
    # Without Authorization header
    if method == "GET":
        resp = client.get(endpoint)
    elif method == "DELETE":
        resp = client.delete(endpoint)
    elif method == "PUT":
        resp = client.put(endpoint, json=body)
    assert resp.status_code == 401

    # With invalid Bearer token
    headers = {"Authorization": "Bearer invalid-tampered-token"}
    if method == "GET":
        resp_tampered = client.get(endpoint, headers=headers)
    elif method == "DELETE":
        resp_tampered = client.delete(endpoint, headers=headers)
    elif method == "PUT":
        resp_tampered = client.put(endpoint, json=body, headers=headers)
    assert resp_tampered.status_code == 401
