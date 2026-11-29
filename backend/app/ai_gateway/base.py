"""AI Gateway Base Contract and Data Structures.

Defines the normalized request/response structures, common exception hierarchy,
and abstract base class for all AI providers in ANAHITHA.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
import re
from typing import Optional, List, Dict, Any


def sanitize_secret_text(text: str, secret: Optional[str] = None) -> str:
    """Removes sensitive keys, tokens, and authorization credentials from error text.

    Replaces specific secret values and matches common bearer/API key patterns.
    """
    if not text:
        return ""

    sanitized = text
    if secret and len(secret) >= 4:
        sanitized = sanitized.replace(secret, "[REDACTED]")

    # Redact common key patterns (e.g. gsk_..., AIzaSy..., sk-...)
    patterns = [
        r"gsk_[A-Za-z0-9_-]{20,}",
        r"AIzaSy[A-Za-z0-9_-]{30,}",
        r"sk-[A-Za-z0-9_-]{20,}",
        r"Bearer\s+[A-Za-z0-9._-]+",
    ]
    for pattern in patterns:
        sanitized = re.sub(pattern, "[REDACTED]", sanitized, flags=re.IGNORECASE)

    return sanitized


sanitize_error_text = sanitize_secret_text


# =====================================================================
# Normalized Data Structures
# =====================================================================

@dataclass
class GenerationRequest:
    """Normalized input payload for AI generation across all providers."""
    system_instruction: str = field(repr=False)
    user_message: str = field(repr=False)
    history: Optional[List[Dict[str, str]]] = field(default=None, repr=False)
    temperature: float = 0.7
    max_output_tokens: int = 500
    timeout_seconds: float = 10.0
    request_id: Optional[str] = None
    extra_params: Dict[str, Any] = field(default_factory=dict, repr=False)


@dataclass
class GenerationResponse:
    """Normalized response payload produced by any provider adapter."""
    content: str = field(repr=False)
    provider_name: str
    model_name: str
    latency_ms: float
    request_id: Optional[str] = None
    prompt_tokens: Optional[int] = None
    completion_tokens: Optional[int] = None
    total_tokens: Optional[int] = None
    raw_response: Optional[Any] = field(default=None, repr=False)
    attempts: int = 1
    failover_occurred: bool = False
    selected_provider: Optional[str] = None


# =====================================================================
# Common Exception Hierarchy
# =====================================================================

class AIProviderError(Exception):
    """Base exception for all AI provider failures in ANAHITHA."""

    def __init__(
        self,
        message: str,
        provider_name: str,
        status_code: Optional[int] = None,
        is_transient: bool = False,
        original_exception: Optional[Exception] = None,
    ):
        clean_msg = sanitize_error_text(message)
        super().__init__(f"[{provider_name.upper()}] {clean_msg}")
        self.provider_name = provider_name
        self.status_code = status_code
        self.is_transient = is_transient
        # SEC-02: Never retain raw SDK/HTTP exception objects or responses in public attributes
        self.original_error_type: Optional[str] = (
            type(original_exception).__name__ if original_exception is not None else None
        )
        self.original_exception = None
        self.clean_message = clean_msg


class AIAuthenticationError(AIProviderError):
    """Raised when provider authentication fails (invalid API key, expired token, 401/403)."""

    def __init__(self, message: str, provider_name: str, status_code: Optional[int] = 401, original_exception: Optional[Exception] = None):
        super().__init__(
            message=message,
            provider_name=provider_name,
            status_code=status_code,
            is_transient=False,
            original_exception=original_exception,
        )


class AIRateLimitError(AIProviderError):
    """Raised when provider rate limits are exceeded (HTTP 429, temporary throttling)."""

    def __init__(self, message: str, provider_name: str, status_code: Optional[int] = 429, original_exception: Optional[Exception] = None):
        super().__init__(
            message=message,
            provider_name=provider_name,
            status_code=status_code,
            is_transient=True,
            original_exception=original_exception,
        )


class AIQuotaExhaustedError(AIProviderError):
    """Raised when an account's quota/credit balance is completely exhausted (non-transient 429)."""

    def __init__(self, message: str, provider_name: str, status_code: Optional[int] = 429, original_exception: Optional[Exception] = None):
        super().__init__(
            message=message,
            provider_name=provider_name,
            status_code=status_code,
            is_transient=False,
            original_exception=original_exception,
        )


