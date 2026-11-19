import os
import math
import time
import threading
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch
import jwt
import pytest
from fastapi import Request, HTTPException
from fastapi.testclient import TestClient

from main import app
from app.limiter import InMemoryRateLimiter, rate_limiter
from app.config import (
    get_rate_limit_guest,
    get_rate_limit_auth,
    get_rate_limit_window_seconds,
)
from app.database import db

client = TestClient(app)

TEST_SECRET = "test-secret-key-that-is-at-least-32-bytes-long-for-sha256"


def create_token(user_id: str = "test-user-1") -> str:
    """Helper to generate a valid signed Supabase JWT."""
    return jwt.encode(
        {"sub": user_id, "email": f"{user_id}@example.com", "role": "authenticated"},
        TEST_SECRET,
        algorithm="HS256",
    )


@pytest.fixture(autouse=True)
def setup_test_env(monkeypatch):
    """Set up clean test environment for each test."""
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_SECRET)
    monkeypatch.setenv("TRUSTED_PROXY", "false")
    db.reset()
    rate_limiter.reset()


# --- 1. Rate Limit Configuration Validation ---

def test_rate_limit_configuration_defaults(monkeypatch):
    """When env vars are unset, standard defaults (20, 60, 60) must be returned."""
    monkeypatch.delenv("RATE_LIMIT_GUEST", raising=False)
    monkeypatch.delenv("RATE_LIMIT_GUEST_PER_MINUTE", raising=False)
    monkeypatch.delenv("RATE_LIMIT_AUTH", raising=False)
    monkeypatch.delenv("RATE_LIMIT_AUTH_PER_MINUTE", raising=False)
    monkeypatch.delenv("RATE_LIMIT_WINDOW_SECONDS", raising=False)

    assert get_rate_limit_guest() == 20
    assert get_rate_limit_auth() == 60
    assert get_rate_limit_window_seconds() == 60


def test_rate_limit_configuration_custom(monkeypatch):
    """Custom environment variables should override default limits."""
    monkeypatch.setenv("RATE_LIMIT_GUEST", "15")
    monkeypatch.setenv("RATE_LIMIT_AUTH", "45")
    monkeypatch.setenv("RATE_LIMIT_WINDOW_SECONDS", "30")

    assert get_rate_limit_guest() == 15
    assert get_rate_limit_auth() == 45
    assert get_rate_limit_window_seconds() == 30


def test_rate_limit_configuration_invalid_fallback(monkeypatch):
    """Non-integer, negative, or zero inputs must fall back safely to minimum 1 or default."""
    monkeypatch.setenv("RATE_LIMIT_GUEST", "not-a-number")
    monkeypatch.setenv("RATE_LIMIT_AUTH", "invalid")
    monkeypatch.setenv("RATE_LIMIT_WINDOW_SECONDS", "xyz")

    assert get_rate_limit_guest() == 20
    assert get_rate_limit_auth() == 60
    assert get_rate_limit_window_seconds() == 60

    # Negative / zero values are clamped to at least 1
    monkeypatch.setenv("RATE_LIMIT_GUEST", "-5")
    monkeypatch.setenv("RATE_LIMIT_AUTH", "0")
    monkeypatch.setenv("RATE_LIMIT_WINDOW_SECONDS", "-10")

    assert get_rate_limit_guest() == 1
    assert get_rate_limit_auth() == 1
    assert get_rate_limit_window_seconds() == 1


# --- 2. Guest Rate Limiting via API ---

@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply", return_value=("Mock guest reply", None))
def test_guest_rate_limit_enforced_with_retry_after(mock_reply, mock_retrieve, monkeypatch):
    """Unauthenticated guest requests are throttled at the guest limit and return HTTP 429 + Retry-After."""
    monkeypatch.setenv("RATE_LIMIT_GUEST", "3")
    rate_limiter.reset()

    # 3 allowed
    for i in range(3):
        resp = client.post("/api/chat", json={"message": f"Guest test {i}", "mode": "chat"})
        assert resp.status_code == 200

    # 4th request receives 429
    blocked = client.post("/api/chat", json={"message": "Guest test 4", "mode": "chat"})
    assert blocked.status_code == 429
    assert "Rate limit exceeded" in blocked.json()["detail"]
    assert "retry-after" in blocked.headers
    retry_after = int(blocked.headers["retry-after"])
    assert retry_after > 0


# --- 3. Authenticated User Rate Limiting via API ---

