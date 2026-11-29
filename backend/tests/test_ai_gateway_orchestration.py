"""Unit and Regression Tests for AI Gateway Orchestration Engine (Phase 2.2).

Validates provider selection, ordering, configuration checks, transient failover,
strict non-transient halting, timeout budget enforcement, and safe observability.
All tests run with mocked providers — zero live or paid API calls.
"""

from dataclasses import replace
import logging
import pytest
from unittest.mock import MagicMock, patch

from app.ai_gateway.base import (
    BaseAIProvider,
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
    AIGatewayError,
)
from app.ai_gateway.gateway import (
    AIGateway,
    create_default_providers,
)


class MockProvider(BaseAIProvider):
    """Configurable mock provider for orchestration testing."""

    def __init__(
        self,
        name: str,
        configured: bool = True,
        default_model: str = "mock-model-v1",
    ):
        super().__init__(provider_name=name, default_model=default_model)
        self._configured = configured
        self.generate_call_count = 0
        self.received_requests: list[GenerationRequest] = []
        self.side_effect = None
        self.return_response = None

    def is_configured(self) -> bool:
        return self._configured

    def generate(self, request: GenerationRequest) -> GenerationResponse:
        self.generate_call_count += 1
        self.received_requests.append(request)

        if self.side_effect:
            if isinstance(self.side_effect, Exception):
                raise self.side_effect
            elif callable(self.side_effect):
                return self.side_effect(request)
            elif isinstance(self.side_effect, list):
                effect = self.side_effect.pop(0)
                if isinstance(effect, Exception):
                    raise effect
                return effect

        if self.return_response:
            return self.return_response

        return GenerationResponse(
            content=f"Mock response from {self.provider_name}",
            provider_name=self.provider_name,
            model_name=self.default_model,
            latency_ms=25.0,
            request_id=request.request_id,
            prompt_tokens=10,
            completion_tokens=5,
            total_tokens=15,
        )


# =====================================================================
# A. Provider Selection and Configuration Tests
# =====================================================================

class TestProviderSelectionAndConfig:
    """Verifies provider registry, order resolution, validation, and deduplication."""

    def test_default_provider_order(self):
        gateway = AIGateway(
            providers={
                "gemini": MockProvider("gemini"),
                "groq": MockProvider("groq"),
                "openai": MockProvider("openai"),
            }
        )
        assert gateway.provider_order == ["gemini", "groq", "openai"]
        primary = gateway.get_primary_provider()
        assert primary is not None
        assert primary.provider_name == "gemini"

    def test_custom_provider_order_respected(self):
        gateway = AIGateway(
            provider_order=["groq", "openai", "gemini"],
            providers={
                "gemini": MockProvider("gemini"),
                "groq": MockProvider("groq"),
                "openai": MockProvider("openai"),
            },
        )
        assert gateway.provider_order == ["groq", "openai", "gemini"]
        primary = gateway.get_primary_provider()
        assert primary is not None
        assert primary.provider_name == "groq"

    def test_unconfigured_providers_excluded_from_available(self):
        gateway = AIGateway(
            provider_order=["gemini", "groq", "openai"],
            providers={
                "gemini": MockProvider("gemini", configured=False),
                "groq": MockProvider("groq", configured=True),
                "openai": MockProvider("openai", configured=False),
            },
        )
        available = gateway.get_available_providers()
        assert len(available) == 1
        assert available[0].provider_name == "groq"
        assert gateway.get_primary_provider().provider_name == "groq"

    def test_invalid_provider_name_rejected(self):
        with pytest.raises(ValueError, match="Unknown AI provider 'anthropic'"):
            AIGateway(provider_order=["gemini", "anthropic"])

    def test_duplicate_providers_deduplicated(self):
        gateway = AIGateway(
            provider_order=["gemini", "groq", "gemini", "groq", "openai"],
            providers={
                "gemini": MockProvider("gemini"),
                "groq": MockProvider("groq"),
                "openai": MockProvider("openai"),
            },
        )
        assert gateway.provider_order == ["gemini", "groq", "openai"]

    def test_empty_provider_order_rejected(self):
        with pytest.raises(ValueError, match="cannot be empty"):
            AIGateway(provider_order=[])

    def test_no_usable_provider_raises_authentication_error(self):
        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={
                "gemini": MockProvider("gemini", configured=False),
                "groq": MockProvider("groq", configured=False),
            },
        )
        req = GenerationRequest(system_instruction="sys", user_message="hello")
        with pytest.raises(AIAuthenticationError) as exc_info:
            gateway.generate(req)
        assert "No configured AI providers available" in str(exc_info.value)
        assert exc_info.value.status_code == 401
        assert not exc_info.value.is_transient


