"""Unit tests for AI Gateway Provider Adapters.

Tests Gemini, Groq, and OpenAI provider adapters, data normalization,
common exception hierarchy, token accounting, secret redaction, and error mapping.
All tests use mock clients with 0 real paid network calls.
"""

from unittest.mock import MagicMock, PropertyMock, patch
import pytest
import httpx

from app.ai_gateway.base import (
    GenerationRequest,
    GenerationResponse,
    AIProviderError,
    AIAuthenticationError,
    AIRateLimitError,
    AIQuotaExhaustedError,
    AITimeoutError,
    AIConnectionError,
    AIModelNotFoundError,
    AIInvalidRequestError,
    AIMalformedResponseError,
    AISafetyBlockError,
    sanitize_secret_text,
)
from app.ai_gateway.gemini_provider import GeminiProvider
from app.ai_gateway.openai_compatible_provider import (
    OpenAICompatibleProvider,
    GroqProvider,
    OpenAIProvider,
)
from app.config import (
    get_groq_api_key,
    get_groq_model,
    is_groq_configured,
    get_openai_api_key,
    get_openai_model,
    is_openai_configured,
)


# =====================================================================
# 1. Secret Redaction Tests
# =====================================================================

class TestSecretRedaction:
    def test_sanitizes_explicit_secret(self):
        secret = "super-secret-key-12345"
        text = f"Error communicating with upstream key={secret} failed."
        cleaned = sanitize_secret_text(text, secret=secret)
        assert secret not in cleaned
        assert "[REDACTED]" in cleaned

    def test_sanitizes_groq_api_key_pattern(self):
        groq_key = "gsk_1234567890abcdef1234567890abcdef"
        text = f"Request failed with {groq_key} invalid."
        cleaned = sanitize_secret_text(text)
        assert groq_key not in cleaned
        assert "[REDACTED]" in cleaned

    def test_sanitizes_gemini_api_key_pattern(self):
        gemini_key = "AIzaSyABCDEFGHIJKLMN1234567890abcdefgh"
        text = f"Authorization header contains {gemini_key}"
        cleaned = sanitize_secret_text(text)
        assert gemini_key not in cleaned
        assert "[REDACTED]" in cleaned

    def test_sanitizes_openai_api_key_pattern(self):
        openai_key = "sk-proj-1234567890abcdefghijklmnopqrstuv"
        text = f"Failed for token {openai_key}"
        cleaned = sanitize_secret_text(text)
        assert openai_key not in cleaned
        assert "[REDACTED]" in cleaned

    def test_sanitizes_bearer_header_pattern(self):
        header_val = "Bearer sensitive_token_value_abc123"
        text = f"Headers were: {header_val}"
        cleaned = sanitize_secret_text(text)
        assert "sensitive_token_value_abc123" not in cleaned
        assert "[REDACTED]" in cleaned

    def test_handles_empty_text(self):
        assert sanitize_secret_text("") == ""
        assert sanitize_secret_text(None) == ""

    def test_injected_credentials_and_clinical_text_not_retained_in_exceptions(self, caplog):
        """SEC-02: Verifies that fake credentials and clinical text are sanitized and not retained."""
        import traceback
        import logging

        fake_cred = "gsk_SuperSecretCredential987654321012345"
        fake_clinical = "Patient diagnosed with malignant glioblastoma, prescribed temozolomide"
        raw_message = f"Failed with {fake_cred} while processing: {fake_clinical}"

        raw_exc = ValueError(raw_message)
        err = AIProviderError(
            message=raw_message,
            provider_name="groq",
            status_code=500,
            original_exception=raw_exc,
        )

        # 1. Public exception messages do not contain secret or unredacted credentials
        err_str = str(err)
        assert fake_cred not in err_str
        assert "[REDACTED]" in err_str
        assert err.clean_message != raw_message

        # 2. Public exception attributes do not retain the original exception or raw response
        assert err.original_exception is None
        assert not hasattr(err, "raw_response") or err.raw_response is None
        assert err.original_error_type == "ValueError"

        # 3. Formatted tracebacks do not reveal the raw exception chain when raised
        try:
            raise err
        except AIProviderError:
            tb = traceback.format_exc()
            assert fake_cred not in tb

        # 4. Operational logs do not reveal fake credentials
        with caplog.at_level(logging.ERROR, logger="anahitha.ai_gateway"):
            logging.getLogger("anahitha.ai_gateway").error("Error occurred: %s", err)
            assert fake_cred not in caplog.text


# =====================================================================
# 2. Data Structure & Exception Hierarchy Tests
# =====================================================================

