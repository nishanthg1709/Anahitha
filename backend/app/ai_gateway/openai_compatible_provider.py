"""OpenAI-Compatible AI Provider Adapter.

Implements the BaseAIProvider contract for OpenAI-compatible REST APIs
(Groq, OpenAI, and compatible endpoints) using httpx.
Handles message structure conversion, HTTP client lifecycle, token usage extraction,
and normalized error mapping with secret redaction.
"""

import time
import logging
from typing import Optional, List, Dict, Any
import httpx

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
    sanitize_secret_text,
)
from app.config import (
    get_groq_api_key,
    get_groq_model,
    get_openai_api_key,
    get_openai_model,
)

logger = logging.getLogger("anahitha.ai_gateway.openai_compatible")

# Reserved keys that request.extra_params MUST NOT override
RESERVED_PAYLOAD_KEYS = {
    "model",
    "messages",
    "stream",
    "authorization",
    "headers",
    "auth",
    "api_key",
    "apikey",
}


class OpenAICompatibleProvider(BaseAIProvider):
    """Reusable adapter for OpenAI-compatible chat completion endpoints."""

    def __init__(
        self,
        provider_name: str,
        base_url: str,
        api_key: Optional[str] = None,
        default_model: Optional[str] = None,
    ):
        super().__init__(provider_name=provider_name, default_model=default_model or "")
        self.base_url = base_url.strip()
        self._explicit_api_key = api_key
        self._explicit_model = default_model

    def get_effective_api_key(self) -> str:
        """Returns configured API key."""
        return (self._explicit_api_key or "").strip()

    def get_effective_model(self) -> str:
        """Returns configured model."""
        return (self._explicit_model or self.default_model).strip()

    def is_configured(self) -> bool:
        """Returns True if a non-empty API key is present."""
        return bool(self.get_effective_api_key())

    def _build_messages(self, request: GenerationRequest) -> List[Dict[str, str]]:
        """Constructs an OpenAI-compatible message list: system prompt, history, and user message."""
        messages: List[Dict[str, str]] = []

        if request.system_instruction and request.system_instruction.strip():
            messages.append({"role": "system", "content": request.system_instruction.strip()})

        if request.history:
            for turn in request.history:
                raw_role = turn.get("role", "user")
                role = "assistant" if raw_role in ("assistant", "model", "anahitha") else "user"
                content = str(turn.get("content", "")).strip()
                if content:
                    messages.append({"role": role, "content": content})

        messages.append({"role": "user", "content": request.user_message.strip()})
        return messages

    def generate(self, request: GenerationRequest) -> GenerationResponse:
        """Sends chat completion request to the OpenAI-compatible REST endpoint."""
        api_key = self.get_effective_api_key()
        if not api_key:
            raise AIAuthenticationError(
                message=f"{self.provider_name.capitalize()} API key is missing or not configured.",
                provider_name=self.provider_name,
                status_code=401,
            )

        model = self.get_effective_model()
        messages = self._build_messages(request)

        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }

        payload: Dict[str, Any] = {
            "model": model,
            "messages": messages,
            "temperature": request.temperature,
            "max_tokens": request.max_output_tokens,
        }
        if request.extra_params:
            for k, v in request.extra_params.items():
                if k.lower() not in RESERVED_PAYLOAD_KEYS:
                    payload[k] = v

        timeout = request.timeout_seconds if request.timeout_seconds > 0 else 10.0
        start_time = time.perf_counter()
        exc_to_raise: Optional[AIProviderError] = None
        response: Optional[httpx.Response] = None
        latency_ms = 0.0

        try:
            with httpx.Client(timeout=timeout) as client:
                response = client.post(self.base_url, headers=headers, json=payload)
                latency_ms = (time.perf_counter() - start_time) * 1000.0

        except httpx.TimeoutException as exc:
            clean_err = sanitize_secret_text(str(exc), secret=api_key)
            exc_to_raise = AITimeoutError(
                message=f"Request timed out after {timeout}s: {clean_err}",
                provider_name=self.provider_name,
                status_code=504,
            )
        except (httpx.ConnectError, httpx.NetworkError) as exc:
            clean_err = sanitize_secret_text(str(exc), secret=api_key)
            exc_to_raise = AIConnectionError(
                message=f"Network connection failed: {clean_err}",
                provider_name=self.provider_name,
                status_code=502,
            )
        except httpx.HTTPError as exc:
            clean_err = sanitize_secret_text(str(exc), secret=api_key)
            exc_to_raise = AIProviderError(
                message=f"HTTP communication error: {clean_err}",
                provider_name=self.provider_name,
                status_code=500,
                is_transient=True,
            )
        except Exception as exc:
            # Confidentiality: never expose arbitrary str(exc) for unclassified exceptions
            exc_type_name = type(exc).__name__
            exc_to_raise = AIProviderError(
                message=f"An unexpected client communication error occurred ({exc_type_name}).",
                provider_name=self.provider_name,
                status_code=500,
                is_transient=False,
            )

        if exc_to_raise is not None:
            # SEC-02: Raising OUTSIDE the except block ensures __context__ and __cause__ are completely decoupled
            raise exc_to_raise

        # Process HTTP response
        if response is not None and response.status_code != 200:
            raise self._classify_http_error(response, api_key=api_key)

        return self._parse_success_response(response, model=model, latency_ms=latency_ms, request_id=request.request_id)

    def _classify_http_error(self, response: httpx.Response, api_key: str) -> AIProviderError:
        """Translates non-200 HTTP responses to appropriate AIProviderError subclasses.

        Never retains raw response bodies or authorization headers on the exception attributes.
        """
        status_code = response.status_code
        err_msg = ""
        error_code = ""

        try:
            data = response.json()
            if isinstance(data, dict):
                error_obj = data.get("error", {})
                if isinstance(error_obj, dict):
                    err_msg = error_obj.get("message", "")
                    error_code = error_obj.get("code", "")
                elif isinstance(error_obj, str):
                    err_msg = error_obj
        except Exception:
            err_msg = response.text or f"HTTP {status_code}"

        if not err_msg:
            err_msg = response.text or f"HTTP {status_code}"

        clean_msg = sanitize_secret_text(err_msg, secret=api_key)
        upper_msg = clean_msg.upper()
        upper_code = str(error_code).upper()

        if status_code in (401, 403) or any(t in upper_msg for t in ["INVALID API KEY", "UNAUTHORIZED", "AUTHENTICATION"]):
            return AIAuthenticationError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=status_code,
            )

        if status_code == 404 or "MODEL_NOT_FOUND" in upper_code or "MODEL DOES NOT EXIST" in upper_msg:
            return AIModelNotFoundError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=status_code,
            )

        if status_code == 400 or "INVALID_REQUEST" in upper_code:
            return AIInvalidRequestError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=status_code,
            )

        if status_code == 408 or any(t in upper_msg for t in ["REQUEST TIMEOUT", "CLIENT TIMEOUT"]) or upper_code == "408":
            return AITimeoutError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=408,
            )

        if status_code == 429:
            # Check for quota exhaustion vs rate limit
            if any(t in upper_msg for t in ["QUOTA", "CREDIT", "BILLING", "BALANCE"]) or "INSUFFICIENT_QUOTA" in upper_code:
                return AIQuotaExhaustedError(
                    message=clean_msg,
                    provider_name=self.provider_name,
                    status_code=status_code,
                )
            return AIRateLimitError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=status_code,
            )

        if status_code in (500, 502, 503, 504):
            return AIProviderError(
                message=clean_msg,
                provider_name=self.provider_name,
                status_code=status_code,
                is_transient=True,
            )

        return AIProviderError(
            message=f"HTTP communication error (status: {status_code}).",
            provider_name=self.provider_name,
            status_code=status_code,
            is_transient=False,
        )

    def _parse_success_response(
        self,
        response: httpx.Response,
        model: str,
        latency_ms: float,
        request_id: Optional[str],
    ) -> GenerationResponse:
        """Parses a successful 200 JSON response into GenerationResponse."""
        try:
            data = response.json()
        except Exception:
            raise AIMalformedResponseError(
                message="Failed to decode response JSON from provider.",
                provider_name=self.provider_name,
                status_code=502,
            )

        if not isinstance(data, dict):
            raise AIMalformedResponseError(
                message="Expected JSON object response from provider.",
                provider_name=self.provider_name,
                status_code=502,
            ) from None

        choices = data.get("choices")
        if not choices or not isinstance(choices, list) or len(choices) == 0:
            raise AIMalformedResponseError(
                message="Provider response contained empty or missing choices array.",
                provider_name=self.provider_name,
                status_code=502,
            ) from None

        first_choice = choices[0]
        if not isinstance(first_choice, dict):
            raise AIMalformedResponseError(
                message="Malformed choice object in provider response.",
                provider_name=self.provider_name,
                status_code=502,
            ) from None

        message_obj = first_choice.get("message", {})
        content = message_obj.get("content")
        if content is None or not str(content).strip():
            raise AIMalformedResponseError(
                message="Provider choice message content is null or whitespace-only.",
                provider_name=self.provider_name,
                status_code=502,
            ) from None

        usage = data.get("usage", {})
        prompt_tokens = usage.get("prompt_tokens") if isinstance(usage, dict) else None
        completion_tokens = usage.get("completion_tokens") if isinstance(usage, dict) else None
        total_tokens = usage.get("total_tokens") if isinstance(usage, dict) else None

        return GenerationResponse(
            content=str(content),
            provider_name=self.provider_name,
            model_name=data.get("model", model),
            latency_ms=latency_ms,
            request_id=request_id,
            prompt_tokens=prompt_tokens,
            completion_tokens=completion_tokens,
            total_tokens=total_tokens,
            raw_response=data,
        )


