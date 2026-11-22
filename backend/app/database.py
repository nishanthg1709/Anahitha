"""
Persistent Supabase Database Adapter for ANAHITHA.

Provides persistent storage for:
- Profiles (keyed by Firebase UID as TEXT)
- Conversations (UUID primary key, user_id as TEXT)
- Messages (UUID primary key, conversation_id and user_id foreign keys)

Security Model:
- The FastAPI backend accesses Supabase PostgreSQL using the server-side service-role key.
- Since service-role access bypasses Postgres RLS, user ownership validation is strictly
  and explicitly enforced at the application layer on EVERY query, update, and deletion.
- Cross-user data access, modification, or deletion is strictly blocked (raises PermissionError).
- Guest sessions store nothing (zero records written).
- If Supabase persistence is not configured, raises DatabaseConfigurationError in production.
- Test mode is strictly disabled in production environments (never silently falls back).
- Messages are persisted atomically as a two-message exchange; orphaned conversations are
  safely rolled back if message persistence fails.
"""

import os
import uuid
import logging
import threading
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

import httpx
from app.config import (
    get_supabase_url,
    get_supabase_service_role_key,
    is_supabase_service_configured,
)

logger = logging.getLogger("anahitha.database")


def is_production_environment() -> bool:
    """Returns True if the runtime environment is configured as production."""
    env = os.getenv("ENVIRONMENT", os.getenv("APP_ENV", os.getenv("ANAHITHA_ENV", ""))).strip().lower()
    return env in ("production", "prod")


class DatabaseError(Exception):
    """Base exception for database failures."""
    pass


class DatabaseConfigurationError(DatabaseError):
    """Raised when Supabase database persistence credentials are missing."""
    pass


class RecordNotFoundError(DatabaseError):
    """Raised when a requested database record is not found."""
    pass


