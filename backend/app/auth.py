import os
import logging
from typing import Optional, Dict, Any
import firebase_admin
from firebase_admin import auth as firebase_auth, credentials, exceptions as firebase_exceptions
from fastapi import Request, HTTPException, status

from app.config import (
    get_firebase_project_id,
    get_firebase_credentials_path,
    is_firebase_configured,
)

logger = logging.getLogger("anahitha.auth")


def get_firebase_app() -> firebase_admin.App:
    """
    Safely initializes or retrieves the default Firebase Admin App singleton.
    Supports explicit service account credentials, Application Default Credentials,
    or project ID options.
    Avoids duplicate initialization.
    Fails safely if configuration is missing.
    """
    if not is_firebase_configured():
        logger.error("Authentication unavailable: Firebase project ID or credentials not configured on the server")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication unavailable: server authentication is not configured",
        )

    cred_path = get_firebase_credentials_path()
    if cred_path and not os.path.exists(cred_path):
        logger.error(f"Authentication failed: credentials path does not exist: {cred_path}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Authentication service misconfigured: credentials file not found",
        )

    if firebase_admin._apps and "[DEFAULT]" in firebase_admin._apps:
        return firebase_admin.get_app()

    project_id = get_firebase_project_id()

    # 1. Explicit service account JSON path
    if cred_path:
        if not os.path.exists(cred_path):
            logger.error(f"Authentication failed: credentials path does not exist: {cred_path}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Authentication service misconfigured: credentials file not found",
            )
        try:
            cred = credentials.Certificate(cred_path)
            options = {"projectId": project_id} if project_id else None
            return firebase_admin.initialize_app(cred, options=options)
        except Exception as e:
            logger.error(f"Failed to initialize Firebase Admin with credentials file: {type(e).__name__}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Authentication service initialization error",
            )

    # 2. Project ID with Application Default Credentials or options
    if project_id:
        try:
            options = {"projectId": project_id}
            try:
                cred = credentials.ApplicationDefault()
                return firebase_admin.initialize_app(cred, options=options)
            except Exception:
                return firebase_admin.initialize_app(options=options)
        except Exception as e:
            logger.error(f"Failed to initialize Firebase Admin with project ID: {type(e).__name__}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Authentication service initialization error",
            )

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication unavailable: server authentication is not configured",
    )


def verify_firebase_token(token: str) -> Dict[str, Any]:
    """
    Verifies a Firebase ID token using the Firebase Admin SDK.
    Enforces cryptographic signature verification, expiration check, issuer check,
    correct Firebase project audience check, token integrity, and user identity (UID).

    Returns normalized user dictionary:
    {
        "id": verified_firebase_uid,
        "email": verified_email,
        "role": "authenticated"
    }

    Raises HTTPException(401) on any verification failure.
    """
    if not token or not isinstance(token, str) or not token.strip():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required: token missing or empty",
        )

    clean_token = token.strip()

    # Ensure Firebase App is safely initialized before verification
    get_firebase_app()

    try:
        decoded = firebase_auth.verify_id_token(clean_token, check_revoked=False)
    except firebase_auth.ExpiredIdTokenError:
        logger.warning("Firebase ID token verification failed: token has expired")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has expired",
        )
    except firebase_auth.RevokedIdTokenError:
        logger.warning("Firebase ID token verification failed: token has been revoked")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token has been revoked",
        )
    except (firebase_auth.InvalidIdTokenError, firebase_auth.CertificateFetchError) as exc:
        logger.warning(f"Firebase ID token verification failed: {type(exc).__name__}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token credentials",
        )
    except firebase_exceptions.FirebaseError as exc:
        logger.warning(f"Firebase verification error: {type(exc).__name__}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication credentials",
        )
    except Exception as exc:
        logger.warning(f"Unexpected token verification error: {type(exc).__name__}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication credentials",
        )

    uid = decoded.get("uid") or decoded.get("sub")
    if not uid or not isinstance(uid, (str, int)) or not str(uid).strip():
        logger.warning("Firebase ID token missing valid uid/sub claim")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: missing subject (user_id)",
        )

    return {
        "id": str(uid).strip(),
        "email": decoded.get("email", ""),
        "role": decoded.get("role", "authenticated"),
    }


# Backward-compatibility alias
decode_supabase_token = verify_firebase_token


def get_optional_user(request: Request) -> Optional[Dict[str, Any]]:
    """
    Extracts authenticated user from Authorization header if present.
    Returns None for guest requests without throwing.
    Guest requests do NOT trigger Firebase initialization.
    """
    auth_header = request.headers.get("Authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        return None

    token = auth_header.split(" ", 1)[1].strip()
    if not token or token.lower() in ("null", "undefined", "none"):
        return None

    try:
        return verify_firebase_token(token)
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
    if not token or token.lower() in ("null", "undefined", "none"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Missing token.",
        )

    return verify_firebase_token(token)
