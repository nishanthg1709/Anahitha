"""
Tests for Phase 4 Batch 4.2: Firebase Backend Authentication Security & Token Verification.

Covers:
1. Valid Firebase ID token verification (signature, expiration, audience, issuer, UID).
2. Normalized user output: {"id": uid, "email": email, "role": "authenticated"}.
3. Rejection of invalid token signature (HTTP 401).
4. Rejection of expired token (HTTP 401).
5. Rejection of revoked token (HTTP 401).
6. Rejection of token with wrong project ID / audience (HTTP 401).
7. Rejection of token with missing or empty UID (HTTP 401).
8. Rejection of unsigned (alg=none) token (HTTP 401).
9. Missing Firebase configuration fails safely with HTTP 401 (no unverified bypass).
10. Misconfigured credentials path fails safely with HTTP 500.
11. Optional auth supports guest chat (no header, null token, invalid token).
12. Guest chat cannot access authenticated user data.
13. Protected endpoints reject unauthenticated and invalid tokens.
"""

import time
import pytest
from unittest.mock import patch
from fastapi.testclient import TestClient
import firebase_admin
from firebase_admin import auth as firebase_auth

from main import app
from app.auth import verify_firebase_token, decode_supabase_token, get_firebase_app
from app.database import db
from app.limiter import rate_limiter

client = TestClient(app)

TEST_PROJECT_ID = "test-anahitha-project"


@pytest.fixture(autouse=True)
def setup_auth_environment(monkeypatch):
    """Ensure clean database, rate limiter, and test Firebase configuration."""
    monkeypatch.setenv("FIREBASE_PROJECT_ID", TEST_PROJECT_ID)
    db.reset()
    rate_limiter.reset()


# 1. A valid Firebase ID token is accepted and normalized
def test_valid_firebase_token_accepted():
    mock_payload = {
        "uid": "user-valid-firebase-123",
        "email": "valid@example.com",
        "role": "authenticated",
        "aud": TEST_PROJECT_ID,
        "iss": f"https://securetoken.google.com/{TEST_PROJECT_ID}",
    }

    with patch("firebase_admin.auth.verify_id_token", return_value=mock_payload):
        # Direct function test
        user = verify_firebase_token("valid-firebase-token")
        assert user["id"] == "user-valid-firebase-123"
        assert user["email"] == "valid@example.com"
        assert user["role"] == "authenticated"

        # Backward compatibility alias test
        user_alias = decode_supabase_token("valid-firebase-token")
        assert user_alias["id"] == "user-valid-firebase-123"

        # HTTP Endpoint test
        resp = client.get("/api/chat/history", headers={"Authorization": "Bearer valid-firebase-token"})
        assert resp.status_code == 200
        assert "conversations" in resp.json()


# 2. An invalid token signature is rejected
def test_invalid_jwt_signature_rejected():
    with patch(
        "firebase_admin.auth.verify_id_token",
        side_effect=firebase_auth.InvalidIdTokenError("Token signature verification failed"),
    ):
        resp = client.get("/api/chat/history", headers={"Authorization": "Bearer invalid-signature-token"})
        assert resp.status_code == 401
        assert "credentials" in resp.json()["detail"].lower() or "invalid" in resp.json()["detail"].lower()


# 3. An unsigned token or alg=none is rejected
def test_unsigned_jwt_rejected():
    with patch(
        "firebase_admin.auth.verify_id_token",
        side_effect=firebase_auth.InvalidIdTokenError("Algorithm none is rejected"),
    ):
        resp = client.get("/api/chat/history", headers={"Authorization": "Bearer unsigned.token.here"})
        assert resp.status_code == 401


# 4. A token with missing or empty subject / UID is rejected
def test_jwt_missing_or_empty_subject_rejected():
    # Missing UID
    with patch("firebase_admin.auth.verify_id_token", return_value={"email": "nouid@example.com"}):
        resp1 = client.get("/api/chat/history", headers={"Authorization": "Bearer token-no-uid"})
        assert resp1.status_code == 401
        assert "missing subject" in resp1.json()["detail"].lower()

    # Empty whitespace UID
    with patch("firebase_admin.auth.verify_id_token", return_value={"uid": "   ", "email": "empty@example.com"}):
        resp2 = client.get("/api/chat/history", headers={"Authorization": "Bearer token-empty-uid"})
        assert resp2.status_code == 401
        assert "missing subject" in resp2.json()["detail"].lower()


# 5. An expired token is rejected
def test_expired_jwt_rejected():
    with patch(
        "firebase_admin.auth.verify_id_token",
        side_effect=firebase_auth.ExpiredIdTokenError("Firebase ID token has expired", Exception("expired")),
    ):
        resp = client.get("/api/chat/history", headers={"Authorization": "Bearer expired-token"})
        assert resp.status_code == 401
        assert "expired" in resp.json()["detail"].lower()


# 6. A revoked token is rejected
def test_revoked_token_rejected():
    with patch(
        "firebase_admin.auth.verify_id_token",
        side_effect=firebase_auth.RevokedIdTokenError("Firebase ID token has been revoked"),
    ):
        resp = client.get("/api/chat/history", headers={"Authorization": "Bearer revoked-token"})
        assert resp.status_code == 401
        assert "revoked" in resp.json()["detail"].lower()


# 7. Token from wrong project / audience is rejected
def test_wrong_project_audience_rejected():
    with patch(
        "firebase_admin.auth.verify_id_token",
        side_effect=firebase_auth.InvalidIdTokenError("Firebase ID token has incorrect audience"),
    ):
        resp = client.get("/api/chat/history", headers={"Authorization": "Bearer token-wrong-aud"})
        assert resp.status_code == 401


# 8. Missing Firebase configuration fails safely (HTTP 401)
def test_missing_firebase_configuration_fails_safely(monkeypatch):
    monkeypatch.delenv("FIREBASE_PROJECT_ID", raising=False)
    monkeypatch.delenv("GOOGLE_CLOUD_PROJECT", raising=False)
    monkeypatch.delenv("FIREBASE_CREDENTIALS_PATH", raising=False)
    monkeypatch.delenv("GOOGLE_APPLICATION_CREDENTIALS", raising=False)

    resp = client.get("/api/chat/history", headers={"Authorization": "Bearer any-token"})
    assert resp.status_code == 401
    assert "not configured" in resp.json()["detail"].lower()


# 9. Nonexistent credentials file path fails safely (HTTP 500)
def test_missing_credentials_file_path_fails_safely(monkeypatch):
    monkeypatch.setenv("FIREBASE_CREDENTIALS_PATH", "/nonexistent/path/service_account.json")
    monkeypatch.delenv("FIREBASE_PROJECT_ID", raising=False)
    monkeypatch.delenv("GOOGLE_CLOUD_PROJECT", raising=False)

    resp = client.get("/api/chat/history", headers={"Authorization": "Bearer any-token"})
    assert resp.status_code == 500
    assert "credentials file not found" in resp.json()["detail"].lower()


# 10. Optional authentication still supports guest chat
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


# 11. Guest chat does not gain access to authenticated user data
def test_guest_chat_does_not_gain_access_to_user_data():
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


# 12. Protected endpoints remain protected against unauthenticated and invalid tokens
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