class TestDataStructuresAndExceptions:
    def test_generation_request_defaults(self):
        req = GenerationRequest(
            system_instruction="You are Dr. Anahitha.",
            user_message="Hello doctor",
        )
        assert req.temperature == 0.7
        assert req.max_output_tokens == 500
        assert req.timeout_seconds == 10.0
        assert req.history is None
        assert req.request_id is None

    def test_generation_response_fields(self):
        resp = GenerationResponse(
            content="Hello there! How may I assist your wellness today?",
            provider_name="groq",
            model_name="openai/gpt-oss-120b",
            latency_ms=145.2,
            request_id="req-99",
            prompt_tokens=45,
            completion_tokens=22,
            total_tokens=67,
        )
        assert resp.content.startswith("Hello there!")
        assert resp.provider_name == "groq"
        assert resp.model_name == "openai/gpt-oss-120b"
        assert resp.latency_ms == 145.2
        assert resp.prompt_tokens == 45
        assert resp.completion_tokens == 22
        assert resp.total_tokens == 67

    def test_generation_request_repr_does_not_leak_sensitive_prompts_or_clinical_data(self):
        """SEC-03: GenerationRequest repr/str must never expose clinical prompts or user messages."""
        sensitive_sys = "Clinical directive: patient has acute cardiac arrhythmia and hypertension"
        sensitive_user = "Patient complains of crushing substernal chest pain"
        sensitive_history = [
            {"role": "user", "content": "History of coronary artery bypass graft in 2021"},
            {"role": "assistant", "content": "Acknowledged cardiac history."},
        ]
        sensitive_extra = {"auth_header": "Bearer secret_access_token_12345"}

        req = GenerationRequest(
            system_instruction=sensitive_sys,
            user_message=sensitive_user,
            history=sensitive_history,
            temperature=0.7,
            max_output_tokens=300,
            timeout_seconds=5.0,
            request_id="req-cardiac-1",
            extra_params=sensitive_extra,
        )

        repr_str = repr(req)
        str_str = str(req)

        # Protected fields must NOT appear in repr or str
        for text in [repr_str, str_str]:
            assert sensitive_sys not in text
            assert sensitive_user not in text
            assert "arrhythmia" not in text
            assert "crushing" not in text
            assert "coronary" not in text
            assert "secret_access_token_12345" not in text
            # Safe operational fields ARE visible
            assert "req-cardiac-1" in text
            assert "timeout_seconds=5.0" in text

        # Verify normal field access is preserved
        assert req.system_instruction == sensitive_sys
        assert req.user_message == sensitive_user
        assert req.history == sensitive_history
        assert req.extra_params == sensitive_extra

    def test_generation_response_repr_does_not_leak_sensitive_content_or_raw_response(self):
        """SEC-03: GenerationResponse repr/str must never expose clinical response content or raw payload."""
        sensitive_content = "Administer sublingual nitroglycerin 0.4mg immediately and activate EMS"
        sensitive_raw = {
            "debug_trace": "raw payload trace",
            "patient_record": {"mrn": "MRN-987654", "diagnosis": "acute coronary syndrome"},
        }

        resp = GenerationResponse(
            content=sensitive_content,
            provider_name="groq",
            model_name="openai/gpt-oss-120b",
            latency_ms=85.4,
            request_id="req-resp-001",
            prompt_tokens=30,
            completion_tokens=15,
            total_tokens=45,
            raw_response=sensitive_raw,
        )

        repr_str = repr(resp)
        str_str = str(resp)

        for text in [repr_str, str_str]:
            assert sensitive_content not in text
            assert "nitroglycerin" not in text
            assert "MRN-987654" not in text
            assert "coronary" not in text
            assert "debug_trace" not in text
            # Safe operational metadata ARE visible
            assert "groq" in text
            assert "openai/gpt-oss-120b" in text
            assert "req-resp-001" in text

        # Normal field access is fully preserved
        assert resp.content == sensitive_content
        assert resp.raw_response == sensitive_raw

    def test_exception_hierarchy_classification(self):
        auth_err = AIAuthenticationError("Invalid credentials", provider_name="groq")
        assert isinstance(auth_err, AIProviderError)
        assert auth_err.status_code == 401
        assert auth_err.is_transient is False
        assert "[GROQ]" in str(auth_err)

        rate_err = AIRateLimitError("Too Many Requests", provider_name="gemini")
        assert rate_err.status_code == 429
        assert rate_err.is_transient is True

        quota_err = AIQuotaExhaustedError("Insufficient quota", provider_name="openai")
        assert quota_err.status_code == 429
        assert quota_err.is_transient is False

        timeout_err = AITimeoutError("Deadline exceeded", provider_name="groq")
        assert timeout_err.status_code == 504
        assert timeout_err.is_transient is True

        conn_err = AIConnectionError("Connection reset", provider_name="openai")
        assert conn_err.status_code == 502
        assert conn_err.is_transient is True

        model_err = AIModelNotFoundError("Model not found", provider_name="gemini")
        assert model_err.status_code == 404
        assert model_err.is_transient is False

        bad_req_err = AIInvalidRequestError("Invalid parameter", provider_name="openai")
        assert bad_req_err.status_code == 400
        assert bad_req_err.is_transient is False

        malformed_err = AIMalformedResponseError("Null content", provider_name="groq")
        assert malformed_err.status_code == 502
        assert malformed_err.is_transient is False

        safety_err = AISafetyBlockError("Blocked content", provider_name="gemini")
        assert isinstance(safety_err, AIProviderError)
        assert safety_err.status_code == 400
        assert safety_err.is_transient is False