# =====================================================================
# B. Successful Generation Tests
# =====================================================================

class TestSuccessfulGeneration:
    """Verifies normal execution without failover."""

    def test_primary_succeeds_without_failover(self):
        p_gemini = MockProvider("gemini")
        p_groq = MockProvider("groq")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
        )

        req = GenerationRequest(
            system_instruction="Be helpful",
            user_message="Explain hydration",
            request_id="req-test-101",
        )
        resp = gateway.generate(req)

        assert resp.content == "Mock response from gemini"
        assert resp.provider_name == "gemini"
        assert resp.selected_provider == "gemini"
        assert resp.attempts == 1
        assert resp.failover_occurred is False
        assert resp.request_id == "req-test-101"
        assert resp.prompt_tokens == 10
        assert resp.completion_tokens == 5
        assert resp.total_tokens == 15

        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0

    def test_preserves_auto_generated_request_id(self):
        p_gemini = MockProvider("gemini")
        gateway = AIGateway(
            provider_order=["gemini"],
            providers={"gemini": p_gemini},
        )

        req = GenerationRequest(system_instruction="", user_message="hello", request_id=None)
        resp = gateway.generate(req)
        assert resp.request_id is not None
        assert resp.request_id.startswith("req-")


# =====================================================================
# C. Failover on Transient Errors
# =====================================================================

class TestFailoverBehavior:
    """Verifies controlled failover across providers on transient errors."""

    def test_gemini_timeout_failover_to_groq(self):
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AITimeoutError("Gemini timed out", provider_name="gemini")

        p_groq = MockProvider("groq")
        p_openai = MockProvider("openai")

        gateway = AIGateway(
            provider_order=["gemini", "groq", "openai"],
            providers={"gemini": p_gemini, "groq": p_groq, "openai": p_openai},
        )

        req = GenerationRequest(
            system_instruction="System",
            user_message="Hello",
            request_id="req-failover-1",
        )
        resp = gateway.generate(req)

        assert resp.content == "Mock response from groq"
        assert resp.provider_name == "groq"
        assert resp.selected_provider == "gemini"
        assert resp.attempts == 2
        assert resp.failover_occurred is True

        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 1
        assert p_openai.generate_call_count == 0

    def test_gemini_and_groq_fail_transiently_openai_succeeds(self):
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AIRateLimitError("Gemini 429", provider_name="gemini")

        p_groq = MockProvider("groq")
        p_groq.side_effect = AIConnectionError("Groq DNS failure", provider_name="groq")

        p_openai = MockProvider("openai")

        gateway = AIGateway(
            provider_order=["gemini", "groq", "openai"],
            providers={"gemini": p_gemini, "groq": p_groq, "openai": p_openai},
        )

        req = GenerationRequest(
            system_instruction="System",
            user_message="Hello",
            request_id="req-failover-2",
        )
        resp = gateway.generate(req)

        assert resp.provider_name == "openai"
        assert resp.selected_provider == "gemini"
        assert resp.attempts == 3
        assert resp.failover_occurred is True

        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 1
        assert p_openai.generate_call_count == 1

    def test_all_providers_fail_transiently_raises_gateway_error(self):
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AITimeoutError("Gemini deadline exceeded", provider_name="gemini")

        p_groq = MockProvider("groq")
        p_groq.side_effect = AIRateLimitError("Groq rate limited", provider_name="groq")

        p_openai = MockProvider("openai")
        p_openai.side_effect = AIConnectionError("OpenAI connection reset", provider_name="openai")

        gateway = AIGateway(
            provider_order=["gemini", "groq", "openai"],
            providers={"gemini": p_gemini, "groq": p_groq, "openai": p_openai},
        )

        req = GenerationRequest(system_instruction="System", user_message="Hello")

        with pytest.raises(AIGatewayError) as exc_info:
            gateway.generate(req)

        err = exc_info.value
        assert isinstance(err, AIProviderError)
        assert err.is_transient is True
        assert err.attempts == 3
        assert err.attempted_providers == ["gemini", "groq", "openai"]
        assert "All configured AI providers failed" in str(err)

        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 1
        assert p_openai.generate_call_count == 1

    def test_each_provider_attempted_at_most_once(self):
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AIProviderError("Server error", provider_name="gemini", is_transient=True)

        p_groq = MockProvider("groq")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
        )

        req = GenerationRequest(system_instruction="Sys", user_message="Msg")
        resp = gateway.generate(req)

        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 1
        assert resp.attempts == 2


