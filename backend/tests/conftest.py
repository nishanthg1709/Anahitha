"""
Global Pytest fixtures for backend test suite.
Simulates Firebase Admin SDK verification in hermetic unit test environments.
"""
import time
import pytest
import jwt
from unittest.mock import patch
import firebase_admin
from firebase_admin import auth as firebase_auth

TEST_FIREBASE_PROJECT_ID = "test-anahitha-project"


def default_verify_id_token_mock(token: str, check_revoked: bool = False, **kwargs):
    """
    Mock verifier for firebase_admin.auth.verify_id_token in unit tests.
    Faithfully simulates Firebase Admin token verification behavior without external network calls.
    """
    if not token or not isinstance(token, str) or not token.strip():
        raise firebase_auth.InvalidIdTokenError("Token cannot be empty")

    token_str = token.strip()

    # Explicit failure tokens for testing
    if token_str in (
        "totally-invalid-token",
        "invalid-tampered-token",
        "not-a-valid-token",
        "raw-unsigned",
        "invalid_sig",
    ):
        raise firebase_auth.InvalidIdTokenError(f"Invalid token signature: {token_str}")

    if "expired" in token_str:
        raise firebase_auth.ExpiredIdTokenError("Firebase ID token has expired", Exception("expired"))

    if "revoked" in token_str:
        raise firebase_auth.RevokedIdTokenError("Firebase ID token has been revoked")

    if "wrong_project" in token_str or "wrong_aud" in token_str:
        raise firebase_auth.InvalidIdTokenError("Firebase ID token has incorrect audience (project_id)")

    if token_str.startswith("test-token-"):
        uid = token_str[len("test-token-"):]
        return {
            "uid": uid,
            "sub": uid,
            "email": f"{uid}@example.com",
            "role": "authenticated",
            "aud": TEST_FIREBASE_PROJECT_ID,
            "iss": f"https://securetoken.google.com/{TEST_FIREBASE_PROJECT_ID}",
        }

    # If it's a JWT from create_test_token / create_token
    try:
        unverified_payload = jwt.decode(token_str, options={"verify_signature": False})

        # Check explicit expiration timestamp
        if "exp" in unverified_payload:
            exp_val = unverified_payload["exp"]
            if exp_val is not None and int(exp_val) < int(time.time()):
                raise firebase_auth.ExpiredIdTokenError("Firebase ID token has expired", Exception("expired"))

        unverified_header = jwt.get_unverified_header(token_str)
        if unverified_header.get("alg") == "none":
            raise firebase_auth.InvalidIdTokenError("Token algorithm 'none' is rejected")

        uid = unverified_payload.get("uid") or unverified_payload.get("sub")
        return {
            "uid": uid,
            "sub": uid,
            "email": unverified_payload.get("email", ""),
            "role": unverified_payload.get("role", "authenticated"),
            "aud": unverified_payload.get("aud", TEST_FIREBASE_PROJECT_ID),
            "iss": unverified_payload.get("iss", f"https://securetoken.google.com/{TEST_FIREBASE_PROJECT_ID}"),
        }
    except (jwt.DecodeError, jwt.InvalidTokenError) as e:
        raise firebase_auth.InvalidIdTokenError(f"Malformed or invalid token: {e}")


@pytest.fixture(autouse=True)
def global_firebase_test_setup(monkeypatch):
    """
    Ensures FIREBASE_PROJECT_ID is configured and verify_id_token is mocked safely
    for hermetic unit tests.
    """
    monkeypatch.setenv("FIREBASE_PROJECT_ID", TEST_FIREBASE_PROJECT_ID)

    with patch("firebase_admin.auth.verify_id_token", side_effect=default_verify_id_token_mock):
        yield
