"""AI Gateway Package.

Provides normalized adapters and a unified contract for AI model providers
supporting Google Gemini, Groq, and OpenAI.
"""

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
    sanitize_secret_text,
)
from app.ai_gateway.gemini_provider import GeminiProvider
from app.ai_gateway.openai_compatible_provider import (
    OpenAICompatibleProvider,
    GroqProvider,
    OpenAIProvider,
)
from app.ai_gateway.gateway import (
    AIGateway,
    create_default_providers,
)

__all__ = [
    "BaseAIProvider",
    "GenerationRequest",
    "GenerationResponse",
    "AIProviderError",
    "AIAuthenticationError",
    "AIRateLimitError",
    "AIQuotaExhaustedError",
    "AITimeoutError",
    "AIConnectionError",
    "AIModelNotFoundError",
    "AIInvalidRequestError",
    "AIMalformedResponseError",
    "AISafetyBlockError",
    "AIGatewayError",
    "sanitize_secret_text",
    "GeminiProvider",
    "OpenAICompatibleProvider",
    "GroqProvider",
    "OpenAIProvider",
    "AIGateway",
    "create_default_providers",
]