# =====================================================================
# D. Strict Non-Transient Failure Halting Tests
# =====================================================================

class TestNonTransientFailureHalting:
    """Verifies that non-transient errors HALT execution immediately without failover."""

    def test_safety_block_halts_immediately_never_fails_over(self):
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AISafetyBlockError(
            "Gemini blocked by safety filter",
            provider_name="gemini",
            status_code=400,
        )

        p_groq = MockProvider("groq")
        p_openai = MockProvider("openai")

        gateway = AIGateway(
            provider_order=["gemini", "groq", "openai"],
            providers={"gemini": p_gemini, "groq": p_groq, "openai": p_openai},
        )

        req = GenerationRequest(system_instruction="Sys", user_message="Potentially unsafe content")

        with pytest.raises(AISafetyBlockError) as exc_info:
            gateway.generate(req)

        assert exc_info.value.provider_name == "gemini"
        assert exc_info.value.is_transient is False

        # CRITICAL SAFETY GUARANTEE: Fallback providers were NEVER queried
        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0
        assert p_openai.generate_call_count == 0

    def test_authentication_error_halts_immediately(self):
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AIAuthenticationError("Invalid API key", provider_name="gemini")

        p_groq = MockProvider("groq")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
        )

        req = GenerationRequest(system_instruction="Sys", user_message="Hello")

        with pytest.raises(AIAuthenticationError):
            gateway.generate(req)

        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0

    def test_invalid_request_halts_immediately(self):
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AIInvalidRequestError("Bad request parameter", provider_name="gemini")

        p_groq = MockProvider("groq")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
        )

        req = GenerationRequest(system_instruction="Sys", user_message="Hello")

        with pytest.raises(AIInvalidRequestError):
            gateway.generate(req)

        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0

    def test_quota_exhausted_halts_immediately(self):
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AIQuotaExhaustedError("Insufficient quota balance", provider_name="gemini")

        p_groq = MockProvider("groq")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
        )

        req = GenerationRequest(system_instruction="Sys", user_message="Hello")

        with pytest.raises(AIQuotaExhaustedError):
            gateway.generate(req)

        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0

    def test_malformed_response_halts_immediately(self):
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AIMalformedResponseError("Empty response text", provider_name="gemini")

        p_groq = MockProvider("groq")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
        )

        req = GenerationRequest(system_instruction="Sys", user_message="Hello")

        with pytest.raises(AIMalformedResponseError):
            gateway.generate(req)

        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0

    def test_model_not_found_halts_immediately_without_failover(self):
        """Proves AIModelNotFoundError halts immediately without attempting fallback providers."""
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AIModelNotFoundError("Model 'nonexistent' not found", provider_name="gemini")
        p_groq = MockProvider("groq")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
        )
        req = GenerationRequest(system_instruction="Sys", user_message="Hello")

        with pytest.raises(AIModelNotFoundError) as exc_info:
            gateway.generate(req)

        assert exc_info.value.status_code == 404
        assert exc_info.value.is_transient is False
        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0

    def test_type_error_halts_immediately_without_failover(self):
        """SEC-01: Proves TypeError halts immediately without attempting fallback providers."""
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = TypeError("can only concatenate str (not 'NoneType') to str")
        p_groq = MockProvider("groq")
        p_openai = MockProvider("openai")

        gateway = AIGateway(
            provider_order=["gemini", "groq", "openai"],
            providers={"gemini": p_gemini, "groq": p_groq, "openai": p_openai},
        )
        req = GenerationRequest(system_instruction="Sys", user_message="Hello")

        with pytest.raises(AIProviderError) as exc_info:
            gateway.generate(req)

        assert exc_info.value.is_transient is False
        assert exc_info.value.status_code == 500
        assert "TypeError" in str(exc_info.value) or "Unexpected error" in str(exc_info.value)
        # CRITICAL: No fallback provider receives the request after an unknown exception
        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0
        assert p_openai.generate_call_count == 0

    def test_key_error_halts_immediately_without_failover(self):
        """SEC-01: Proves KeyError halts immediately without attempting fallback providers."""
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = KeyError("missing_required_key")
        p_groq = MockProvider("groq")
        p_openai = MockProvider("openai")

        gateway = AIGateway(
            provider_order=["gemini", "groq", "openai"],
            providers={"gemini": p_gemini, "groq": p_groq, "openai": p_openai},
        )
        req = GenerationRequest(system_instruction="Sys", user_message="Hello")

        with pytest.raises(AIProviderError) as exc_info:
            gateway.generate(req)

        assert exc_info.value.is_transient is False
        assert exc_info.value.status_code == 500
        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0
        assert p_openai.generate_call_count == 0

    def test_attribute_error_halts_immediately_without_failover(self):
        """SEC-01: Proves AttributeError halts immediately without attempting fallback providers."""
        p_gemini = MockProvider("gemini")
        p_gemini.side_effect = AttributeError("'NoneType' object has no attribute 'parts'")
        p_groq = MockProvider("groq")
        p_openai = MockProvider("openai")

        gateway = AIGateway(
            provider_order=["gemini", "groq", "openai"],
            providers={"gemini": p_gemini, "groq": p_groq, "openai": p_openai},
        )
        req = GenerationRequest(system_instruction="Sys", user_message="Hello")

        with pytest.raises(AIProviderError) as exc_info:
            gateway.generate(req)

        assert exc_info.value.is_transient is False
        assert exc_info.value.status_code == 500
        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0
        assert p_openai.generate_call_count == 0

    def test_unexpected_exception_confidentiality_gateway(self, caplog):
        """SEC-02: Verifies arbitrary exception text is never logged or exposed in public gateway errors."""
        import logging
        import traceback

        p_gemini = MockProvider("gemini")
        clinical_note = "Patient diagnosed with stage 4 glioblastoma multiforme"
        fake_secret = "gsk_leakcredential1234567890abcdef"
        raw_msg = f"Crash in driver: {clinical_note} key={fake_secret}"
        p_gemini.side_effect = TypeError(raw_msg)

        p_groq = MockProvider("groq")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
        )
        req = GenerationRequest(
            system_instruction="Sys",
            user_message="Msg",
            request_id="req-conf-999",
        )

        with caplog.at_level(logging.ERROR, logger="anahitha.ai_gateway"):
            with pytest.raises(AIProviderError) as exc_info:
                gateway.generate(req)

        # 1. Public exception message is generic and does NOT contain private data
        public_err = str(exc_info.value)
        assert clinical_note not in public_err
        assert fake_secret not in public_err
        assert "glioblastoma" not in public_err
        assert "An unexpected internal error occurred during generation (TypeError)" in public_err
        assert exc_info.value.is_transient is False
        assert exc_info.value.status_code == 500

        # 2. Formatted traceback does NOT expose raw exception message
        tb = traceback.format_exc()
        assert clinical_note not in tb
        assert fake_secret not in tb

        # 3. Logs do NOT expose raw exception string, but DO preserve safe diagnostic info
        log_text = caplog.text
        assert clinical_note not in log_text
        assert fake_secret not in log_text
        assert "TypeError" in log_text
        assert "req-conf-999" in log_text