@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply", return_value=("Mock auth reply", None))
def test_authenticated_user_rate_limit_enforced(mock_reply, mock_retrieve, monkeypatch):
    """Authenticated requests keyed by user ID are throttled at the auth limit."""
    monkeypatch.setenv("RATE_LIMIT_AUTH", "4")
    rate_limiter.reset()

    token = create_token("user-limited-1")
    headers = {"Authorization": f"Bearer {token}"}

    # 4 allowed
    for i in range(4):
        resp = client.post("/api/chat", json={"message": f"User test {i}", "mode": "chat"}, headers=headers)
        assert resp.status_code == 200

    # 5th request blocked
    blocked = client.post("/api/chat", json={"message": "User test 5", "mode": "chat"}, headers=headers)
    assert blocked.status_code == 429
    assert "Rate limit exceeded" in blocked.json()["detail"]
    assert int(blocked.headers["retry-after"]) > 0


# --- 4. User and Guest Identity Isolation ---

@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply", return_value=("Mock isolated reply", None))
def test_different_users_have_independent_limits(mock_reply, mock_retrieve, monkeypatch):
    """User A hitting their rate limit does not affect User B from the same IP."""
    monkeypatch.setenv("RATE_LIMIT_AUTH", "2")
    rate_limiter.reset()

    token_a = create_token("user-alice")
    token_b = create_token("user-bob")

    # User A uses quota
    for i in range(2):
        resp = client.post(
            "/api/chat",
            json={"message": f"Alice {i}", "mode": "chat"},
            headers={"Authorization": f"Bearer {token_a}"},
        )
        assert resp.status_code == 200

    # User A 3rd request is blocked
    blocked_a = client.post(
        "/api/chat",
        json={"message": "Alice 3", "mode": "chat"},
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert blocked_a.status_code == 429

    # User B can still make requests successfully
    resp_b = client.post(
        "/api/chat",
        json={"message": "Bob 1", "mode": "chat"},
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert resp_b.status_code == 200


@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply", return_value=("Mock reply", None))
def test_guest_ip_isolation_with_trusted_proxy(mock_reply, mock_retrieve, monkeypatch):
    """With TRUSTED_PROXY=true, different client IPs have independent quotas."""
    monkeypatch.setenv("TRUSTED_PROXY", "true")
    monkeypatch.setenv("RATE_LIMIT_GUEST", "2")
    rate_limiter.reset()

    ip1_headers = {"x-forwarded-for": "203.0.113.10"}
    ip2_headers = {"x-forwarded-for": "198.51.100.20"}

    # IP 1 uses quota
    for i in range(2):
        resp = client.post("/api/chat", json={"message": f"IP1 {i}", "mode": "chat"}, headers=ip1_headers)
        assert resp.status_code == 200

    # IP 1 blocked
    blocked_ip1 = client.post("/api/chat", json={"message": "IP1 3", "mode": "chat"}, headers=ip1_headers)
    assert blocked_ip1.status_code == 429

    # IP 2 unaffected
    resp_ip2 = client.post("/api/chat", json={"message": "IP2 1", "mode": "chat"}, headers=ip2_headers)
    assert resp_ip2.status_code == 200


# --- 5. Reset and Deterministic Sliding Window Expiry ---

@patch("main.retrieve_knowledge", return_value=[])
@patch("main.generate_companion_reply", return_value=("Mock reply", None))
def test_rate_limiter_reset_restores_quota(mock_reply, mock_retrieve, monkeypatch):
    """Calling rate_limiter.reset() immediately clears counters and restores quota."""
    monkeypatch.setenv("RATE_LIMIT_GUEST", "1")
    rate_limiter.reset()

    resp = client.post("/api/chat", json={"message": "First", "mode": "chat"})
    assert resp.status_code == 200

    blocked = client.post("/api/chat", json={"message": "Second", "mode": "chat"})
    assert blocked.status_code == 429

    # Reset
    rate_limiter.reset()

    restored = client.post("/api/chat", json={"message": "After reset", "mode": "chat"})
    assert restored.status_code == 200


def test_sliding_window_expiry_and_retry_after_calculation():
    """Unit test InMemoryRateLimiter sliding window with deterministic injected clock."""
    current_time = 1000.0

    def mock_clock():
        return current_time

    limiter = InMemoryRateLimiter(guest_limit=2, window_seconds=60, time_func=mock_clock)

    class DummyRequest:
        client = type("Client", (), {"host": "127.0.0.1"})()
        headers = {}

    req = DummyRequest()

    # Request 1 at t=1000
    limiter.check_rate_limit(req)
    # Request 2 at t=1010
    current_time = 1010.0
    limiter.check_rate_limit(req)

    # Request 3 at t=1020: should be rate-limited
    current_time = 1020.0
    with pytest.raises(HTTPException) as exc_info:
        limiter.check_rate_limit(req)

    assert exc_info.value.status_code == 429
    # Oldest timestamp was 1000, window is 60 -> expires at 1060.
    # Current time is 1020 -> remaining = 1060 - 1020 = 40 seconds.
    assert exc_info.value.headers.get("Retry-After") == "40"
    assert "40 seconds" in exc_info.value.detail

    # Advance time past oldest timestamp (t = 1061.0)
    current_time = 1061.0
    # Oldest timestamp 1000 has expired; only 1010 remains. One slot available!
    limiter.check_rate_limit(req)


# --- 6. Emergency Screening Preservation & Priority ---

@patch("main.retrieve_knowledge")
@patch("main.generate_companion_reply")
def test_emergency_message_triggers_emergency_screening(mock_reply, mock_retrieve):
    """Emergency detection runs before RAG/Gemini and returns immediate clinical guidance."""
    resp = client.post(
        "/api/chat",
        json={"message": "I am having severe crushing chest pain radiating to my arm", "mode": "chat"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["emergency"] is True
    assert data["category"] == "CARDIAC"
    assert "112" in (data["helpline"] or "") or "112" in data["reply"]
    # AI and retrieval were NOT called
    mock_reply.assert_not_called()
    mock_retrieve.assert_not_called()


@patch("main.retrieve_knowledge")
@patch("main.generate_companion_reply")
def test_guest_emergency_message_succeeds_when_rate_limit_exhausted(mock_reply, mock_retrieve, monkeypatch):
    """
    CRITICAL CLINICAL SAFETY REGRESSION TEST:
    1. Exhausts the applicable chat rate limit.
    2. Sends an emergency message through the chat endpoint.
    3. Confirms the deterministic emergency response is returned (HTTP 200, not 429).
    4. Confirms Gemini and RAG are strictly NOT called.
    """
    monkeypatch.setenv("RATE_LIMIT_GUEST", "2")
    rate_limiter.reset()

    mock_reply.return_value = ("Normal companion reply", None)
    mock_retrieve.return_value = []

    # 1. Exhaust guest rate limit with normal non-emergency messages
    resp1 = client.post("/api/chat", json={"message": "Non-emergency question 1", "mode": "chat"})
    assert resp1.status_code == 200

    resp2 = client.post("/api/chat", json={"message": "Non-emergency question 2", "mode": "chat"})
    assert resp2.status_code == 200

    # Verify that a 3rd non-emergency message is rejected with HTTP 429
    blocked = client.post("/api/chat", json={"message": "Non-emergency question 3", "mode": "chat"})
    assert blocked.status_code == 429

    # Reset mocks to verify subsequent call counts
    mock_reply.reset_mock()
    mock_retrieve.reset_mock()

    # 2. Send emergency message through chat endpoint while rate limit is exhausted
    emergency_resp = client.post(
        "/api/chat",
        json={"message": "Help, my chest feels like it is being crushed and pain radiating to left arm", "mode": "chat"},
    )

    # 3. Confirms deterministic emergency response is returned
    assert emergency_resp.status_code == 200
    data = emergency_resp.json()
    assert data["emergency"] is True
    assert data["category"] == "CARDIAC"
    assert "112" in (data["helpline"] or "") or "112" in data["reply"]
    assert "CRITICAL HEALTH ALERT" in data["reply"] or "112" in data["reply"]

    # 4. Confirms Gemini and RAG are NOT called
    mock_reply.assert_not_called()
    mock_retrieve.assert_not_called()


@patch("main.retrieve_knowledge")
@patch("main.generate_companion_reply")
def test_authenticated_emergency_succeeds_when_rate_limit_exhausted(mock_reply, mock_retrieve, monkeypatch):
    """
    CRITICAL CLINICAL SAFETY REGRESSION TEST (AUTHENTICATED):
    An authenticated user who has exhausted their quota must still receive deterministic
    emergency guidance and crisis safeguards without HTTP 429 rejection.
    """
    monkeypatch.setenv("RATE_LIMIT_AUTH", "2")
    rate_limiter.reset()

    token = create_token("user-in-crisis")
    auth_headers = {"Authorization": f"Bearer {token}"}

    mock_reply.return_value = ("Normal companion reply", None)
    mock_retrieve.return_value = []

    # 1. Exhaust user quota
    for i in range(2):
        r = client.post("/api/chat", json={"message": f"Auth question {i}", "mode": "chat"}, headers=auth_headers)
        assert r.status_code == 200

    blocked = client.post("/api/chat", json={"message": "Auth question 3", "mode": "chat"}, headers=auth_headers)
    assert blocked.status_code == 429

    mock_reply.reset_mock()
    mock_retrieve.reset_mock()

    # 2. Send crisis emergency message while quota exhausted
    crisis_resp = client.post(
        "/api/chat",
        json={"message": "I want to kill myself and end it all", "mode": "chat"},
        headers=auth_headers,
    )

    # 3. Confirms deterministic emergency guidance is returned (HTTP 200)
    assert crisis_resp.status_code == 200
    data = crisis_resp.json()
    assert data["emergency"] is True
    assert data["category"] == "CRISIS_SELF_HARM"
    assert "112" in (data["helpline"] or "") or "112" in data["reply"]

    # 4. Confirms Gemini and RAG were bypassed
    mock_reply.assert_not_called()
    mock_retrieve.assert_not_called()


def test_offline_emergency_screener_unaffected_by_chat_rate_limits(monkeypatch):
    """The offline /api/screen-emergency endpoint is unaffected by chat rate limiting."""
    monkeypatch.setenv("RATE_LIMIT_GUEST", "1")
    rate_limiter.reset()

    # Exhaust chat quota
    with patch("main.retrieve_knowledge", return_value=[]), patch("main.generate_companion_reply", return_value=("OK", None)):
        resp1 = client.post("/api/chat", json={"message": "General question", "mode": "chat"})
        assert resp1.status_code == 200
        resp2 = client.post("/api/chat", json={"message": "Exceeded", "mode": "chat"})
        assert resp2.status_code == 429

    # /api/screen-emergency remains fully functional
    screen_resp = client.post("/api/screen-emergency", json={"message": "I cannot breathe and lips are blue"})
    assert screen_resp.status_code == 200
    assert screen_resp.json()["is_emergency"] is True


# --- 7. Trusted Proxy & Spoofing Edge-Case Safety ---

def test_untrusted_proxy_ignores_forwarded_for_by_default(monkeypatch):
    """When TRUSTED_PROXY is unset or false, X-Forwarded-For is strictly ignored."""
    monkeypatch.delenv("TRUSTED_PROXY", raising=False)

    class DummyRequest:
        client = type("Client", (), {"host": "10.0.0.1"})()
        headers = {"x-forwarded-for": "198.51.100.99, 203.0.113.1"}

    limiter = InMemoryRateLimiter()
    # Must use client socket IP, never X-Forwarded-For
    assert limiter.get_client_ip(DummyRequest()) == "10.0.0.1"


def test_trusted_proxy_sanitization_and_whitespace_handling(monkeypatch):
    """When TRUSTED_PROXY is true, safely trims whitespace and ignores empty entries."""
    monkeypatch.setenv("TRUSTED_PROXY", "true")
    limiter = InMemoryRateLimiter()

    class DummyRequest:
        client = type("Client", (), {"host": "10.0.0.1"})()
        headers = {"x-forwarded-for": "   ,   203.0.113.88  , 198.51.100.2  "}

    assert limiter.get_client_ip(DummyRequest()) == "203.0.113.88"

    # All-empty X-Forwarded-For falls back to socket IP
    class EmptyRequest:
        client = type("Client", (), {"host": "10.0.0.1"})()
        headers = {"x-forwarded-for": "  , ,  "}

    assert limiter.get_client_ip(EmptyRequest()) == "10.0.0.1"


# --- 8. Thread-Safety and Concurrency ---

def test_concurrent_requests_thread_safety():
    """Verify that concurrent requests across threads do not bypass the rate limit."""
    limiter = InMemoryRateLimiter(guest_limit=10, window_seconds=60)

    class DummyRequest:
        client = type("Client", (), {"host": "192.168.1.100"})()
        headers = {}

    req = DummyRequest()
    results = []

    def make_request():
        try:
            limiter.check_rate_limit(req)
            results.append("success")
        except HTTPException as e:
            results.append(f"error:{e.status_code}")

    # Launch 25 concurrent threads competing for 10 slots
    with ThreadPoolExecutor(max_workers=10) as executor:
        futures = [executor.submit(make_request) for _ in range(25)]
        for f in futures:
            f.result()

    successes = [r for r in results if r == "success"]
    rate_limited = [r for r in results if r == "error:429"]

    assert len(successes) == 10
    assert len(rate_limited) == 15