class SupabaseChatDatabase:
    """
    Persistent database adapter communicating with Supabase PostgreSQL via PostgREST REST API.
    Supports Firebase string UIDs (TEXT), strict ownership enforcement, cascading operations,
    atomic exchange persistence, and an explicit test mode for hermetic local testing.
    """

    def __init__(
        self,
        supabase_url: Optional[str] = None,
        service_role_key: Optional[str] = None,
        http_client: Optional[httpx.Client] = None,
        test_mode: Optional[bool] = None,
        timeout_seconds: float = 10.0,
    ):
        self._supabase_url = supabase_url
        self._service_role_key = service_role_key
        self._http_client = http_client
        self._timeout_seconds = timeout_seconds
        self._lock = threading.RLock()
        self._test_mode: Optional[bool] = test_mode

        # In-memory backing store for test mode
        self._test_conversations: Dict[str, Dict[str, Any]] = {}
        self._test_messages: List[Dict[str, Any]] = []
        self._test_profiles: Dict[str, Dict[str, Any]] = {}

    @property
    def is_test_mode(self) -> bool:
        """
        Determines if the database is operating in hermetic test mode.
        SAFETY INVARIANT: Test mode is strictly disabled in production environments.
        """
        if is_production_environment():
            return False
        if self._test_mode is not None:
            return self._test_mode
        return bool(os.getenv("PYTEST_CURRENT_TEST") or os.getenv("ANAHITHA_TEST_MODE") == "true")

    @property
    def _conversations(self) -> Dict[str, Dict[str, Any]]:
        """Backwards compatibility for tests accessing internal storage."""
        return self._test_conversations

    @property
    def _messages(self) -> List[Dict[str, Any]]:
        """Backwards compatibility for tests accessing internal storage."""
        return self._test_messages

    @property
    def _profiles(self) -> Dict[str, Dict[str, Any]]:
        """Backwards compatibility for tests accessing internal storage."""
        return self._test_profiles

    @property
    def supabase_url(self) -> str:
        val = self._supabase_url if self._supabase_url is not None else get_supabase_url()
        return val.strip().rstrip("/")

    @property
    def service_role_key(self) -> str:
        val = self._service_role_key if self._service_role_key is not None else get_supabase_service_role_key()
        return val.strip()

    def is_configured(self) -> bool:
        return bool(self.supabase_url and self.service_role_key)

    def set_test_mode(self, enabled: bool) -> None:
        """Explicitly enable or disable test mode."""
        if enabled and is_production_environment():
            raise RuntimeError("Test mode cannot be enabled in a production environment.")
        with self._lock:
            self._test_mode = enabled

    def _get_client(self) -> httpx.Client:
        """Returns or creates the HTTP client for PostgREST calls."""
        if self._http_client is not None:
            return self._http_client
        return httpx.Client(timeout=self._timeout_seconds)

    def _headers(self) -> Dict[str, str]:
        """Headers for Supabase PostgREST requests using the service-role key."""
        key = self.service_role_key
        if not key:
            raise DatabaseConfigurationError(
                "Supabase database persistence is not configured: SUPABASE_SERVICE_ROLE_KEY is required."
            )
        return {
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    def _ensure_configured(self) -> None:
        """Validates configuration; raises DatabaseConfigurationError if missing in live mode."""
        if self.is_test_mode:
            return
        if not self.is_configured():
            logger.error("Database operation attempted but Supabase credentials are not configured.")
            raise DatabaseConfigurationError(
                "Supabase database persistence is not configured: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required."
            )

    @staticmethod
    def _clean_str(val: Optional[str]) -> Optional[str]:
        if val is None or not isinstance(val, str):
            return None
        stripped = val.strip()
        return stripped if stripped else None

    # --------------------------------------------------------------------------
    # 1. Profile Operations
    # --------------------------------------------------------------------------

    def get_user_profile(self, user_id: str, default_email: str = "") -> Dict[str, Any]:
        """
        Retrieves user profile. Auto-creates a new profile record if one does not exist.
        Returns a defensive copy.
        """
        clean_user_id = self._clean_str(user_id)
        if not clean_user_id:
            raise ValueError("user_id must be a non-empty string")

        if self.is_test_mode:
            with self._lock:
                if clean_user_id not in self._test_profiles:
                    now_iso = datetime.now(timezone.utc).isoformat()
                    self._test_profiles[clean_user_id] = {
                        "id": clean_user_id,
                        "email": default_email,
                        "display_name": default_email.split("@")[0] if "@" in default_email else "User",
                        "created_at": now_iso,
                        "updated_at": now_iso,
                    }
                return dict(self._test_profiles[clean_user_id])

        self._ensure_configured()
        url = f"{self.supabase_url}/rest/v1/profiles?id=eq.{clean_user_id}&select=*"

        try:
            client = self._get_client()
            resp = client.get(url, headers=self._headers())
            if resp.status_code == 200:
                rows = resp.json()
                if isinstance(rows, list) and len(rows) > 0:
                    return dict(rows[0])
                # Auto-create if not found
                now_iso = datetime.now(timezone.utc).isoformat()
                new_profile = {
                    "id": clean_user_id,
                    "email": default_email,
                    "display_name": default_email.split("@")[0] if "@" in default_email else "User",
                    "created_at": now_iso,
                    "updated_at": now_iso,
                }
                post_url = f"{self.supabase_url}/rest/v1/profiles"
                post_resp = client.post(post_url, json=new_profile, headers=self._headers())
                if post_resp.status_code in (200, 201):
                    created_rows = post_resp.json()
                    return dict(created_rows[0]) if isinstance(created_rows, list) and created_rows else new_profile
                raise DatabaseError(f"Failed to create profile: HTTP {post_resp.status_code}")
            raise DatabaseError(f"Failed to query profile: HTTP {resp.status_code}")
        except httpx.RequestError as e:
            logger.error(f"Supabase connection error in get_user_profile: {type(e).__name__}")
            raise DatabaseError(f"Database connection error: {type(e).__name__}") from e

    def update_user_profile(self, user_id: str, display_name: str) -> Dict[str, Any]:
        """
        Updates profile display name.
        """
        clean_user_id = self._clean_str(user_id)
        if not clean_user_id:
            raise ValueError("user_id must be a non-empty string")

        clean_display_name = display_name.strip()
        now_iso = datetime.now(timezone.utc).isoformat()

        if self.is_test_mode:
            with self._lock:
                profile = self.get_user_profile(clean_user_id)
                profile["display_name"] = clean_display_name
                profile["updated_at"] = now_iso
                self._test_profiles[clean_user_id] = profile
                return dict(profile)

        self._ensure_configured()
        url = f"{self.supabase_url}/rest/v1/profiles?id=eq.{clean_user_id}"
        payload = {"display_name": clean_display_name, "updated_at": now_iso}

        try:
            client = self._get_client()
            resp = client.patch(url, json=payload, headers=self._headers())
            if resp.status_code == 200:
                rows = resp.json()
                if isinstance(rows, list) and len(rows) > 0:
                    return dict(rows[0])
                # If not found to patch, ensure and update
                profile = self.get_user_profile(clean_user_id)
                profile["display_name"] = clean_display_name
                return profile
            raise DatabaseError(f"Failed to update profile: HTTP {resp.status_code}")
        except httpx.RequestError as e:
            logger.error(f"Supabase connection error in update_user_profile: {type(e).__name__}")
            raise DatabaseError(f"Database connection error: {type(e).__name__}") from e

    # --------------------------------------------------------------------------
    # 2. Conversation Operations
    # --------------------------------------------------------------------------

    def get_conversation(self, user_id: str, conversation_id: str) -> Optional[Dict[str, Any]]:
        """
        Retrieves a conversation by ID, strictly enforcing user ownership.
        Raises PermissionError if the conversation belongs to a different user.
        """
        clean_user_id = self._clean_str(user_id)
        clean_conv_id = self._clean_str(conversation_id)
        if not clean_user_id or not clean_conv_id:
            return None

        if self.is_test_mode:
            with self._lock:
                conv = self._test_conversations.get(clean_conv_id)
                if not conv:
                    return None
                if conv["user_id"] != clean_user_id:
                    raise PermissionError("RLS Violation: Cannot access another user's conversation")
                return dict(conv)

        self._ensure_configured()
        url = f"{self.supabase_url}/rest/v1/conversations?id=eq.{clean_conv_id}&select=*"

        try:
            client = self._get_client()
            resp = client.get(url, headers=self._headers())
            if resp.status_code == 200:
                rows = resp.json()
                if not rows or not isinstance(rows, list):
                    return None
                conv = rows[0]
                if conv["user_id"] != clean_user_id:
                    raise PermissionError("RLS Violation: Cannot access another user's conversation")
                return dict(conv)
            raise DatabaseError(f"Failed to retrieve conversation: HTTP {resp.status_code}")
        except httpx.RequestError as e:
            logger.error(f"Supabase connection error in get_conversation: {type(e).__name__}")
            raise DatabaseError(f"Database connection error: {type(e).__name__}") from e

    def delete_conversation(self, user_id: str, conversation_id: str) -> bool:
        """
        Deletes a conversation and its messages.
        Enforces Row Level Security: Returns False if not found or unauthorized.
        """
        clean_user_id = self._clean_str(user_id)
        clean_conv_id = self._clean_str(conversation_id)
        if not clean_user_id or not clean_conv_id:
            return False

        if self.is_test_mode:
            with self._lock:
                conv = self._test_conversations.get(clean_conv_id)
                if not conv or conv["user_id"] != clean_user_id:
                    return False
                del self._test_conversations[clean_conv_id]
                self._test_messages = [
                    m for m in self._test_messages
                    if m["conversation_id"] != clean_conv_id
                ]
                return True

        self._ensure_configured()
        # Verify ownership first
        try:
            conv = self.get_conversation(clean_user_id, clean_conv_id)
            if not conv:
                return False
        except PermissionError:
            return False

        client = self._get_client()
        # Delete messages associated with conversation
        msg_url = f"{self.supabase_url}/rest/v1/messages?conversation_id=eq.{clean_conv_id}&user_id=eq.{clean_user_id}"
        conv_url = f"{self.supabase_url}/rest/v1/conversations?id=eq.{clean_conv_id}&user_id=eq.{clean_user_id}"

        try:
            client.delete(msg_url, headers=self._headers())
            conv_resp = client.delete(conv_url, headers=self._headers())
            return conv_resp.status_code in (200, 204)
        except httpx.RequestError as e:
            logger.error(f"Supabase connection error in delete_conversation: {type(e).__name__}")
            raise DatabaseError(f"Database connection error: {type(e).__name__}") from e

    # --------------------------------------------------------------------------
    # 3. Chat Exchange Persistence (Atomic Multi-Row Batch)
    # --------------------------------------------------------------------------

    def save_chat_message(
        self,
        user_id: Optional[str],
        mode: str,
        user_content: str,
        assistant_content: str,
        is_emergency: bool = False,
        conversation_id: Optional[str] = None,
    ) -> Optional[str]:
        """
        Persists a complete turn (user prompt + assistant response).
        GUEST PROTECTION: If user_id is None, empty, or whitespace, STORES NOTHING and returns None.
        Enforces strict ownership on conversation_id (raises PermissionError on mismatch).
        RELIABILITY GUARANTEE: The user prompt and assistant response are persisted atomically
        as a single PostgREST multi-row batch. If message insertion fails, any newly created
        empty conversation is safely rolled back to prevent partial or orphaned data.
        """
        clean_user_id = self._clean_str(user_id)
        if not clean_user_id:
            return None

        clean_conv_id = self._clean_str(conversation_id)
        now_iso = datetime.now(timezone.utc).isoformat()

        if self.is_test_mode:
            with self._lock:
                conv_id = clean_conv_id
                if not conv_id or conv_id not in self._test_conversations:
                    title = (user_content[:40] + "...") if len(user_content) > 40 else user_content
                    conv_id = str(uuid.uuid4())
                    self._test_conversations[conv_id] = {
                        "id": conv_id,
                        "user_id": clean_user_id,
                        "title": title or "Health Conversation",
                        "mode": mode,
                        "created_at": now_iso,
                        "updated_at": now_iso,
                    }
                else:
                    if self._test_conversations[conv_id]["user_id"] != clean_user_id:
                        raise PermissionError("RLS Violation: Cannot insert messages into another user's conversation")
                    self._test_conversations[conv_id]["updated_at"] = now_iso

                # Persist turn atomically to test store
                self._test_messages.extend([
                    {
                        "id": str(uuid.uuid4()),
                        "conversation_id": conv_id,
                        "user_id": clean_user_id,
                        "sender": "user",
                        "content": user_content,
                        "mode": mode,
                        "is_emergency": is_emergency,
                        "created_at": now_iso,
                    },
                    {
                        "id": str(uuid.uuid4()),
                        "conversation_id": conv_id,
                        "user_id": clean_user_id,
                        "sender": "anahitha",
                        "content": assistant_content,
                        "mode": mode,
                        "is_emergency": is_emergency,
                        "created_at": now_iso,
                    },
                ])
                return conv_id

        self._ensure_configured()
        client = self._get_client()

        # Ensure user profile exists for FK integrity
        self.get_user_profile(clean_user_id)

        is_new_conversation = False
        conv_id = clean_conv_id
        if conv_id:
            # Verify existing conversation ownership
            check_url = f"{self.supabase_url}/rest/v1/conversations?id=eq.{conv_id}&select=*"
            try:
                check_resp = client.get(check_url, headers=self._headers())
                if check_resp.status_code == 200:
                    rows = check_resp.json()
                    if rows and isinstance(rows, list):
                        if rows[0]["user_id"] != clean_user_id:
                            raise PermissionError("RLS Violation: Cannot insert messages into another user's conversation")
                        # Update conversation updated_at
                        patch_url = f"{self.supabase_url}/rest/v1/conversations?id=eq.{conv_id}"
                        client.patch(patch_url, json={"updated_at": now_iso}, headers=self._headers())
                    else:
                        conv_id = None
                else:
                    conv_id = None
            except httpx.RequestError as e:
                logger.error(f"Supabase connection error checking conversation: {type(e).__name__}")
                raise DatabaseError(f"Database connection error: {type(e).__name__}") from e

        if not conv_id:
            # Create new conversation
            conv_id = str(uuid.uuid4())
            is_new_conversation = True
            title = (user_content[:40] + "...") if len(user_content) > 40 else user_content
            new_conv = {
                "id": conv_id,
                "user_id": clean_user_id,
                "title": title or "Health Conversation",
                "mode": mode,
                "created_at": now_iso,
                "updated_at": now_iso,
            }
            conv_url = f"{self.supabase_url}/rest/v1/conversations"
            try:
                resp = client.post(conv_url, json=new_conv, headers=self._headers())
                if resp.status_code not in (200, 201):
                    raise DatabaseError(f"Failed to create conversation: HTTP {resp.status_code}")
            except httpx.RequestError as e:
                logger.error(f"Supabase connection error creating conversation: {type(e).__name__}")
                raise DatabaseError(f"Database connection error: {type(e).__name__}") from e

        # Prepare messages for ATOMIC bulk insert (single multi-row POST to PostgREST)
        msg_url = f"{self.supabase_url}/rest/v1/messages"
        batch_messages = [
            {
                "id": str(uuid.uuid4()),
                "conversation_id": conv_id,
                "user_id": clean_user_id,
                "sender": "user",
                "content": user_content,
                "mode": mode,
                "is_emergency": is_emergency,
                "created_at": now_iso,
            },
            {
                "id": str(uuid.uuid4()),
                "conversation_id": conv_id,
                "user_id": clean_user_id,
                "sender": "anahitha",
                "content": assistant_content,
                "mode": mode,
                "is_emergency": is_emergency,
                "created_at": now_iso,
            },
        ]

        try:
            resp_msgs = client.post(msg_url, json=batch_messages, headers=self._headers())
            if resp_msgs.status_code not in (200, 201):
                # Rollback orphaned conversation if message insertion failed
                if is_new_conversation:
                    try:
                        rollback_url = f"{self.supabase_url}/rest/v1/conversations?id=eq.{conv_id}&user_id=eq.{clean_user_id}"
                        client.delete(rollback_url, headers=self._headers())
                    except Exception as rb_err:
                        logger.warning(f"Failed to rollback empty conversation {conv_id}: {type(rb_err).__name__}")
                raise DatabaseError(f"Failed to persist chat messages to Supabase: HTTP {resp_msgs.status_code}")
            return conv_id
        except httpx.RequestError as e:
            logger.error(f"Supabase connection error inserting messages: {type(e).__name__}")
            if is_new_conversation:
                try:
                    rollback_url = f"{self.supabase_url}/rest/v1/conversations?id=eq.{conv_id}&user_id=eq.{clean_user_id}"
                    client.delete(rollback_url, headers=self._headers())
                except Exception as rb_err:
                    logger.warning(f"Failed to rollback empty conversation {conv_id}: {type(rb_err).__name__}")
            raise DatabaseError(f"Database connection error: {type(e).__name__}") from e

    # --------------------------------------------------------------------------
    # 4. History and Retrieval
    # --------------------------------------------------------------------------

    def get_user_chat_history(self, user_id: str, limit: int = 50) -> List[Dict[str, Any]]:
        """
        Retrieves conversations and nested messages for user_id without N+1 queries.
        STRICT RLS: Only returns rows where user_id matches.
        Optimized: Fetches conversations with nested messages in a single PostgREST
        embedded query, with batched query fallback (at most 2 HTTP calls, never 1+N).
        """
        clean_user_id = self._clean_str(user_id)
        if not clean_user_id:
            return []

        if self.is_test_mode:
            with self._lock:
                user_convs = [
                    dict(conv) for conv in self._test_conversations.values()
                    if conv["user_id"] == clean_user_id
                ]
                user_convs.sort(key=lambda c: c["created_at"], reverse=True)
                if limit > 0:
                    user_convs = user_convs[:limit]
                result = []
                for conv in user_convs:
                    conv_msgs = [
                        dict(m) for m in self._test_messages
                        if m["conversation_id"] == conv["id"] and m["user_id"] == clean_user_id
                    ]
                    conv_msgs.sort(key=lambda m: m["created_at"])
                    result.append({**conv, "messages": conv_msgs})
                return result

        self._ensure_configured()
        limit_val = max(1, limit) if limit > 0 else 50
        limit_param = f"&limit={limit_val}"

        # 1. PostgREST Embedded Relationship Query (Single HTTP Roundtrip)
        conv_url = (
            f"{self.supabase_url}/rest/v1/conversations?"
            f"user_id=eq.{clean_user_id}&"
            f"select=id,user_id,title,mode,created_at,updated_at,"
            f"messages(id,conversation_id,user_id,sender,content,mode,is_emergency,created_at)&"
            f"order=created_at.desc&messages.order=created_at.asc{limit_param}"
        )

        try:
            client = self._get_client()
            conv_resp = client.get(conv_url, headers=self._headers())
            if conv_resp.status_code != 200:
                raise DatabaseError(f"Failed to query conversations: HTTP {conv_resp.status_code}")
            conv_rows = conv_resp.json()
            if not isinstance(conv_rows, list) or not conv_rows:
                return []

            # Check if PostgREST returned embedded messages
            if "messages" in conv_rows[0]:
                result = []
                for conv in conv_rows:
                    msgs = conv.get("messages") or []
                    if isinstance(msgs, list):
                        msgs = sorted(msgs, key=lambda m: m.get("created_at", ""))
                    result.append({**conv, "messages": msgs})
                return result

            # 2. Batched Fallback (At most 1 additional HTTP call, never N+1)
            conv_ids = [c["id"] for c in conv_rows if "id" in c]
            if not conv_ids:
                return [{**conv, "messages": []} for conv in conv_rows]

            in_list = ",".join(conv_ids)
            msg_url = (
                f"{self.supabase_url}/rest/v1/messages?"
                f"conversation_id=in.({in_list})&user_id=eq.{clean_user_id}&"
                f"order=created_at.asc&select=id,conversation_id,user_id,sender,content,mode,is_emergency,created_at"
            )
            msg_resp = client.get(msg_url, headers=self._headers())
            all_msgs = msg_resp.json() if msg_resp.status_code == 200 and isinstance(msg_resp.json(), list) else []

            # Group messages by conversation_id in O(M) time
            msgs_by_conv: Dict[str, List[Dict[str, Any]]] = {}
            for m in all_msgs:
                cid = m.get("conversation_id")
                if cid:
                    msgs_by_conv.setdefault(cid, []).append(m)

            result = []
            for conv in conv_rows:
                cid = conv.get("id")
                c_msgs = msgs_by_conv.get(cid, [])
                result.append({**conv, "messages": c_msgs})
            return result
        except httpx.RequestError as e:
            logger.error(f"Supabase connection error in get_user_chat_history: {type(e).__name__}")
            raise DatabaseError(f"Database connection error: {type(e).__name__}") from e

    def get_recent_conversation_messages(
        self,
        user_id: str,
        conversation_id: str,
        limit: int = 6,
    ) -> List[Dict[str, Any]]:
        """
        Retrieves recent messages for a specific conversation belonging to user_id.
        Enforces strict RLS: Returns empty list if conversation does not belong to user_id.
        """
        clean_user_id = self._clean_str(user_id)
        clean_conv_id = self._clean_str(conversation_id)
        if not clean_user_id or not clean_conv_id:
            return []

        if self.is_test_mode:
            with self._lock:
                conv = self._test_conversations.get(clean_conv_id)
                if not conv or conv.get("user_id") != clean_user_id:
                    return []
                conv_msgs = [
                    dict(m) for m in self._test_messages
                    if m.get("conversation_id") == clean_conv_id and m.get("user_id") == clean_user_id
                ]
                conv_msgs.sort(key=lambda m: m["created_at"])
                return conv_msgs[-limit:] if limit > 0 else conv_msgs

        self._ensure_configured()
        # Verify ownership
        try:
            conv = self.get_conversation(clean_user_id, clean_conv_id)
            if not conv:
                return []
        except PermissionError:
            return []

        limit_param = f"&limit={limit}" if limit > 0 else ""
        msg_url = f"{self.supabase_url}/rest/v1/messages?conversation_id=eq.{clean_conv_id}&user_id=eq.{clean_user_id}&order=created_at.desc{limit_param}&select=*"

        try:
            client = self._get_client()
            resp = client.get(msg_url, headers=self._headers())
            if resp.status_code == 200:
                rows = resp.json()
                if isinstance(rows, list):
                    # Sort chronologically (oldest to newest)
                    rows.reverse()
                    return rows
            return []
        except httpx.RequestError as e:
            logger.error(f"Supabase connection error in get_recent_conversation_messages: {type(e).__name__}")
            raise DatabaseError(f"Database connection error: {type(e).__name__}") from e

    # --------------------------------------------------------------------------
    # 5. User Data Purge
    # --------------------------------------------------------------------------

    def delete_user_data(self, user_id: str) -> int:
        """
        Deletes all conversations, messages, and profile for user_id.
        Leaves other users' data completely untouched.
        """
        clean_user_id = self._clean_str(user_id)
        if not clean_user_id:
            return 0

        if self.is_test_mode:
            with self._lock:
                self._test_messages = [
                    m for m in self._test_messages if m["user_id"] != clean_user_id
                ]
                initial_count = len(self._test_conversations)
                self._test_conversations = {
                    cid: c for cid, c in self._test_conversations.items()
                    if c["user_id"] != clean_user_id
                }
                if clean_user_id in self._test_profiles:
                    del self._test_profiles[clean_user_id]
                return initial_count - len(self._test_conversations)

        self._ensure_configured()
        client = self._get_client()

        # Count conversations to be deleted
        count_url = f"{self.supabase_url}/rest/v1/conversations?user_id=eq.{clean_user_id}&select=id"
        msg_url = f"{self.supabase_url}/rest/v1/messages?user_id=eq.{clean_user_id}"
        conv_url = f"{self.supabase_url}/rest/v1/conversations?user_id=eq.{clean_user_id}"
        prof_url = f"{self.supabase_url}/rest/v1/profiles?id=eq.{clean_user_id}"

        try:
            count_resp = client.get(count_url, headers=self._headers())
            deleted_count = len(count_resp.json()) if count_resp.status_code == 200 and isinstance(count_resp.json(), list) else 0

            client.delete(msg_url, headers=self._headers())
            client.delete(conv_url, headers=self._headers())
            client.delete(prof_url, headers=self._headers())
            return deleted_count
        except httpx.RequestError as e:
            logger.error(f"Supabase connection error in delete_user_data: {type(e).__name__}")
            raise DatabaseError(f"Database connection error: {type(e).__name__}") from e

    # --------------------------------------------------------------------------
    # 6. Test Harness Helpers
    # --------------------------------------------------------------------------

    def total_stored_messages(self) -> int:
        """Returns count of stored messages."""
        if self.is_test_mode:
            with self._lock:
                return len(self._test_messages)
        self._ensure_configured()
        client = self._get_client()
        url = f"{self.supabase_url}/rest/v1/messages?select=id"
        try:
            resp = client.get(url, headers=self._headers())
            if resp.status_code == 200:
                rows = resp.json()
                return len(rows) if isinstance(rows, list) else 0
            return 0
        except Exception:
            return 0

    def reset(self) -> None:
        """Reset storage for test isolation."""
        if is_production_environment():
            raise RuntimeError("reset() cannot be invoked in a production environment.")
        with self._lock:
            if self._test_mode is None:
                self._test_mode = True
            self._test_conversations.clear()
            self._test_messages.clear()
            self._test_profiles.clear()


# Global database instance
db = SupabaseChatDatabase()