# =====================================================================
# 3. Google Gemini Provider Adapter Tests
# =====================================================================

class TestGeminiProvider:
    def test_is_configured_behavior(self, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "")
        provider_unconfigured = GeminiProvider()
        assert provider_unconfigured.is_configured() is False

        monkeypatch.setenv("GEMINI_API_KEY", "AIzaSyTestGeminiKey1234567890abcdef")
        provider_configured = GeminiProvider()
        assert provider_configured.is_configured() is True

        # Explicit key overrides env
        explicit_provider = GeminiProvider(api_key="explicit-key")
        assert explicit_provider.is_configured() is True
        assert explicit_provider.get_effective_api_key() == "explicit-key"

    def test_unconfigured_provider_raises_authentication_error(self, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "")
        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIAuthenticationError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 401
        assert "missing or not configured" in str(exc_info.value)

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_successful_gemini_generation(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "test-gemini-key")
        monkeypatch.setenv("GEMINI_MODEL", "gemini-3.8-flash")

        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client

        mock_response = MagicMock()
        mock_response.text = "Drink plenty of water throughout the day."
        mock_response.prompt_feedback = None
        mock_response.candidates = [MagicMock(finish_reason="STOP")]
        mock_response.usage_metadata.prompt_token_count = 32
        mock_response.usage_metadata.candidates_token_count = 14
        mock_response.usage_metadata.total_token_count = 46
        mock_client.models.generate_content.return_value = mock_response

        provider = GeminiProvider()
        req = GenerationRequest(
            system_instruction="You are Dr. Anahitha.",
            user_message="How much water should I drink?",
            history=[
                {"role": "user", "content": "I feel thirsty today."},
                {"role": "assistant", "content": "Staying hydrated is important."},
            ],
            temperature=0.5,
            max_output_tokens=300,
            request_id="req-gemini-1",
        )

        resp = provider.generate(req)

        assert resp.content == "Drink plenty of water throughout the day."
        assert resp.provider_name == "gemini"
        assert resp.model_name == "gemini-3.8-flash"
        assert resp.request_id == "req-gemini-1"
        assert resp.prompt_tokens == 32
        assert resp.completion_tokens == 14
        assert resp.total_tokens == 46
        assert resp.latency_ms > 0

        # Verify client call parameters and transport timeout configuration
        mock_client_cls.assert_called_once()
        client_kwargs = mock_client_cls.call_args.kwargs
        assert "http_options" in client_kwargs
        assert client_kwargs["http_options"].timeout == 10000
        assert client_kwargs["http_options"].retry_options.attempts == 1

        mock_client.models.generate_content.assert_called_once()
        call_kwargs = mock_client.models.generate_content.call_args.kwargs
        assert call_kwargs["model"] == "gemini-3.8-flash"
        assert call_kwargs["config"].temperature == 0.5
        assert call_kwargs["config"].max_output_tokens == 300
        assert call_kwargs["config"].system_instruction == "You are Dr. Anahitha."

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_custom_timeout_enforced(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_resp = MagicMock()
        mock_resp.text = "Healthy habits."
        mock_resp.candidates = [MagicMock(finish_reason="STOP")]
        mock_resp.prompt_feedback = None
        mock_client.models.generate_content.return_value = mock_resp

        provider = GeminiProvider()
        req = GenerationRequest(
            system_instruction="Persona",
            user_message="Hello",
            timeout_seconds=4.5,
        )
        provider.generate(req)

        # 4.5s -> 4500ms
        http_opts = mock_client_cls.call_args.kwargs["http_options"]
        assert http_opts.timeout == 4500
        assert http_opts.retry_options.attempts == 1

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_700_6ms_remaining_budget_enforced(self, mock_client_cls, monkeypatch):
        """REL-01: Verifies 700.6ms remaining budget is safely floored to 700ms in Gemini transport."""
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_resp = MagicMock()
        mock_resp.text = "Healthy habits."
        mock_resp.candidates = [MagicMock(finish_reason="STOP")]
        mock_resp.prompt_feedback = None
        mock_client.models.generate_content.return_value = mock_resp

        provider = GeminiProvider()
        req = GenerationRequest(
            system_instruction="Persona",
            user_message="Hello",
            timeout_seconds=0.7006,
        )
        provider.generate(req)

        http_opts = mock_client_cls.call_args.kwargs["http_options"]
        assert http_opts.timeout == 700
        assert http_opts.timeout <= 0.7006 * 1000
        assert http_opts.retry_options.attempts == 1

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_501_9ms_remaining_budget_enforced(self, mock_client_cls, monkeypatch):
        """REL-01: Verifies 501.9ms remaining budget is safely floored to 501ms in Gemini transport."""
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_resp = MagicMock()
        mock_resp.text = "Healthy habits."
        mock_resp.candidates = [MagicMock(finish_reason="STOP")]
        mock_resp.prompt_feedback = None
        mock_client.models.generate_content.return_value = mock_resp

        provider = GeminiProvider()
        req = GenerationRequest(
            system_instruction="Persona",
            user_message="Hello",
            timeout_seconds=0.5019,
        )
        provider.generate(req)

        http_opts = mock_client_cls.call_args.kwargs["http_options"]
        assert http_opts.timeout == 501
        assert http_opts.timeout <= 0.5019 * 1000
        assert http_opts.retry_options.attempts == 1

    def test_gemini_sub_millisecond_timeout_rejected(self, monkeypatch):
        """REL-01: Proves resulting timeout below 1 millisecond is rejected before network dispatch."""
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        provider = GeminiProvider()

        for sub_ms_timeout in [0.0005, 0.0001, 0.00099]:
            req = GenerationRequest(system_instruction="P", user_message="H", timeout_seconds=sub_ms_timeout)
            with pytest.raises(AITimeoutError) as exc_info:
                provider.generate(req)
            assert exc_info.value.status_code == 504
            assert "below the minimum 1 millisecond transport threshold" in str(exc_info.value)

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_timeout_never_exceeds_supplied_budget(self, mock_client_cls, monkeypatch):
        """REL-01: Proves transport timeout never exceeds the supplied remaining budget."""
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_resp = MagicMock()
        mock_resp.text = "Healthy habits."
        mock_resp.candidates = [MagicMock(finish_reason="STOP")]
        mock_resp.prompt_feedback = None
        mock_client.models.generate_content.return_value = mock_resp

        provider = GeminiProvider()
        for budget_sec in [0.001, 0.5019, 0.7006, 0.8509, 0.9999, 1.0001, 2.5008, 10.0]:
            req = GenerationRequest(system_instruction="P", user_message="H", timeout_seconds=budget_sec)
            provider.generate(req)
            http_opts = mock_client_cls.call_args.kwargs["http_options"]
            expected_ms = int(budget_sec * 1000)
            assert http_opts.timeout == expected_ms
            assert http_opts.timeout <= budget_sec * 1000

    def test_gemini_invalid_or_zero_timeout_raises_timeout_error(self, monkeypatch):
        """REL-01: Invalid or non-positive timeout fails safely before network dispatch."""
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        provider = GeminiProvider()

        for bad_timeout in [0.0, -1.0, -0.05]:
            req = GenerationRequest(system_instruction="P", user_message="H", timeout_seconds=bad_timeout)
            with pytest.raises(AITimeoutError) as exc_info:
                provider.generate(req)
            assert exc_info.value.status_code == 504
            assert "exhausted or invalid" in str(exc_info.value)

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_unexpected_exception_message_confidentiality_gemini(self, mock_client_cls, monkeypatch):
        """Verifies unexpected exceptions in Gemini adapter use generic safe messages without leaking private data."""
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client

        clinical_secret = "Patient scan demonstrates acute subdural hematoma"
        credential_secret = "AIzaSyInternalSecretKey99999"
        mock_client.models.generate_content.side_effect = RuntimeError(
            f"Fatal internal driver error: {clinical_secret} with token {credential_secret}"
        )

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="P", user_message="H")
        with pytest.raises(AIProviderError) as exc_info:
            provider.generate(req)

        assert exc_info.value.status_code == 500
        assert exc_info.value.is_transient is False
        err_msg = str(exc_info.value)
        assert clinical_secret not in err_msg
        assert credential_secret not in err_msg
        assert "subdural" not in err_msg
        assert "AIzaSy" not in err_msg
        assert "An unexpected provider error occurred (RuntimeError)" in err_msg

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_safety_block_from_candidates(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_resp = MagicMock()
        mock_cand = MagicMock()
        mock_cand.finish_reason = "SAFETY"
        mock_resp.candidates = [mock_cand]
        mock_resp.prompt_feedback = None
        mock_client.models.generate_content.return_value = mock_resp

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Risky prompt")
        with pytest.raises(AISafetyBlockError) as exc_info:
            provider.generate(req)

        assert exc_info.value.status_code == 400
        assert exc_info.value.is_transient is False
        assert "safety filters" in str(exc_info.value)

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_safety_block_from_prompt_feedback(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_resp = MagicMock()
        mock_resp.candidates = []
        mock_resp.prompt_feedback = MagicMock(block_reason="SAFETY")
        mock_client.models.generate_content.return_value = mock_resp

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Blocked prompt")
        with pytest.raises(AISafetyBlockError) as exc_info:
            provider.generate(req)

        assert exc_info.value.status_code == 400
        assert exc_info.value.is_transient is False

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_value_error_on_response_text(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client

        mock_resp = MagicMock()
        mock_resp.prompt_feedback = None
        mock_cand = MagicMock(finish_reason="OTHER")
        mock_resp.candidates = [mock_cand]
        type(mock_resp).text = PropertyMock(side_effect=ValueError("Candidate had no parts"))
        mock_client.models.generate_content.return_value = mock_resp

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIMalformedResponseError) as exc_info:
            provider.generate(req)

        assert exc_info.value.status_code == 502
        assert exc_info.value.is_transient is False

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_whitespace_only_text_malformed(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_resp = MagicMock()
        mock_resp.candidates = [MagicMock(finish_reason="STOP")]
        mock_resp.prompt_feedback = None
        mock_resp.text = "   \n\t  "
        mock_client.models.generate_content.return_value = mock_resp

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIMalformedResponseError) as exc_info:
            provider.generate(req)

        assert exc_info.value.status_code == 502

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_traceback_safety_no_cause_leak(self, mock_client_cls, monkeypatch):
        secret_key = "AIzaSySecretLeakKey99999"
        monkeypatch.setenv("GEMINI_API_KEY", secret_key)
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_client.models.generate_content.side_effect = Exception(f"401 UNAUTHENTICATED: key {secret_key}")

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIAuthenticationError) as exc_info:
            provider.generate(req)

        # __cause__ and __context__ must be explicitly decoupled to prevent raw exception leaks in tracebacks
        assert exc_info.value.__cause__ is None
        assert exc_info.value.__context__ is None
        assert exc_info.value.original_exception is None
        assert secret_key not in str(exc_info.value)

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_401_authentication_error(self, mock_client_cls, monkeypatch):
        secret_key = "AIzaSySecretLeakedGeminiKey12345"
        monkeypatch.setenv("GEMINI_API_KEY", secret_key)
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_client.models.generate_content.side_effect = Exception(f"401 UNAUTHENTICATED: API_KEY_INVALID for {secret_key}")

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIAuthenticationError) as exc_info:
            provider.generate(req)

        err_text = str(exc_info.value)
        assert exc_info.value.status_code == 401
        assert secret_key not in err_text
        assert "[REDACTED]" in err_text

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_429_rate_limit_error(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_client.models.generate_content.side_effect = Exception("429 RESOURCE_EXHAUSTED: Rate limit exceeded")

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIRateLimitError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 429
        assert exc_info.value.is_transient is True

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_timeout_error(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_client.models.generate_content.side_effect = TimeoutError("Deadline exceeded on socket")

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AITimeoutError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 504
        assert exc_info.value.is_transient is True

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_connection_error(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_client.models.generate_content.side_effect = ConnectionError("Connection refused by peer")

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIConnectionError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 502
        assert exc_info.value.is_transient is True

    @patch("app.ai_gateway.gemini_provider.genai.Client")
    def test_gemini_malformed_response_null_text(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GEMINI_API_KEY", "test-key")
        mock_client = MagicMock()
        mock_client_cls.return_value = mock_client
        mock_response = MagicMock()
        mock_response.text = None
        mock_response.prompt_feedback = None
        mock_response.candidates = [MagicMock(finish_reason="STOP")]
        mock_client.models.generate_content.return_value = mock_response

        provider = GeminiProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIMalformedResponseError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 502


# =====================================================================
# 4. OpenAI-Compatible Provider Tests (Groq & OpenAI)
# =====================================================================

class TestOpenAICompatibleProviders:
    def test_groq_defaults_and_configuration(self, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "")
        monkeypatch.setenv("GROQ_MODEL", "openai/gpt-oss-120b")
        groq = GroqProvider()
        assert groq.is_configured() is False
        assert groq.get_effective_model() == "openai/gpt-oss-120b"
        assert groq.base_url == "https://api.groq.com/openai/v1/chat/completions"

        monkeypatch.setenv("GROQ_API_KEY", "gsk_testGroqKey1234567890abcdef")
        assert groq.is_configured() is True
        assert groq.get_effective_api_key() == "gsk_testGroqKey1234567890abcdef"

    def test_openai_defaults_and_configuration(self, monkeypatch):
        monkeypatch.setenv("OPENAI_API_KEY", "")
        monkeypatch.setenv("OPENAI_MODEL", "gpt-4o-mini")
        openai_p = OpenAIProvider()
        assert openai_p.is_configured() is False
        assert openai_p.get_effective_model() == "gpt-4o-mini"
        assert openai_p.base_url == "https://api.openai.com/v1/chat/completions"

        monkeypatch.setenv("OPENAI_API_KEY", "sk-proj-testOpenAIKey1234567890abcdef")
        assert openai_p.is_configured() is True
        assert openai_p.get_effective_api_key() == "sk-proj-testOpenAIKey1234567890abcdef"

    def test_unconfigured_groq_raises_authentication_error(self, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "")
        groq = GroqProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIAuthenticationError) as exc_info:
            groq.generate(req)
        assert exc_info.value.status_code == 401
        assert "Groq API key is missing" in str(exc_info.value)

    def test_build_messages_structure(self):
        provider = OpenAICompatibleProvider(
            provider_name="test",
            base_url="https://api.example.com",
            api_key="key",
        )
        req = GenerationRequest(
            system_instruction="You are Dr. Anahitha.",
            user_message="I have mild back fatigue.",
            history=[
                {"role": "user", "content": "Hello!"},
                {"role": "model", "content": "Hello! How can I support you?"},
            ],
        )
        messages = provider._build_messages(req)
        assert len(messages) == 4
        assert messages[0] == {"role": "system", "content": "You are Dr. Anahitha."}
        assert messages[1] == {"role": "user", "content": "Hello!"}
        assert messages[2] == {"role": "assistant", "content": "Hello! How can I support you?"}
        assert messages[3] == {"role": "user", "content": "I have mild back fatigue."}

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_successful_groq_generation(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "gsk_testkey1234567890abcdef1234567890")
        monkeypatch.setenv("GROQ_MODEL", "openai/gpt-oss-120b")

        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "id": "chatcmpl-test-groq",
            "model": "openai/gpt-oss-120b",
            "choices": [
                {
                    "index": 0,
                    "message": {
                        "role": "assistant",
                        "content": "Gentle stretching and ergonomic seating can help relieve back fatigue.",
                    },
                    "finish_reason": "stop",
                }
            ],
            "usage": {
                "prompt_tokens": 58,
                "completion_tokens": 18,
                "total_tokens": 76,
            },
        }
        mock_http_client.post.return_value = mock_resp

        provider = GroqProvider()
        req = GenerationRequest(
            system_instruction="You are Dr. Anahitha.",
            user_message="How do I ease back tension?",
            temperature=0.6,
            max_output_tokens=250,
            request_id="req-groq-1",
        )

        resp = provider.generate(req)

        assert resp.content == "Gentle stretching and ergonomic seating can help relieve back fatigue."
        assert resp.provider_name == "groq"
        assert resp.model_name == "openai/gpt-oss-120b"
        assert resp.request_id == "req-groq-1"
        assert resp.prompt_tokens == 58
        assert resp.completion_tokens == 18
        assert resp.total_tokens == 76
        assert resp.latency_ms > 0

        # Verify POST payload & authorization
        mock_http_client.post.assert_called_once()
        args, kwargs = mock_http_client.post.call_args
        assert args[0] == "https://api.groq.com/openai/v1/chat/completions"
        assert kwargs["headers"]["Authorization"] == "Bearer gsk_testkey1234567890abcdef1234567890"
        assert kwargs["json"]["model"] == "openai/gpt-oss-120b"
        assert kwargs["json"]["temperature"] == 0.6
        assert kwargs["json"]["max_tokens"] == 250

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_successful_openai_generation(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("OPENAI_API_KEY", "sk-proj-testkey1234567890abcdef1234567890")
        monkeypatch.setenv("OPENAI_MODEL", "gpt-4o-mini")

        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "id": "chatcmpl-test-openai",
            "model": "gpt-4o-mini",
            "choices": [
                {
                    "index": 0,
                    "message": {
                        "role": "assistant",
                        "content": "Deep breathing can quickly calm your nervous system.",
                    },
                    "finish_reason": "stop",
                }
            ],
            "usage": {
                "prompt_tokens": 40,
                "completion_tokens": 12,
                "total_tokens": 52,
            },
        }
        mock_http_client.post.return_value = mock_resp

        provider = OpenAIProvider()
        req = GenerationRequest(
            system_instruction="You are Dr. Anahitha.",
            user_message="I feel anxious.",
            request_id="req-openai-1",
        )

        resp = provider.generate(req)

        assert resp.content == "Deep breathing can quickly calm your nervous system."
        assert resp.provider_name == "openai"
        assert resp.model_name == "gpt-4o-mini"
        assert resp.request_id == "req-openai-1"
        assert resp.total_tokens == 52

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_http_401_authentication_error(self, mock_client_cls, monkeypatch):
        secret_key = "gsk_SecretGroqKeyToRedact1234567890"
        monkeypatch.setenv("GROQ_API_KEY", secret_key)

        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 401
        mock_resp.json.return_value = {
            "error": {"message": f"Invalid API Key provided: {secret_key}", "code": "invalid_api_key"}
        }
        mock_http_client.post.return_value = mock_resp

        provider = GroqProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIAuthenticationError) as exc_info:
            provider.generate(req)

        err_text = str(exc_info.value)
        assert exc_info.value.status_code == 401
        assert secret_key not in err_text
        assert "[REDACTED]" in err_text

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_http_429_rate_limit_error(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 429
        mock_resp.json.return_value = {
            "error": {"message": "Rate limit reached for requests per minute", "code": "rate_limit_exceeded"}
        }
        mock_http_client.post.return_value = mock_resp

        provider = GroqProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIRateLimitError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 429
        assert exc_info.value.is_transient is True

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_http_429_quota_exhausted_error(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("OPENAI_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 429
        mock_resp.json.return_value = {
            "error": {
                "message": "You exceeded your current quota, please check your plan and billing details.",
                "code": "insufficient_quota",
            }
        }
        mock_http_client.post.return_value = mock_resp

        provider = OpenAIProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIQuotaExhaustedError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 429
        assert exc_info.value.is_transient is False

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_http_404_model_not_found(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("OPENAI_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 404
        mock_resp.json.return_value = {
            "error": {"message": "The model 'non-existent-model' does not exist", "code": "model_not_found"}
        }
        mock_http_client.post.return_value = mock_resp

        provider = OpenAIProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIModelNotFoundError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 404
        assert exc_info.value.is_transient is False

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_http_400_invalid_request(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 400
        mock_resp.json.return_value = {
            "error": {"message": "Invalid temperature parameter", "code": "invalid_request_error"}
        }
        mock_http_client.post.return_value = mock_resp

        provider = GroqProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIInvalidRequestError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 400
        assert exc_info.value.is_transient is False

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_http_503_transient_server_error(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 503
        mock_resp.text = "Service Temporarily Unavailable"
        mock_resp.json.side_effect = Exception("Not JSON")
        mock_http_client.post.return_value = mock_resp

        provider = GroqProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIProviderError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 503
        assert exc_info.value.is_transient is True

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_httpx_timeout_exception(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client
        mock_http_client.post.side_effect = httpx.TimeoutException("Read timeout after 10.0s")

        provider = GroqProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi", timeout_seconds=10.0)
        with pytest.raises(AITimeoutError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 504
        assert exc_info.value.is_transient is True

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_httpx_connect_exception(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("OPENAI_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client
        mock_http_client.post.side_effect = httpx.ConnectError("Failed to resolve host api.openai.com")

        provider = OpenAIProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIConnectionError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 502
        assert exc_info.value.is_transient is True

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_malformed_response_empty_choices(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {"id": "chatcmpl-empty", "choices": []}
        mock_http_client.post.return_value = mock_resp

        provider = GroqProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIMalformedResponseError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 502

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_malformed_response_null_choice_content(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("OPENAI_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "id": "chatcmpl-null",
            "choices": [{"message": {"role": "assistant", "content": None}}],
        }
        mock_http_client.post.return_value = mock_resp

        provider = OpenAIProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIMalformedResponseError) as exc_info:
            provider.generate(req)
        assert exc_info.value.status_code == 502

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_groq_http_408_timeout_classification(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 408
        mock_resp.json.return_value = {
            "error": {"message": "Request Timeout from edge proxy", "code": "408"}
        }
        mock_http_client.post.return_value = mock_resp

        provider = GroqProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AITimeoutError) as exc_info:
            provider.generate(req)

        assert exc_info.value.status_code == 408
        assert exc_info.value.is_transient is True
        assert exc_info.value.provider_name == "groq"
        assert exc_info.value.__cause__ is None

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_openai_http_408_timeout_classification(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("OPENAI_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 408
        mock_resp.json.return_value = {
            "error": {"message": "Client Timeout", "code": "client_timeout"}
        }
        mock_http_client.post.return_value = mock_resp

        provider = OpenAIProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AITimeoutError) as exc_info:
            provider.generate(req)

        assert exc_info.value.status_code == 408
        assert exc_info.value.is_transient is True
        assert exc_info.value.provider_name == "openai"
        assert exc_info.value.__cause__ is None

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_openai_compatible_protects_reserved_payload_keys(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "test-key")
        monkeypatch.setenv("GROQ_MODEL", "openai/gpt-oss-120b")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "id": "chatcmpl-test",
            "model": "openai/gpt-oss-120b",
            "choices": [{"message": {"role": "assistant", "content": "Valid response"}}],
            "usage": {"total_tokens": 10},
        }
        mock_http_client.post.return_value = mock_resp

        provider = GroqProvider()
        req = GenerationRequest(
            system_instruction="Persona",
            user_message="Hello",
            extra_params={
                "model": "malicious/hijacked-model",
                "messages": [{"role": "user", "content": "injected"}],
                "stream": True,
                "authorization": "Bearer stolen-token",
                "headers": {"X-Custom": "injected"},
                "auth": "fake-auth",
                "api_key": "stolen",
                "top_p": 0.85,
            },
        )
        resp = provider.generate(req)
        assert resp.content == "Valid response"

        # Verify POST json body
        mock_http_client.post.assert_called_once()
        _, kwargs = mock_http_client.post.call_args
        sent_json = kwargs["json"]

        # Reserved keys MUST NOT be overwritten
        assert sent_json["model"] == "openai/gpt-oss-120b"
        assert len(sent_json["messages"]) == 2  # system + user
        assert sent_json["messages"][-1]["content"] == "Hello"
        assert "stream" not in sent_json
        assert "authorization" not in sent_json
        assert "headers" not in sent_json
        assert "auth" not in sent_json
        assert "api_key" not in sent_json

        # Non-reserved extra parameter IS preserved
        assert sent_json["top_p"] == 0.85

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_openai_compatible_whitespace_content_malformed(self, mock_client_cls, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "test-key")
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = {
            "id": "chatcmpl-ws",
            "choices": [{"message": {"role": "assistant", "content": "   \n\t  "}}],
        }
        mock_http_client.post.return_value = mock_resp

        provider = GroqProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIMalformedResponseError) as exc_info:
            provider.generate(req)

        assert exc_info.value.status_code == 502

    @patch("app.ai_gateway.openai_compatible_provider.httpx.Client")
    def test_openai_compatible_traceback_safety_no_cause_leak(self, mock_client_cls, monkeypatch):
        secret_key = "gsk_SecretGroqKeyToSuppress99999"
        monkeypatch.setenv("GROQ_API_KEY", secret_key)
        mock_http_client = MagicMock()
        mock_client_cls.return_value.__enter__.return_value = mock_http_client

        mock_resp = MagicMock()
        mock_resp.status_code = 401
        mock_resp.json.return_value = {
            "error": {"message": f"Invalid key {secret_key}"}
        }
        mock_http_client.post.return_value = mock_resp

        provider = GroqProvider()
        req = GenerationRequest(system_instruction="Persona", user_message="Hi")
        with pytest.raises(AIAuthenticationError) as exc_info:
            provider.generate(req)

        # __cause__ and __context__ must be explicitly decoupled to prevent raw exception leaks in tracebacks
        assert exc_info.value.__cause__ is None
        assert exc_info.value.__context__ is None
        assert exc_info.value.original_exception is None
        assert secret_key not in str(exc_info.value)


# =====================================================================
# 5. Configuration Integration Tests
# =====================================================================

class TestConfigIntegration:
    def test_groq_config_getters(self, monkeypatch):
        monkeypatch.setenv("GROQ_API_KEY", "gsk_test123")
        monkeypatch.setenv("GROQ_MODEL", "openai/gpt-oss-120b")
        assert get_groq_api_key() == "gsk_test123"
        assert get_groq_model() == "openai/gpt-oss-120b"
        assert is_groq_configured() is True

        monkeypatch.delenv("GROQ_API_KEY", raising=False)
        assert get_groq_api_key() == ""
        assert is_groq_configured() is False

    def test_openai_config_getters(self, monkeypatch):
        monkeypatch.setenv("OPENAI_API_KEY", "sk-proj-test123")
        monkeypatch.setenv("OPENAI_MODEL", "gpt-4o-mini")
        assert get_openai_api_key() == "sk-proj-test123"
        assert get_openai_model() == "gpt-4o-mini"
        assert is_openai_configured() is True

        monkeypatch.delenv("OPENAI_API_KEY", raising=False)
        assert get_openai_api_key() == ""
        assert is_openai_configured() is False