# =====================================================================
# E. Timeout Budget & Bounded Execution Tests
# =====================================================================

class TestTimeoutBudgetAndBounds:
    """Verifies that gateway total timeout budget is strictly bounded."""

    def test_remaining_timeout_passed_to_subsequent_providers(self):
        p_gemini = MockProvider("gemini")
        p_groq = MockProvider("groq")

        def gemini_delay(req):
            # Simulate 2.0s elapsed in primary
            import time
            time.sleep(0.1)
            raise AITimeoutError("Gemini timed out", provider_name="gemini")

        p_gemini.side_effect = gemini_delay

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
            total_timeout_seconds=5.0,
        )

        req = GenerationRequest(system_instruction="Sys", user_message="Msg")
        resp = gateway.generate(req)

        assert p_groq.generate_call_count == 1
        groq_req = p_groq.received_requests[0]
        # Bounded remaining timeout should be less than the initial 5.0s
        assert groq_req.timeout_seconds < 5.0
        assert groq_req.timeout_seconds > 4.5

    def test_budget_exhaustion_halts_before_attempting_next_provider(self):
        p_gemini = MockProvider("gemini")
        p_groq = MockProvider("groq")

        # Fake time so that after gemini failure, remaining time is 0.2s (< 0.5s)
        time_values = [0.0, 0.1, 9.8, 9.9, 9.9]
        call_idx = 0

        def fake_time():
            nonlocal call_idx
            val = time_values[min(call_idx, len(time_values) - 1)]
            call_idx += 1
            return val

        p_gemini.side_effect = AITimeoutError("Gemini timed out", provider_name="gemini")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
            total_timeout_seconds=10.0,
        )

        req = GenerationRequest(system_instruction="Sys", user_message="Msg")

        with patch("time.perf_counter", side_effect=fake_time):
            with pytest.raises(AITimeoutError) as exc_info:
                gateway.generate(req)

        assert "Gateway timeout budget of 10.0s exhausted" in str(exc_info.value)
        assert p_gemini.generate_call_count == 1
        # Groq was NOT attempted because budget was expired
        assert p_groq.generate_call_count == 0

    def test_budget_guard_rejects_sub_500ms_remaining_budget(self):
        """REL-01: Proves remaining budget <= 500ms is rejected by gateway budget guard before provider dispatch."""
        p_gemini = MockProvider("gemini")
        p_groq = MockProvider("groq")

        # Fake time: start=0.0, after gemini elapsed is 9.55s of 10.0s -> remaining is 0.45s (< 0.5s)
        time_values = [0.0, 0.1, 9.55, 9.55]
        call_idx = 0

        def fake_time():
            nonlocal call_idx
            val = time_values[min(call_idx, len(time_values) - 1)]
            call_idx += 1
            return val

        p_gemini.side_effect = AITimeoutError("Gemini timed out", provider_name="gemini")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
            total_timeout_seconds=10.0,
        )
        req = GenerationRequest(system_instruction="Sys", user_message="Msg")

        with patch("time.perf_counter", side_effect=fake_time):
            with pytest.raises(AITimeoutError) as exc_info:
                gateway.generate(req)

        assert "exhausted after 1 attempts" in str(exc_info.value)
        assert p_gemini.generate_call_count == 1
        assert p_groq.generate_call_count == 0


