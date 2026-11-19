import os
import logging
from typing import Optional, Dict, Any
import jwt
from fastapi import Request, HTTPException, status
from app.config import get_supabase_jwt_secret

logger = logging.getLogger("anahitha.auth")

def decode_supabase_token(token: str) -> Dict[str, Any]:
    """
    Decodes and validates a Supabase JWT.
    Enforces cryptographic signature verification, expiration check, and subject validation.
    If SUPABASE_JWT_SECRET is not configured, fails safely with HTTP 401.
    Never decodes tokens without signature verification (no unverified fallback).
    """
    secret = get_supabase_jwt_secret()
    if not secret:
        logger.error("Authentication failed: SUPABASE_JWT_SECRET is not configured on the server")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication unavailable: server authentication secret is not configured",
        )

    try:
        payload = jwt.decode(
            token,
            secret,
            algorithms=["HS256", "RS256"],
            options={
                "verify_signature": True,
                "verify_exp": True,
                "verify_aud": False,
            },
        )

        user_id = payload.get("sub")
        if not user_id or not isinstance(user_id, (str, int)) or not str(user_id).strip():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid token: missing subject (user_id)",
            )

        return {
            "id": str(user_id).strip(),
            "email": payload.get("email", ""),
            "role": payload.get("role", "authenticated"),
        }

    except jwt.ExpiredSignatureError:
        logger.warning("JWT verification failed: token has expired")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired",
        )
    except jwt.InvalidSignatureError:
        logger.warning("JWT verification failed: invalid signature")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token signature",
        )
    except jwt.PyJWTError as exc:
        logger.warning(f"JWT verification failed: {type(exc).__name__}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication credentials",
        )

def get_optional_user(request: Request) -> Optional[Dict[str, Any]]:
    """
    Extracts authenticated user from Authorization header if present.
    Returns None for guest requests without throwing.
    """
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None

    token = auth_header.split(" ", 1)[1].strip()
    if not token or token in ("null", "undefined", "none"):
        return None

    try:
        return decode_supabase_token(token)
    except HTTPException:
        return None

def get_required_user(request: Request) -> Dict[str, Any]:
    """
    Extracts authenticated user from Authorization header.
    Raises HTTP 401 if missing or invalid.
    """
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in to access this endpoint.",
        )

    token = auth_header.split(" ", 1)[1].strip()
    if not token or token in ("null", "undefined", "none"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token missing or invalid.",
        )

    return decode_supabase_token(token)
