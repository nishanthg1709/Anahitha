import os
import time
from unittest.mock import MagicMock, patch
import pytest
from fastapi.testclient import TestClient

from main import app
from app.chat_service import (
    generate_companion_reply,
    is_transient_error,
    FRIENDLY_ERROR_MESSAGE,
)
from app.config import (
    get_gemini_timeout_ms,
    get_gemini_max_retries,
    get_ai_total_timeout_seconds,
)
from app.limiter import rate_limiter

client = TestClient(app)


@pytest.fixture(autouse=True)
def reset_state():
    rate_limiter.reset()


# --- 1. Transient vs. Non-Transient Classification ---

def test_transient_error_classification():
    """Verify that only genuinely transient server and network errors are classified as transient."""
    # Transient errors (eligible for bounded retry or fallback)
    assert is_transient_error(Exception("503 Service Unavailable: High load")) is True
    assert is_transient_error(Exception("504 Gateway Timeout")) is True
    assert is_transient_error(Exception("429 ResourceExhausted: Quota exceeded for today")) is True
    assert is_transient_error(Exception("500 Internal Server Error")) is True
    assert is_transient_error(Exception("502 Bad Gateway")) is True
    assert is_transient_error(TimeoutError("Request deadline exceeded")) is True
    assert is_transient_error(ConnectionError("Connection reset by peer")) is True
    assert is_transient_error(OSError("Remote disconnected")) is True

    # Non-transient errors (MUST NOT be retried)
    assert is_transient_error(Exception("400 Bad Request: Invalid argument supplied")) is False
    assert is_transient_error(Exception("401 Unauthorized: Invalid API key")) is False
    assert is_transient_error(Exception("403 Forbidden: Permission denied for project")) is False
    assert is_transient_error(Exception("404 Not Found: Model gemini-unknown does not exist")) is False


# --- 2. Bounded Retries on Primary Model ---

@patch("app.chat_service.time.sleep")
@patch("app.chat_service.genai.Client")
def test_transient_failure_retries_and_succeeds_on_second_attempt(mock_client_cls, mock_sleep, monkeypatch):
    """
    When primary model encounters a transient error on attempt 1,
    it should retry boundedly and succeed on attempt 2.
    """
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-12345")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "")  # No fallback model
    monkeypatch.setenv("GEMINI_MAX_RETRIES", "1")

    mock_client = MagicMock()
    mock_client_cls.return_value = mock_client

    success_resp = MagicMock()
    success_resp.text = "Healthy sleep requires consistent habits."

    # Fail on attempt 1 with transient 503, succeed on attempt 2
    mock_client.models.generate_content.side_effect = [
        Exception("503 UNAVAILABLE: High demand"),
        success_resp,
    ]

    reply, err = generate_companion_reply("How can I sleep better?", mode="wellness")
    assert reply == "Healthy sleep requires consistent habits."
    assert err is None
    assert mock_client.models.generate_content.call_count == 2
    mock_sleep.assert_called_once()


@patch("app.chat_service.time.sleep")
@patch("app.chat_service.genai.Client")
def test_transient_failure_exhausts_retries_and_fails_gracefully(mock_client_cls, mock_sleep, monkeypatch):
    """
    When transient failure persists across all attempts, bounded retries stop
    at max_retries and return a safe friendly error without crashing.
    """
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-12345")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "")
    monkeypatch.setenv("GEMINI_MAX_RETRIES", "1")

    mock_client = MagicMock()
    mock_client_cls.return_value = mock_client
    mock_client.models.generate_content.side_effect = Exception("503 UNAVAILABLE")

    reply, err = generate_companion_reply("How can I sleep better?", mode="wellness")
    assert reply == FRIENDLY_ERROR_MESSAGE
    assert "AI generation error" in err
    # Exactly 2 calls (1 initial + 1 retry)
    assert mock_client.models.generate_content.call_count == 2


# --- 3. Non-Transient Failure Handling ---

@patch("app.chat_service.time.sleep")
@patch("app.chat_service.genai.Client")
def test_non_transient_error_never_retried(mock_client_cls, mock_sleep, monkeypatch):
    """
    Non-transient errors (such as 401 Unauthorized or 400 Bad Request) must NOT be retried.
    """
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-12345")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "")
    monkeypatch.setenv("GEMINI_MAX_RETRIES", "2")

    mock_client = MagicMock()
    mock_client_cls.return_value = mock_client
    mock_client.models.generate_content.side_effect = Exception("401 Unauthorized: Invalid API Key")

    reply, err = generate_companion_reply("Hello Dr. Anahitha", mode="chat")
    assert reply == FRIENDLY_ERROR_MESSAGE
    assert "AI generation error" in err
    # Must only call ONCE (no retry)
    assert mock_client.models.generate_content.call_count == 1
    mock_sleep.assert_not_called()


@patch("app.chat_service.genai.Client")
def test_non_transient_error_never_invokes_fallback(mock_client_cls, monkeypatch):
    """
    If the error is non-transient (e.g. 403 Forbidden), fallback model should NOT be called.
    """
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-12345")
    monkeypatch.setenv("GEMINI_MODEL", "primary-model")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "fallback-model")

    mock_client = MagicMock()
    mock_client_cls.return_value = mock_client
    mock_client.models.generate_content.side_effect = Exception("403 PERMISSION_DENIED")

    reply, err = generate_companion_reply("Hello Dr. Anahitha", mode="chat")
    assert reply == FRIENDLY_ERROR_MESSAGE
    # Client initialized only once for primary, never for fallback
    assert mock_client_cls.call_count == 1