class GroqProvider(OpenAICompatibleProvider):
    """Groq AI provider adapter targeting https://api.groq.com/openai/v1/chat/completions."""

    DEFAULT_BASE_URL = "https://api.groq.com/openai/v1/chat/completions"

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None, base_url: Optional[str] = None):
        super().__init__(
            provider_name="groq",
            base_url=base_url or self.DEFAULT_BASE_URL,
            api_key=api_key,
            default_model=model,
        )

    def get_effective_api_key(self) -> str:
        if self._explicit_api_key is not None:
            return self._explicit_api_key.strip()
        return get_groq_api_key().strip()

    def get_effective_model(self) -> str:
        if self._explicit_model is not None and self._explicit_model.strip():
            return self._explicit_model.strip()
        return get_groq_model().strip()


class OpenAIProvider(OpenAICompatibleProvider):
    """OpenAI provider adapter targeting https://api.openai.com/v1/chat/completions."""

    DEFAULT_BASE_URL = "https://api.openai.com/v1/chat/completions"

    def __init__(self, api_key: Optional[str] = None, model: Optional[str] = None, base_url: Optional[str] = None):
        super().__init__(
            provider_name="openai",
            base_url=base_url or self.DEFAULT_BASE_URL,
            api_key=api_key,
            default_model=model,
        )

    def get_effective_api_key(self) -> str:
        if self._explicit_api_key is not None:
            return self._explicit_api_key.strip()
        return get_openai_api_key().strip()

    def get_effective_model(self) -> str:
        if self._explicit_model is not None and self._explicit_model.strip():
            return self._explicit_model.strip()
        return get_openai_model().strip()