class AITimeoutError(AIProviderError):
    """Raised when a request to a provider times out or exceeds deadline."""

    def __init__(self, message: str, provider_name: str, status_code: Optional[int] = 504, original_exception: Optional[Exception] = None):
        super().__init__(
            message=message,
            provider_name=provider_name,
            status_code=status_code,
            is_transient=True,
            original_exception=original_exception,
        )


class AIConnectionError(AIProviderError):
    """Raised when network connection to provider fails (DNS, connection reset/refused)."""

    def __init__(self, message: str, provider_name: str, status_code: Optional[int] = 502, original_exception: Optional[Exception] = None):
        super().__init__(
            message=message,
            provider_name=provider_name,
            status_code=status_code,
            is_transient=True,
            original_exception=original_exception,
        )


class AIModelNotFoundError(AIProviderError):
    """Raised when the specified model does not exist or is deprecated (HTTP 404)."""

    def __init__(self, message: str, provider_name: str, status_code: Optional[int] = 404, original_exception: Optional[Exception] = None):
        super().__init__(
            message=message,
            provider_name=provider_name,
            status_code=status_code,
            is_transient=False,
            original_exception=original_exception,
        )


class AIInvalidRequestError(AIProviderError):
    """Raised when the request parameters or payload are invalid (HTTP 400)."""

    def __init__(self, message: str, provider_name: str, status_code: Optional[int] = 400, original_exception: Optional[Exception] = None):
        super().__init__(
            message=message,
            provider_name=provider_name,
            status_code=status_code,
            is_transient=False,
            original_exception=original_exception,
        )


class AIMalformedResponseError(AIProviderError):
    """Raised when provider returns an empty, corrupted, or non-conforming payload."""

    def __init__(self, message: str, provider_name: str, status_code: Optional[int] = 502, original_exception: Optional[Exception] = None):
        super().__init__(
            message=message,
            provider_name=provider_name,
            status_code=status_code,
            is_transient=False,
            original_exception=original_exception,
        )


class AISafetyBlockError(AIProviderError):
    """Raised when content is blocked by provider safety, moderation, or policy filters.

    Strictly non-transient (is_transient=False) to prevent silent, unsafe failovers.
    """

    def __init__(self, message: str, provider_name: str, status_code: Optional[int] = 400, original_exception: Optional[Exception] = None):
        super().__init__(
            message=message,
            provider_name=provider_name,
            status_code=status_code,
            is_transient=False,
            original_exception=original_exception,
        )


class AIGatewayError(AIProviderError):
    """Raised when all configured/eligible providers in the gateway fail."""

    def __init__(
        self,
        message: str,
        last_error: Optional[AIProviderError] = None,
        attempts: int = 0,
        attempted_providers: Optional[List[str]] = None,
    ):
        provider_name = last_error.provider_name if last_error else "gateway"
        status_code = last_error.status_code if last_error else 500
        is_transient = last_error.is_transient if last_error else True
        super().__init__(
            message=message,
            provider_name=provider_name,
            status_code=status_code,
            is_transient=is_transient,
            original_exception=None,
        )
        self.last_error = last_error
        self.attempts = attempts
        self.attempted_providers = attempted_providers or []


# =====================================================================
# Abstract Provider Interface
# =====================================================================

class BaseAIProvider(ABC):
    """Abstract base class defining the standard interface for all AI provider adapters."""

    def __init__(self, provider_name: str, default_model: str):
        self.provider_name = provider_name
        self.default_model = default_model

    @abstractmethod
    def is_configured(self) -> bool:
        """Returns True if the provider has necessary API keys and credentials configured."""
        pass

    @abstractmethod
    def generate(self, request: GenerationRequest) -> GenerationResponse:
        """Executes a generation request and returns a normalized response.

        Raises subclasses of AIProviderError on failure.
        """
        pass
