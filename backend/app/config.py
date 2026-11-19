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

# Supabase Configuration
def get_supabase_url() -> str:
    return os.getenv("SUPABASE_URL", "").strip()

def get_supabase_anon_key() -> str:
    return os.getenv("SUPABASE_ANON_KEY", "").strip()

def get_supabase_jwt_secret() -> str:
    return os.getenv("SUPABASE_JWT_SECRET", "").strip()

def is_supabase_configured() -> bool:
    return bool(get_supabase_url() and get_supabase_anon_key())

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