# =====================================================================
# F. Observability and Secret Protection Tests
# =====================================================================

class TestObservabilityAndSecurity:
    """Verifies safe logging without credentials or sensitive user data."""

    def test_logging_excludes_prompts_and_credentials(self, caplog):
        caplog.set_level(logging.INFO, logger="anahitha.ai_gateway")

        p_gemini = MockProvider("gemini")
        secret_key = "gsk_supersecretkey123456789012345"
        p_gemini.side_effect = AIRateLimitError(
            f"Rate limit exceeded with key {secret_key}",
            provider_name="gemini",
        )

        p_groq = MockProvider("groq")

        gateway = AIGateway(
            provider_order=["gemini", "groq"],
            providers={"gemini": p_gemini, "groq": p_groq},
        )

        sensitive_prompt = "User reports severe migraine symptoms and asks about medication"
        req = GenerationRequest(
            system_instruction="Private clinical system prompt",
            user_message=sensitive_prompt,
            request_id="req-obs-404",
        )

        resp = gateway.generate(req)
        assert resp.provider_name == "groq"

        # Inspect all captured logs
        log_text = caplog.text
        assert sensitive_prompt not in log_text
        assert "Private clinical system prompt" not in log_text
        assert secret_key not in log_text
        assert "req-obs-404" in log_text

    def test_token_usage_none_handled_cleanly(self):
        p_gemini = MockProvider("gemini")
        p_gemini.return_response = GenerationResponse(
            content="Answer without tokens",
            provider_name="gemini",
            model_name="gemini-3.8-flash",
            latency_ms=45.0,
            prompt_tokens=None,
            completion_tokens=None,
            total_tokens=None,
        )

        gateway = AIGateway(
            provider_order=["gemini"],
            providers={"gemini": p_gemini},
        )

        req = GenerationRequest(system_instruction="", user_message="hi")
        resp = gateway.generate(req)

        assert resp.total_tokens is None
        assert resp.prompt_tokens is None
        assert resp.completion_tokens is None
        assert resp.attempts == 1


# =====================================================================
# G. Concurrency and Thread-Safety Tests
# =====================================================================

class TestConcurrentGatewayExecution:
    """Verifies that AIGateway executes concurrently without state corruption."""

    def test_concurrent_gateway_requests(self):
        import concurrent.futures

        p_gemini = MockProvider("gemini")
        gateway = AIGateway(
            provider_order=["gemini"],
            providers={"gemini": p_gemini},
        )

        def make_request(idx: int):
            req = GenerationRequest(
                system_instruction="Persona",
                user_message=f"Query {idx}",
                request_id=f"req-concurrent-{idx}",
            )
            return gateway.generate(req)

        num_threads = 10
        with concurrent.futures.ThreadPoolExecutor(max_workers=num_threads) as executor:
            futures = [executor.submit(make_request, i) for i in range(num_threads)]
            results = [f.result() for f in futures]

        assert len(results) == num_threads
        assert p_gemini.generate_call_count == num_threads

        received_req_ids = {r.request_id for r in results}
        expected_req_ids = {f"req-concurrent-{i}" for i in range(num_threads)}
        assert received_req_ids == expected_req_ids

        for res in results:
            assert res.provider_name == "gemini"
            assert res.selected_provider == "gemini"
            assert res.attempts == 1
            assert res.failover_occurred is False
            assert res.latency_ms > 0
