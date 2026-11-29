"""AI Gateway Orchestration Engine.

Manages multi-provider AI model selection, execution, and automatic failover
across Google Gemini, Groq, and OpenAI with budget-aware timeouts and strict
non-transient failure halting.
"""

from dataclasses import replace
import logging
import time
from typing import Optional, List, Dict, Set, Any
import uuid

from app.ai_gateway.base import (
    BaseAIProvider,
    GenerationRequest,
    GenerationResponse,
    AIProviderError,
    AIAuthenticationError,
    AITimeoutError,
    AIGatewayError,
    sanitize_secret_text,
)
from app.config import get_ai_provider_order, get_ai_gateway_timeout

logger = logging.getLogger("anahitha.ai_gateway")


def create_default_providers() -> Dict[str, BaseAIProvider]:
    """Instantiates the default provider adapters using application configuration."""
    from app.ai_gateway.gemini_provider import GeminiProvider
    from app.ai_gateway.openai_compatible_provider import GroqProvider, OpenAIProvider

    return {
        "gemini": GeminiProvider(),
        "groq": GroqProvider(),
        "openai": OpenAIProvider(),
    }


class AIGateway:
    """Multi-provider AI Gateway with automatic failover and budget-aware execution."""

    VALID_PROVIDERS: Set[str] = {"gemini", "groq", "openai"}

    def __init__(
        self,
        provider_order: Optional[List[str]] = None,
        providers: Optional[Dict[str, BaseAIProvider]] = None,
        total_timeout_seconds: Optional[float] = None,
    ):
        """Initializes the AI Gateway.

        Args:
            provider_order: Ordered list of provider identifiers (e.g. ['gemini', 'groq', 'openai']).
            providers: Dictionary mapping provider identifiers to BaseAIProvider instances.
            total_timeout_seconds: Total time budget in seconds across all attempts.
        """
        raw_order = provider_order if provider_order is not None else get_ai_provider_order()
        self.provider_order = self._validate_and_deduplicate_order(raw_order)
        self.providers = providers if providers is not None else create_default_providers()

        if total_timeout_seconds is not None:
            self.total_timeout_seconds = max(1.0, float(total_timeout_seconds))
        else:
            self.total_timeout_seconds = get_ai_gateway_timeout()

    def _validate_and_deduplicate_order(self, order: List[str]) -> List[str]:
        """Validates provider names and removes duplicates while preserving priority order."""
        if not order:
            raise ValueError("Provider order list cannot be empty.")

        validated: List[str] = []
        seen: Set[str] = set()

        for raw_name in order:
            name = str(raw_name).strip().lower()
            if not name:
                continue
            if name not in self.VALID_PROVIDERS:
                raise ValueError(
                    f"Unknown AI provider '{name}'. Valid providers are: {sorted(self.VALID_PROVIDERS)}"
                )
            if name not in seen:
                seen.add(name)
                validated.append(name)

        if not validated:
            raise ValueError("Provider order list contains no valid provider names.")

        return validated

    def get_available_providers(self) -> List[BaseAIProvider]:
        """Returns the ordered list of configured, usable provider instances."""
        available: List[BaseAIProvider] = []
        for name in self.provider_order:
            provider = self.providers.get(name)
            if provider and provider.is_configured():
                available.append(provider)
        return available

    def get_primary_provider(self) -> Optional[BaseAIProvider]:
        """Returns the primary (first available) provider, or None if none configured."""
        available = self.get_available_providers()
        return available[0] if available else None

    def generate(self, request: GenerationRequest) -> GenerationResponse:
        """Executes a generation request with automatic failover across available providers.

        Enforces a bounded total timeout budget, tracks provider attempts, halts immediately
        on non-transient errors (such as safety blocks or auth errors), and sanitizes all logs.
        """
        request_id = request.request_id or f"req-{uuid.uuid4().hex[:8]}"
        req_timeout = (
            float(request.timeout_seconds)
            if (request.timeout_seconds and request.timeout_seconds > 0)
            else self.total_timeout_seconds
        )
        total_budget = min(req_timeout, self.total_timeout_seconds)

        available_providers = self.get_available_providers()
        if not available_providers:
            logger.error(
                "[%s] No configured AI providers available in gateway",
                request_id,
                extra={
                    "request_id": request_id,
                    "configured_order": self.provider_order,
                },
            )
            raise AIAuthenticationError(
                message=f"No configured AI providers available in gateway (configured order: {self.provider_order}).",
                provider_name="gateway",
                status_code=401,
            )

        primary_name = available_providers[0].provider_name
        attempts = 0
        attempted_providers: List[str] = []
        last_error: Optional[AIProviderError] = None
        start_time = time.perf_counter()

        for provider in available_providers:
            elapsed = time.perf_counter() - start_time
            remaining_timeout = total_budget - elapsed

            # Check if sufficient budget remains to attempt this provider
            if remaining_timeout <= 0.5:
                logger.warning(
                    "[%s] Gateway timeout budget of %.1fs exhausted before attempting provider '%s'",
                    request_id,
                    total_budget,
                    provider.provider_name,
                    extra={
                        "request_id": request_id,
                        "attempted_providers": attempted_providers,
                        "elapsed_ms": round(elapsed * 1000, 2),
                        "next_provider": provider.provider_name,
                        "total_budget_sec": total_budget,
                    },
                )
                clean_err = sanitize_secret_text(
                    f"Gateway timeout budget of {total_budget:.1f}s exhausted after {len(attempted_providers)} attempts."
                )
                raise AITimeoutError(
                    message=clean_err,
                    provider_name=provider.provider_name,
                    status_code=504,
                )

            attempts += 1
            attempted_providers.append(provider.provider_name)
            provider_request = replace(
                request,
                timeout_seconds=remaining_timeout,
                request_id=request_id,
            )

            logger.info(
                "[%s] Gateway attempting AI generation with '%s' (attempt %d, remaining: %.2fs)",
                request_id,
                provider.provider_name,
                attempts,
                remaining_timeout,
                extra={
                    "request_id": request_id,
                    "provider": provider.provider_name,
                    "attempt": attempts,
                    "remaining_timeout_sec": round(remaining_timeout, 2),
                },
            )

            unhandled_err: Optional[AIProviderError] = None
            try:
                response = provider.generate(provider_request)
                total_latency_ms = (time.perf_counter() - start_time) * 1000.0

                # Enrich response with gateway execution metadata
                response.latency_ms = total_latency_ms
                response.request_id = request_id
                response.attempts = attempts
                response.selected_provider = primary_name
                response.failover_occurred = (
                    attempts > 1 or provider.provider_name != primary_name
                )

                log_extra: Dict[str, Any] = {
                    "request_id": request_id,
                    "provider": response.provider_name,
                    "model": response.model_name,
                    "attempts": attempts,
                    "failover_occurred": response.failover_occurred,
                    "latency_ms": round(total_latency_ms, 2),
                }
                if response.total_tokens is not None:
                    log_extra["tokens"] = response.total_tokens

                logger.info(
                    "[%s] Gateway AI generation succeeded via '%s' in %.2fms (attempts: %d, failover: %s)",
                    request_id,
                    response.provider_name,
                    total_latency_ms,
                    attempts,
                    response.failover_occurred,
                    extra=log_extra,
                )
                return response

            except AIProviderError as exc:
                last_error = exc
                if not exc.is_transient:
                    # Non-transient errors (safety blocks, auth errors, malformed responses, etc.)
                    # MUST NEVER trigger failover. Halt immediately!
                    logger.error(
                        "[%s] Non-transient AI error from '%s' (%s, status: %s); halting failover",
                        request_id,
                        provider.provider_name,
                        type(exc).__name__,
                        exc.status_code,
                        extra={
                            "request_id": request_id,
                            "provider": provider.provider_name,
                            "error_type": type(exc).__name__,
                            "status_code": exc.status_code,
                        },
                    )
                    raise

                # Transient failure: log operational warning and attempt next provider
                logger.warning(
                    "[%s] Transient AI failure from '%s' (%s, status: %s); triggering failover",
                    request_id,
                    provider.provider_name,
                    type(exc).__name__,
                    exc.status_code,
                    extra={
                        "request_id": request_id,
                        "failed_provider": provider.provider_name,
                        "error_type": type(exc).__name__,
                        "status_code": exc.status_code,
                        "attempt": attempts,
                    },
                )

            except Exception as exc:
                # SEC-01 & SEC-02: Unknown / unclassified exceptions MUST NOT trigger failover.
                # Halt execution immediately without retrying or failing over.
                # Confidentiality: Never log arbitrary str(exc) or expose it in public gateway errors.
                exc_type_name = type(exc).__name__
                logger.error(
                    "[%s] Unexpected non-provider exception '%s' from '%s'; halting execution immediately",
                    request_id,
                    exc_type_name,
                    provider.provider_name,
                    extra={
                        "request_id": request_id,
                        "failed_provider": provider.provider_name,
                        "error_type": exc_type_name,
                        "attempt": attempts,
                    },
                )
                unhandled_err = AIProviderError(
                    message=f"An unexpected internal error occurred during generation ({exc_type_name}).",
                    provider_name=provider.provider_name,
                    status_code=500,
                    is_transient=False,
                )

            if unhandled_err is not None:
                raise unhandled_err

        # All configured providers were attempted and failed transiently
        clean_last_msg = last_error.clean_message if last_error else "All providers failed."
        logger.error(
            "[%s] All configured AI providers failed (attempted: %s)",
            request_id,
            ", ".join(attempted_providers),
            extra={
                "request_id": request_id,
                "attempts": attempts,
                "attempted_providers": attempted_providers,
                "last_error_type": type(last_error).__name__ if last_error else None,
            },
        )
        raise AIGatewayError(
            message=f"All configured AI providers failed ({', '.join(attempted_providers)}). Last error: {clean_last_msg}",
            last_error=last_error,
            attempts=attempts,
            attempted_providers=attempted_providers,
        ) from None
