import os
from pathlib import Path
from dotenv import load_dotenv

# Path to backend/.env
ENV_PATH = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=ENV_PATH)

# Free-tier Gemini model constants
DEFAULT_GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

def get_gemini_model() -> str:
    return os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip()

def get_gemini_fallback_model() -> str:
    """Optional fallback model name; returns empty string if not set."""
    return os.getenv("GEMINI_FALLBACK_MODEL", "").strip()

# Never print or log the key!
def get_gemini_api_key() -> str:
    return os.getenv("GEMINI_API_KEY", "").strip()

def is_gemini_api_key_set() -> bool:
    return bool(get_gemini_api_key())

# Groq Configuration (Fallback Provider 1)
DEFAULT_GROQ_MODEL: str = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")

def get_groq_model() -> str:
    return os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL).strip()

def get_groq_api_key() -> str:
    """Never print or log the key!"""
    return os.getenv("GROQ_API_KEY", "").strip()

def is_groq_configured() -> bool:
    return bool(get_groq_api_key())

# OpenAI Configuration (Fallback Provider 2)
DEFAULT_OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

def get_openai_model() -> str:
    return os.getenv("OPENAI_MODEL", DEFAULT_OPENAI_MODEL).strip()

def get_openai_api_key() -> str:
    """Never print or log the key!"""
    return os.getenv("OPENAI_API_KEY", "").strip()

def is_openai_configured() -> bool:
    return bool(get_openai_api_key())

# AI Gateway Provider Orchestration Configuration
DEFAULT_AI_PROVIDER_ORDER_STR: str = "gemini,groq,openai"
DEFAULT_AI_GATEWAY_TIMEOUT: float = 15.0

def get_ai_provider_order() -> list[str]:
    """Returns validated, ordered list of AI provider names for gateway orchestration."""
    raw = os.getenv("AI_PROVIDER_ORDER", DEFAULT_AI_PROVIDER_ORDER_STR)
    providers = [p.strip().lower() for p in raw.split(",") if p.strip()]
    return providers if providers else ["gemini", "groq", "openai"]

def get_ai_gateway_timeout() -> float:
    """Returns the total timeout budget in seconds for the AI gateway across all provider attempts."""
    try:
        val = float(os.getenv("AI_GATEWAY_TIMEOUT", str(DEFAULT_AI_GATEWAY_TIMEOUT)))
        return max(1.0, val)
    except (ValueError, TypeError):
        return DEFAULT_AI_GATEWAY_TIMEOUT

# Supabase Configuration
def get_supabase_url() -> str:
    return os.getenv("SUPABASE_URL", "").strip()

def get_supabase_anon_key() -> str:
    return os.getenv("SUPABASE_ANON_KEY", "").strip()

def get_supabase_service_role_key() -> str:
    """Never print or expose this key to clients! Used strictly server-side."""
    return os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()

def get_supabase_jwt_secret() -> str:
    return os.getenv("SUPABASE_JWT_SECRET", "").strip()

def is_supabase_configured() -> bool:
    return bool(get_supabase_url() and get_supabase_anon_key())

def is_supabase_service_configured() -> bool:
    """Returns True if Supabase server-side persistence credentials are configured."""
    return bool(get_supabase_url() and get_supabase_service_role_key())

# Firebase Authentication Configuration
def get_firebase_project_id() -> str:
    """Returns configured Firebase project ID, falling back to GOOGLE_CLOUD_PROJECT."""
    return os.getenv("FIREBASE_PROJECT_ID", os.getenv("GOOGLE_CLOUD_PROJECT", "")).strip()

def get_firebase_credentials_path() -> str:
    """Returns optional path to Firebase service account JSON credentials."""
    return os.getenv("FIREBASE_CREDENTIALS_PATH", os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "")).strip()

def is_firebase_configured() -> bool:
    """Returns True if Firebase project ID or explicit credentials are configured."""
    return bool(get_firebase_project_id() or get_firebase_credentials_path())

def is_trusted_proxy_enabled() -> bool:
    """Returns True if the backend is configured behind a trusted reverse proxy."""
    return os.getenv("TRUSTED_PROXY", "false").strip().lower() == "true"

def get_max_recent_turns() -> int:
    """Configurable limit of recent turns to include in multi-turn conversation context."""
    try:
        val = int(os.getenv("MAX_RECENT_TURNS", "6"))
        return max(1, val)
    except ValueError:
        return 6

MAX_RECENT_TURNS = get_max_recent_turns()

from typing import List

# Allowed CORS origins (read from environment variable, falling back to http://localhost:5173)
def get_allowed_cors_origins() -> List[str]:
    raw = os.getenv("ALLOWED_CORS_ORIGINS", "").strip()
    if raw:
        return [origin.strip() for origin in raw.split(",") if origin.strip()]
    return ["http://localhost:5173", "http://127.0.0.1:5173"]

ALLOWED_CORS_ORIGINS = get_allowed_cors_origins()

# Rate Limiting Configuration
def get_rate_limit_guest() -> int:
    """Configurable rate limit for unauthenticated guest requests (per window). Default: 20."""
    try:
        val = int(os.getenv("RATE_LIMIT_GUEST", os.getenv("RATE_LIMIT_GUEST_PER_MINUTE", "20")))
        return max(1, val)
    except ValueError:
        return 20

def get_rate_limit_auth() -> int:
    """Configurable rate limit for authenticated user requests (per window). Default: 60."""
    try:
        val = int(os.getenv("RATE_LIMIT_AUTH", os.getenv("RATE_LIMIT_AUTH_PER_MINUTE", "60")))
        return max(1, val)
    except ValueError:
        return 60

def get_rate_limit_window_seconds() -> int:
    """Configurable sliding-window duration in seconds. Default: 60."""
    try:
        val = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60"))
        return max(1, val)
    except ValueError:
        return 60

# AI Provider Reliability & Timeout Configuration
def get_gemini_timeout_ms() -> int:
    """Timeout in milliseconds for individual Gemini API calls (default: 10000ms / 10s)."""
    try:
        val = int(os.getenv("GEMINI_TIMEOUT_MS", "10000"))
        return max(1000, val)
    except ValueError:
        return 10000

def get_gemini_max_retries() -> int:
    """Maximum retry attempts for transient Gemini errors (default: 1, range 0-3)."""
    try:
        val = int(os.getenv("GEMINI_MAX_RETRIES", "1"))
        return max(0, min(3, val))
    except ValueError:
        return 1

def get_ai_total_timeout_seconds() -> float:
    """Overall total timeout budget in seconds for AI generation (default: 15.0s)."""
    try:
        val = float(os.getenv("AI_TOTAL_TIMEOUT_SECONDS", "15.0"))
        return max(2.0, val)
    except ValueError:
        return 15.0

# Request Validation & Resource Limits
def get_max_message_length() -> int:
    """Configurable maximum length in characters for a chat message. Default: 1000."""
    try:
        val = int(os.getenv("MAX_MESSAGE_LENGTH", "1000"))
        return max(100, val)
    except ValueError:
        return 1000

def get_max_history_entries() -> int:
    """Configurable maximum number of history entries allowed in a request. Default: 20."""
    try:
        val = int(os.getenv("MAX_HISTORY_ENTRIES", "20"))
        return max(1, val)
    except ValueError:
        return 20

def get_max_combined_content_length() -> int:
    """Configurable maximum total characters across message and history. Default: 10000."""
    try:
        val = int(os.getenv("MAX_COMBINED_CONTENT_LENGTH", "10000"))
        return max(1000, val)
    except ValueError:
        return 10000
