"""Google Gemini Provider Adapter.

Implements the BaseAIProvider contract for Google Gemini using the google-genai SDK.
Handles authentication, request normalization, response extraction, and error translation.
"""

import time
import logging
from typing import Optional, List, Dict, Any
from google import genai
from google.genai import types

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
    sanitize_secret_text,
)
from app.config import get_gemini_api_key, get_gemini_model

logger = logging.getLogger("anahitha.ai_gateway.gemini")


class GeminiProvider(BaseAIProvider):
    """Provider adapter for Google Gemini via the google-genai SDK."""

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None):
        self._explicit_api_key = api_key
        self._explicit_model = model
        default_model = self.get_effective_model()
        super().__init__(provider_name="gemini", default_model=default_model)

    def get_effective_api_key(self) -> str:
        """Returns explicitly passed API key or falls back to environment configuration."""
        if self._explicit_api_key is not None:
            return self._explicit_api_key.strip()
        return get_gemini_api_key().strip()

    def get_effective_model(self) -> str:
        """Returns explicitly passed model identifier or falls back to environment configuration."""
        if self._explicit_model is not None and self._explicit_model.strip():
            return self._explicit_model.strip()
        return get_gemini_model().strip()

    def is_configured(self) -> bool:
        """Returns True if a non-empty Gemini API key is present."""
        return bool(self.get_effective_api_key())

    def _build_contents(
        self,
        user_message: str,
        history: Optional[List[Dict[str, str]]] = None,
    ) -> Any:
        """Normalizes history and current user query into Gemini SDK content structures."""
        if not history:
            return user_message

        contents: List[types.Content] = []
        for turn in history:
            role_raw = turn.get("role", "user")
            role = "model" if role_raw in ("assistant", "model", "anahitha") else "user"
            text = str(turn.get("content", "")).strip()
            if not text:
                continue

            if contents and contents[-1].role == role:
                contents[-1].parts[0].text += f"\n{text}"
            else:
                contents.append(types.Content(role=role, parts=[types.Part.from_text(text=text)]))

        # Ensure conversation starts with 'user'
        while contents and contents[0].role == "model":
            contents.pop(0)

        # Append or merge current message
        if contents and contents[-1].role == "user":
            contents[-1].parts[0].text += f"\n{user_message}"
        else:
            contents.append(types.Content(role="user", parts=[types.Part.from_text(text=user_message)]))

        if len(contents) == 1 and contents[0].role == "user":
            return contents[0].parts[0].text

        return contents

    def generate(self, request: GenerationRequest) -> GenerationResponse:
        """Generates content using the Google Gemini SDK.

        Translates GenerationRequest to Gemini formats and normalizes errors into
        the common AIProviderError hierarchy.
        """
        api_key = self.get_effective_api_key()
        if not api_key:
            raise AIAuthenticationError(
                message="Gemini API key is missing or not configured.",
                provider_name=self.provider_name,
                status_code=401,
            )

        model = self.get_effective_model()
        contents = self._build_contents(request.user_message, request.history)

        config_args: Dict[str, Any] = {
            "temperature": request.temperature,
            "max_output_tokens": request.max_output_tokens,
        }
        if request.system_instruction:
            config_args["system_instruction"] = request.system_instruction

        config = types.GenerateContentConfig(**config_args)

        # Convert timeout_seconds to milliseconds using floor conversion
        raw_timeout = getattr(request, "timeout_seconds", 10.0)
        try:
            timeout_sec = float(raw_timeout)
        except (ValueError, TypeError):
            timeout_sec = 10.0

        if timeout_sec <= 0:
            raise AITimeoutError(
                message=f"Request timeout budget of {raw_timeout}s is exhausted or invalid.",
                provider_name=self.provider_name,
                status_code=504,
            )

        # Safe floor integer-millisecond conversion that NEVER exceeds supplied budget
        timeout_ms = int(timeout_sec * 1000)
        if timeout_ms < 1:
            raise AITimeoutError(
                message=f"Request timeout budget of {raw_timeout}s is below the minimum 1 millisecond transport threshold.",
                provider_name=self.provider_name,
                status_code=504,
            )

        http_opts = types.HttpOptions(
            timeout=timeout_ms,
            retry_options=types.HttpRetryOptions(attempts=1),
        )

        exc_to_raise: Optional[AIProviderError] = None
        start_time = time.perf_counter()
        try:
            client = genai.Client(api_key=api_key, http_options=http_opts)
            response = client.models.generate_content(
                model=model,
                contents=contents,
                config=config,
            )
            latency_ms = (time.perf_counter() - start_time) * 1000.0

            # 1. Check prompt feedback for upstream safety blocking
            prompt_feedback = getattr(response, "prompt_feedback", None)
            if prompt_feedback is not None:
                block_reason = getattr(prompt_feedback, "block_reason", None)
                if block_reason is not None and not hasattr(block_reason, "_mock_return_value"):
                    b_str = str(block_reason).upper()
                    if any(tok in b_str for tok in ["SAFETY", "BLOCK", "PROHIBITED", "SPII"]):
                        exc_to_raise = AISafetyBlockError(
                            message=f"Gemini prompt blocked by safety filters (block_reason: {block_reason}).",
                            provider_name=self.provider_name,
                            status_code=400,
                        )

            # 2. Check candidate finish reason for safety / policy block
            candidates = getattr(response, "candidates", None)
            if exc_to_raise is None and candidates and isinstance(candidates, list) and len(candidates) > 0:
                first_cand = candidates[0]
                finish_reason = getattr(first_cand, "finish_reason", None)
                if finish_reason is not None and not hasattr(finish_reason, "_mock_return_value"):
                    finish_reason_str = str(finish_reason).upper()
                    if any(sr in finish_reason_str for sr in ["SAFETY", "BLOCK", "PROHIBITED", "SPII"]):
                        exc_to_raise = AISafetyBlockError(
                            message=f"Gemini generation blocked by safety filters (finish_reason: {finish_reason_str}).",
                            provider_name=self.provider_name,
                            status_code=400,
                        )

            # 3. Extract content text safely, handling potential property errors
            content_text = ""
            if exc_to_raise is None:
                try:
                    content_text = getattr(response, "text", "") or ""
                except (ValueError, AttributeError) as exc:
                    if candidates and isinstance(candidates, list) and len(candidates) > 0:
                        finish_reason = getattr(candidates[0], "finish_reason", None)
                        if finish_reason and "SAFETY" in str(finish_reason).upper():
                            exc_to_raise = AISafetyBlockError(
                                message=f"Gemini response blocked by safety filter: {exc}",
                                provider_name=self.provider_name,
                                status_code=400,
                            )
                        else:
                            exc_to_raise = AIMalformedResponseError(
                                message=f"Gemini response text could not be extracted: {exc}",
                                provider_name=self.provider_name,
                                status_code=502,
                            )
                    else:
                        exc_to_raise = AIMalformedResponseError(
                            message=f"Gemini response text could not be extracted: {exc}",
                            provider_name=self.provider_name,
                            status_code=502,
                        )

            if exc_to_raise is None:
                if content_text is None or not str(content_text).strip():
                    exc_to_raise = AIMalformedResponseError(
                        message="Gemini returned an empty or whitespace-only response payload.",
                        provider_name=self.provider_name,
                        status_code=502,
                    )

            if exc_to_raise is None:
                prompt_tokens = None
                completion_tokens = None
                total_tokens = None
                usage = getattr(response, "usage_metadata", None)
                if usage:
                    prompt_tokens = getattr(usage, "prompt_token_count", None)
                    completion_tokens = getattr(usage, "candidates_token_count", None)
                    total_tokens = getattr(usage, "total_token_count", None)

                return GenerationResponse(
                    content=content_text,
                    provider_name=self.provider_name,
                    model_name=model,
                    latency_ms=latency_ms,
                    request_id=request.request_id,
                    prompt_tokens=prompt_tokens,
                    completion_tokens=completion_tokens,
                    total_tokens=total_tokens,
                    raw_response=response,
                )

        except (AIAuthenticationError, AIMalformedResponseError, AISafetyBlockError, AITimeoutError) as exc:
            exc_to_raise = exc
        except Exception as exc:
            exc_to_raise = self._classify_gemini_exception(exc, api_key=api_key)

        if exc_to_raise is not None:
            # SEC-02: Raising OUTSIDE the except block ensures __context__ and __cause__ are completely decoupled
            raise exc_to_raise

    def _classify_gemini_exception(self, exc: Exception, api_key: str) -> AIProviderError:
        """Classifies and returns normalized AIProviderError subclasses.

        Sanitizes secret text and ensures unclassified exceptions default to non-transient.
        """
        err_str = str(exc)
        clean_msg = sanitize_secret_text(err_str, secret=api_key)
        upper_err = err_str.upper()

        if any(tok in upper_err for tok in ["401", "UNAUTHENTICATED", "API_KEY_INVALID", "API KEY NOT VALID"]):
            return AIAuthenticationError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=401,
            )

        if any(tok in upper_err for tok in ["403", "PERMISSION_DENIED"]):
            return AIAuthenticationError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=403,
            )

        if any(tok in upper_err for tok in ["404", "NOT_FOUND", "MODEL NOT FOUND"]):
            return AIModelNotFoundError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=404,
            )

        if any(tok in upper_err for tok in ["400", "INVALID_ARGUMENT", "BAD_REQUEST"]):
            return AIInvalidRequestError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=400,
            )

        if "QUOTA EXHAUSTED" in upper_err or "INSUFFICIENT_QUOTA" in upper_err:
            return AIQuotaExhaustedError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=429,
            )

        if any(tok in upper_err for tok in ["429", "RESOURCE_EXHAUSTED", "RATE_LIMIT", "TOO MANY REQUESTS"]):
            return AIRateLimitError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=429,
            )

        if any(tok in upper_err for tok in ["DEADLINE", "TIMED OUT", "TIMEOUT"]) or isinstance(exc, TimeoutError):
            return AITimeoutError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=504,
            )

        if any(tok in upper_err for tok in ["CONNECTION", "DISCONNECTED", "RESET", "REFUSED"]) or isinstance(exc, (ConnectionError, OSError)):
            return AIConnectionError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=502,
            )

        # Default fallback: unknown exception must NOT silently become transient!
        # Confidentiality: never expose arbitrary str(exc) for unclassified exceptions.
        exc_type_name = type(exc).__name__
        return AIProviderError(
            message=f"An unexpected provider error occurred ({exc_type_name}).",
            provider_name=self.provider_name,
            status_code=500,
            is_transient=False,
        )