# --- 4. Fallback Model Failover on Transient Error ---

@patch("app.chat_service.genai.Client")
def test_fallback_model_invoked_on_primary_transient_error(mock_client_cls, monkeypatch):
    """
    When primary model encounters a transient 503 error and fallback model is configured,
    it fails over to the fallback model cleanly.
    """
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-12345")
    monkeypatch.setenv("GEMINI_MODEL", "primary-model")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "fallback-model")

    primary_client = MagicMock()
    primary_client.models.generate_content.side_effect = Exception("503 UNAVAILABLE: High demand")

    fallback_client = MagicMock()
    fb_resp = MagicMock()
    fb_resp.text = "Response from fallback model."
    fallback_client.models.generate_content.return_value = fb_resp

    mock_client_cls.side_effect = [primary_client, fallback_client]

    reply, err = generate_companion_reply("Help me with hydration", mode="guidance")
    assert reply == "Response from fallback model."
    assert err is None
    assert mock_client_cls.call_count == 2


# --- 5. Malformed, Empty, and Blocked Responses ---

@patch("app.chat_service.genai.Client")
def test_empty_text_response_handled_gracefully(mock_client_cls, monkeypatch):
    """An empty text response from AI provider returns a friendly error message and does not crash."""
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-12345")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "")

    mock_client = MagicMock()
    mock_client_cls.return_value = mock_client
    mock_resp = MagicMock()
    mock_resp.text = "   "  # Only whitespace
    mock_client.models.generate_content.return_value = mock_resp

    reply, err = generate_companion_reply("Tell me something", mode="chat")
    assert reply == FRIENDLY_ERROR_MESSAGE
    assert "Empty response" in err or "AI generation error" in err


@patch("app.chat_service.genai.Client")
def test_response_text_property_raising_exception_handled_gracefully(mock_client_cls, monkeypatch):
    """If accessing response.text raises ValueError (e.g. safety block), handle without crashing."""
    monkeypatch.setenv("GEMINI_API_KEY", "test-key-12345")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "")

    mock_client = MagicMock()
    mock_client_cls.return_value = mock_client

    class FaultyResponse:
        @property
        def text(self):
            raise ValueError("The response.parts list is empty due to safety block")

    mock_client.models.generate_content.return_value = FaultyResponse()

    reply, err = generate_companion_reply("Tell me something", mode="chat")
    assert reply == FRIENDLY_ERROR_MESSAGE


# --- 6. Sensitive Data and API Key Redaction ---

@patch("app.chat_service.genai.Client")
def test_api_key_redacted_from_error_logs_and_returns(mock_client_cls, monkeypatch):
    """Sensitive API keys must never be exposed in returned error strings or logs."""
    fake_key = "AIzaSyDUMMYKEY123456789"
    monkeypatch.setenv("GEMINI_API_KEY", fake_key)
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "")

    mock_client = MagicMock()
    mock_client_cls.return_value = mock_client
    mock_client.models.generate_content.side_effect = Exception(f"Failed with key {fake_key} at endpoint")

    reply, err = generate_companion_reply("Health question", mode="chat")
    assert reply == FRIENDLY_ERROR_MESSAGE
    assert fake_key not in (err or "")
    assert fake_key not in reply


# --- 7. Emergency Screening Bypasses AI Failures ---

@patch("app.chat_service.genai.Client")
def test_emergency_bypasses_all_ai_failures(mock_client_cls, monkeypatch):
    """
    CRITICAL CLINICAL SAFETY:
    Even when Gemini is completely unavailable, emergency screening executes offline
    and immediately returns emergency instructions (hotline 112) without calling Gemini.
    """
    monkeypatch.setenv("GEMINI_API_KEY", "dummy-key")
    mock_client = MagicMock()
    mock_client_cls.return_value = mock_client
    mock_client.models.generate_content.side_effect = Exception("503 Severe outage")

    resp = client.post(
        "/api/chat",
        json={"message": "I am having severe crushing chest pain radiating to left arm", "mode": "chat"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["emergency"] is True
    assert data["category"] == "CARDIAC"
    assert "112" in (data["helpline"] or "") or "112" in data["reply"]
    # Gemini was never called
    mock_client.models.generate_content.assert_not_called()


# --- 8. Configuration Validation ---

def test_ai_configuration_defaults_and_custom(monkeypatch):
    """Validate default and custom timeout/retry configurations."""
    monkeypatch.delenv("GEMINI_TIMEOUT_MS", raising=False)
    monkeypatch.delenv("GEMINI_MAX_RETRIES", raising=False)
    monkeypatch.delenv("AI_TOTAL_TIMEOUT_SECONDS", raising=False)

    assert get_gemini_timeout_ms() == 10000
    assert get_gemini_max_retries() == 1
    assert get_ai_total_timeout_seconds() == 15.0

    monkeypatch.setenv("GEMINI_TIMEOUT_MS", "8000")
    monkeypatch.setenv("GEMINI_MAX_RETRIES", "2")
    monkeypatch.setenv("AI_TOTAL_TIMEOUT_SECONDS", "20.0")

    assert get_gemini_timeout_ms() == 8000
    assert get_gemini_max_retries() == 2
    assert get_ai_total_timeout_seconds() == 20.0

    # Fallback bounds
    monkeypatch.setenv("GEMINI_MAX_RETRIES", "10")  # Capped at 3
    assert get_gemini_max_retries() == 3

    monkeypatch.setenv("GEMINI_TIMEOUT_MS", "invalid")
    assert get_gemini_timeout_ms() == 10000
