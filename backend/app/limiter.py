"""
Rate Limiting & Abuse Protection Module for Anahitha.

Provides an in-memory sliding-window rate limiter with:
- Configurable limits for unauthenticated guests vs. authenticated users.
- User ID identity resolution for authenticated requests.
- Client IP identity resolution for guest requests (respecting TRUSTED_PROXY).
- Thread-safe tracking with threading.Lock across concurrent threads.
- RFC-compliant HTTP 429 responses with Retry-After headers.
- Safe fallback error messages.

Architecture & Single-Instance Notice:
This rate limiter maintains state in-memory within the local Python process.
In horizontal multi-instance or multi-worker deployments (e.g., multiple Uvicorn
workers behind a load balancer), rate limit state is not shared across processes.
A distributed cache (e.g. Redis) would be required for shared cross-instance tracking.
"""

import time
import math
import threading
import logging
from collections import defaultdict
from typing import Optional, Dict, List, Callable, Tuple
from fastapi import Request, HTTPException, status

from app.config import (
    is_trusted_proxy_enabled,
    get_rate_limit_guest,
    get_rate_limit_auth,
    get_rate_limit_window_seconds,
)

logger = logging.getLogger("anahitha.limiter")


class InMemoryRateLimiter:
    """
    Thread-safe in-memory sliding-window rate limiter.
    """

    def __init__(
        self,
        max_requests: Optional[int] = None,
        window_seconds: Optional[int] = None,
        guest_limit: Optional[int] = None,
        auth_limit: Optional[int] = None,
        time_func: Optional[Callable[[], float]] = None,
    ):
        # Backward compatibility: max_requests maps to guest_limit if supplied
        self._explicit_guest_limit = guest_limit if guest_limit is not None else max_requests
        self._explicit_auth_limit = auth_limit
        self._explicit_window_seconds = window_seconds
        self._time_func = time_func or time.time
        self._lock = threading.Lock()
        self.history: Dict[str, List[float]] = defaultdict(list)
        # Backward compatibility alias
        self.ip_history = self.history

    @property
    def max_requests(self) -> int:
        """Backward compatibility property returning the current guest limit."""
        return self.get_guest_limit()

    @property
    def window_seconds(self) -> int:
        """Backward compatibility property returning the window duration."""
        return self.get_window_seconds()

    def get_guest_limit(self) -> int:
        if self._explicit_guest_limit is not None:
            return self._explicit_guest_limit
        return get_rate_limit_guest()

    def get_auth_limit(self) -> int:
        if self._explicit_auth_limit is not None:
            return self._explicit_auth_limit
        return get_rate_limit_auth()

    def get_window_seconds(self) -> int:
        if self._explicit_window_seconds is not None:
            return self._explicit_window_seconds
        return get_rate_limit_window_seconds()

    def get_client_ip(self, request: Request) -> str:
        """
        Extracts the client IP from the request.

        Trusted Proxy Assumptions & Security Model:
        - By default (TRUSTED_PROXY=false), all X-Forwarded-* headers are disregarded to
          prevent IP spoofing attacks. The peer socket IP (request.client.host) is strictly used.
        - When TRUSTED_PROXY=true, the application assumes it is deployed behind an authentic
          reverse proxy or load balancer (e.g., Nginx, AWS ALB, Cloudflare, Traefik) that
          either sanitizes or reliably prepends/appends the verified client IP.
          In standard configurations, the leftmost non-empty entry of X-Forwarded-For represents
          the original client IP forwarded by the trusted proxy chain.
        - If the extracted IP string contains whitespace, comma delimiters, or invalid characters,
          it is stripped and sanitized. If missing or empty, it falls back safely to peer socket IP.
        """
        if is_trusted_proxy_enabled():
            xff = request.headers.get("x-forwarded-for", "").strip()
            if xff:
                # X-Forwarded-For: client, proxy1, proxy2...
                # Filter out empty segments (e.g. malformed " , 192.168.1.1, ")
                parts = [p.strip() for p in xff.split(",") if p.strip()]
                if parts:
                    return parts[0]
            if request.client and request.client.host:
                return request.client.host.strip()
            return "unknown"

        # Untrusted proxy (default): strictly ignore X-Forwarded-For to prevent IP spoofing
        if request.client and request.client.host:
            return request.client.host.strip()
        return "unknown"

    def resolve_identity(
        self, request: Request, user_id: Optional[str] = None
    ) -> Tuple[str, bool]:
        """
        Resolves identity and authentication status.
        Returns (identity_key, is_authenticated).
        """
        if user_id and str(user_id).strip():
            return f"user:{str(user_id).strip()}", True

        # Check if request has an authenticated user via Authorization Bearer token
        try:
            from app.auth import get_optional_user
            user = get_optional_user(request)
            if user and user.get("id"):
                return f"user:{str(user['id']).strip()}", True
        except Exception:
            pass

        client_ip = self.get_client_ip(request)
        return f"ip:{client_ip}", False

    def check_rate_limit(
        self,
        request: Request,
        user_id: Optional[str] = None,
        resource: str = "chat",
        limit: Optional[int] = None,
        window_seconds: Optional[int] = None,
    ) -> None:
        """
        Enforces sliding-window rate limit for the given request.
        Raises HTTPException(status_code=429) if exceeded.
        """
        identity, is_auth = self.resolve_identity(request, user_id=user_id)
        effective_limit = limit or (self.get_auth_limit() if is_auth else self.get_guest_limit())
        effective_window = window_seconds or self.get_window_seconds()

        key = f"{resource}:{identity}"
        now = self._time_func()
        window_start = now - effective_window

        with self._lock:
            # Prune timestamps outside current window
            current_timestamps = [
                ts for ts in self.history[key] if ts > window_start
            ]
            self.history[key] = current_timestamps

            if len(current_timestamps) >= effective_limit:
                oldest_ts = current_timestamps[0]
                remaining = (oldest_ts + effective_window) - now
                retry_after = max(1, int(math.ceil(remaining)))

                unit = "minute" if effective_window == 60 else f"{effective_window}s"
                logger.warning(
                    f"Rate limit exceeded for {identity} on {resource}: "
                    f"{len(current_timestamps)}/{effective_limit} in {effective_window}s. "
                    f"Retry-After: {retry_after}s"
                )
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=(
                        f"Rate limit exceeded. Maximum {effective_limit} requests "
                        f"per {unit} allowed. Please retry after {retry_after} seconds."
                    ),
                    headers={"Retry-After": str(retry_after)},
                )

            self.history[key].append(now)

    def reset(self) -> None:
        """Resets all tracking history. Primarily used in test suites."""
        with self._lock:
            self.history.clear()


# Global rate limiter instance
rate_limiter = InMemoryRateLimiter()
