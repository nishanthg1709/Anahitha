import logging
from contextlib import asynccontextmanager
from typing import Optional, List, Literal
from fastapi import FastAPI, Request, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator, model_validator

from app.config import (
    ALLOWED_CORS_ORIGINS,
    is_gemini_api_key_set,
    get_gemini_model,
    get_gemini_fallback_model,
    MAX_RECENT_TURNS,
    get_max_message_length,
    get_max_history_entries,
    get_max_combined_content_length,
)
from app.limiter import rate_limiter
from app.healthcare.emergency import detect_emergency, EmergencyCheckResult
from app.chat_service import generate_companion_reply
from app.retrieval import retrieve_knowledge
from app.auth import get_optional_user, get_required_user
from app.database import db

# Configure logging
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s")
logger = logging.getLogger("anahitha.main")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Log once at startup whether GEMINI_API_KEY is set (true/false only)
    key_is_set = is_gemini_api_key_set()
    logger.info(f"Startup: GEMINI_API_KEY set: {key_is_set}")
    logger.info(f"Startup: GEMINI_MODEL: {get_gemini_model()}")
    fallback = get_gemini_fallback_model()
    logger.info(f"Startup: GEMINI_FALLBACK_MODEL: {fallback if fallback else '(disabled)'}")
    yield

app = FastAPI(
    title="Anahitha Healthcare AI Backend",
    version="0.2.0",
    description="Backend service for Anahitha with deterministic clinical safety guardrails and Gemini chat",
    lifespan=lifespan,
)

# CORS restricted strictly to frontend origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# --- Schemas ---

class HealthResponse(BaseModel):
    status: str
    message: str

class ScreenRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000, description="The user's query or message to screen")

    @field_validator("message")
    @classmethod
    def validate_message(cls, v: str) -> str:
        if not isinstance(v, str) or not v.strip():
            raise ValueError("Screen message cannot be empty or whitespace only")
        return v

ChatMode = Literal["symptoms", "info", "guidance", "wellness", "chat"]

class MessageTurn(BaseModel):
    role: Literal["user", "assistant", "model"] = Field(..., description="Role of the participant")
    content: str = Field(..., min_length=1, max_length=1000, description="Content of the message turn")

    @field_validator("content")
    @classmethod
    def validate_content(cls, v: str) -> str:
        if not isinstance(v, str) or not v.strip():
            raise ValueError("Turn content cannot be empty or whitespace only")
        if len(v) > 1000:
            raise ValueError("Turn content exceeds maximum allowed length of 1000 characters")
        return v

class SourceItem(BaseModel):
    title: str = Field(..., description="Title of the trusted health source")
    url: str = Field(..., description="Official URL of the source article")
    publisher: str = Field(..., description="Publishing organization (e.g., MedlinePlus)")

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000, description="User's query (max 1000 characters)")
    mode: ChatMode = Field(default="chat", description="Conversation mode")
    conversation_id: Optional[str] = Field(default=None, max_length=100, description="Optional conversation ID for authenticated users")
    history: Optional[List[MessageTurn]] = Field(default=None, description="Recent conversation turns (up to MAX_HISTORY_ENTRIES)")

    @field_validator("message")
    @classmethod
    def validate_message(cls, v: str) -> str:
        if not isinstance(v, str) or not v.strip():
            raise ValueError("Message cannot be empty or whitespace only")
        max_len = get_max_message_length()
        if len(v) > max_len:
            raise ValueError(f"Message exceeds maximum allowed length of {max_len} characters")
        return v

    @field_validator("conversation_id")
    @classmethod
    def validate_conversation_id(cls, v: Optional[str]) -> Optional[str]:
        if v is not None:
            if not isinstance(v, str):
                raise ValueError("conversation_id must be a string")
            s = v.strip()
            if not s:
                return None
            if len(s) > 100:
                raise ValueError("conversation_id exceeds maximum length of 100 characters")
            return s
        return None

    @field_validator("history")
    @classmethod
    def validate_history(cls, v: Optional[List[MessageTurn]]) -> Optional[List[MessageTurn]]:
        if v is not None:
            max_entries = get_max_history_entries()
            if len(v) > max_entries:
                raise ValueError(f"Conversation history exceeds maximum allowed entries of {max_entries}")
        return v

    @model_validator(mode="after")
    def validate_combined_content(self) -> "ChatRequest":
        max_combined = get_max_combined_content_length()
        total_len = len(self.message)
        if self.history:
            total_len += sum(len(turn.content) for turn in self.history)
        if total_len > max_combined:
            raise ValueError(
                f"Combined request content ({total_len} characters) exceeds maximum allowed length of {max_combined} characters"
            )
        return self

class ChatResponse(BaseModel):
    reply: str
    emergency: bool = False
    category: Optional[str] = None
    urgent_guidance: Optional[str] = None
    matched_triggers: List[str] = Field(default_factory=list)
    helpline: Optional[str] = None
    note: Optional[str] = None
    sources: List[SourceItem] = Field(default_factory=list, description="Retrieved trusted health sources cited in the reply")
    conversation_id: Optional[str] = Field(default=None, description="Active conversation ID for authenticated sessions")
    error: Optional[str] = None

class ProfileUpdateRequest(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=100)

    @field_validator("display_name")
    @classmethod
    def validate_display_name(cls, v: str) -> str:
        if not isinstance(v, str) or not v.strip():
            raise ValueError("Display name cannot be empty or whitespace only")
        return v.strip()

# --- Endpoints ---

@app.get("/api/health", response_model=HealthResponse)
def get_health():
    return HealthResponse(
        status="ok",
        message="Anahitha backend is running smoothly",
    )

@app.post("/api/screen-emergency", response_model=EmergencyCheckResult)
def screen_emergency_endpoint(req: ScreenRequest):
    """
    Deterministic rule-based emergency screener.
    Runs offline without AI.
    """
    return detect_emergency(req.message)

@app.post("/api/chat", response_model=ChatResponse)
def chat_endpoint(req: ChatRequest, request: Request):
    """
    Main conversational endpoint for Dr. Anahitha.
    1. Runs rule-based emergency detection BEFORE rate-limit rejection, conversation processing,
       retrieval, or Gemini call. Ensures users in crisis or medical emergency receive immediate
       deterministic guidance (112 hotline) even if request quota is exhausted.
    2. Checks rate limit (configurable: guest default 20/min per IP, auth default 60/min per user).
    3. Resolves recent conversation context bounded by MAX_RECENT_TURNS.
    4. Retrieves top chunks using the latest user query.
    5. Calls Gemini with multi-turn context and retrieved medical excerpts.
    6. Returns friendly fallback on AI failure (never crashes).
    7. If user is authenticated, saves message history. If user is guest, stores nothing.
    """
    # Resolve authenticated user (returns None for guests)
    user = get_optional_user(request)
    user_id = user["id"] if user else None

    # 1. Safety screening: must run BEFORE rate-limit rejection, retrieval, or Gemini call.
    # Life safety takes priority: a user in an emergency must receive deterministic guidance
    # and hotline 112 instructions even if their rate limit quota is exhausted.
    emergency_result = detect_emergency(req.message)
    if emergency_result.is_emergency:
        reply_text = emergency_result.urgent_guidance or "These symptoms can be a sign of a serious emergency. Call 112 now."
        saved_conv_id = None
        if user:
            try:
                saved_conv_id = db.save_chat_message(
                    user_id=user["id"],
                    mode=req.mode,
                    user_content=req.message,
                    assistant_content=reply_text,
                    is_emergency=True,
                    conversation_id=req.conversation_id,
                )
            except PermissionError:
                logger.warning(
                    f"RLS Isolation: User {user['id']} does not own conversation {req.conversation_id}. Forking new conversation for emergency."
                )
                try:
                    saved_conv_id = db.save_chat_message(
                        user_id=user["id"],
                        mode=req.mode,
                        user_content=req.message,
                        assistant_content=reply_text,
                        is_emergency=True,
                        conversation_id=None,
                    )
                except Exception as inner_err:
                    logger.error(f"Failed to persist emergency message to forked conversation: {type(inner_err).__name__}")
                    saved_conv_id = None
            except Exception as db_err:
                logger.error(f"Emergency chat persistence failed: {type(db_err).__name__}")
                saved_conv_id = None

        return ChatResponse(
            reply=reply_text,
            emergency=True,
            category=emergency_result.category,
            urgent_guidance=emergency_result.urgent_guidance,
            matched_triggers=emergency_result.matched_triggers,
            helpline=emergency_result.helpline,
            note=emergency_result.note,
            sources=[],
            conversation_id=saved_conv_id or req.conversation_id,
        )

    # 2. Rate limiting (user ID for authenticated users, IP for guests; protects Gemini resources)
    rate_limiter.check_rate_limit(request, user_id=user_id, resource="chat")

    # 3. Resolve recent conversation history (bounded by MAX_RECENT_TURNS)
    # Guest sessions pass history via req.history (never stored in DB)
    # Authenticated sessions can load from DB by conversation_id or use req.history
    conversation_turns: List[Dict[str, str]] = []
    if req.history:
        for t in req.history:
            role_norm = "assistant" if t.role in ("assistant", "model") else "user"
            conversation_turns.append({"role": role_norm, "content": t.content})
    elif user and req.conversation_id:
        try:
            db_msgs = db.get_recent_conversation_messages(
                user_id=user["id"],
                conversation_id=req.conversation_id,
                limit=MAX_RECENT_TURNS,
            )
            for m in db_msgs:
                if not m.get("is_emergency"):
                    role_norm = "user" if m.get("sender") == "user" else "assistant"
                    conversation_turns.append({"role": role_norm, "content": m.get("content", "")})
        except Exception as e:
            logger.error(f"Failed to fetch conversation history: {type(e).__name__}")

    # Bound context by MAX_RECENT_TURNS
    bounded_history = conversation_turns[-MAX_RECENT_TURNS:] if conversation_turns else None

    # 4. Retrieval (post-emergency check): retrieve top chunks above similarity threshold
    # IMPORTANT: Uses the latest user message for retrieval; does not blindly concatenate full history
    retrieved_chunks = retrieve_knowledge(req.message)

    # 5. Call Gemini via official google-genai SDK with multi-turn context and retrieved medical excerpts
    reply_text, error_msg = generate_companion_reply(
        req.message,
        mode=req.mode,
        retrieved_chunks=retrieved_chunks,
        history=bounded_history,
    )

    # Extract distinct source citations to return to frontend
    response_sources: List[SourceItem] = []
    seen_urls = set()
    for chunk in retrieved_chunks:
        url = chunk.get("url", "")
        if url and url not in seen_urls:
            seen_urls.add(url)
            response_sources.append(
                SourceItem(
                    title=chunk.get("source_title", "Medical Source"),
                    url=url,
                    publisher=chunk.get("publisher", "MedlinePlus"),
                )
            )

    # 6. Save to history ONLY if logged in (guests store nothing)
    saved_conv_id = None
    if user:
        try:
            saved_conv_id = db.save_chat_message(
                user_id=user["id"],
                mode=req.mode,
                user_content=req.message,
                assistant_content=reply_text,
                is_emergency=False,
                conversation_id=req.conversation_id,
            )
        except PermissionError:
            logger.warning(
                f"RLS Isolation: User {user['id']} does not own conversation {req.conversation_id}. Forking new conversation."
            )
            try:
                saved_conv_id = db.save_chat_message(
                    user_id=user["id"],
                    mode=req.mode,
                    user_content=req.message,
                    assistant_content=reply_text,
                    is_emergency=False,
                    conversation_id=None,
                )
            except Exception as inner_err:
                logger.error(f"Failed to persist chat message to forked conversation: {type(inner_err).__name__}")
                saved_conv_id = None
        except Exception as db_err:
            logger.error(f"Chat persistence failed: {type(db_err).__name__}")
            saved_conv_id = None

    return ChatResponse(
        reply=reply_text,
        emergency=False,
        sources=response_sources,
        conversation_id=saved_conv_id or req.conversation_id,
        error=error_msg,
    )

@app.get("/api/chat/history")
def get_chat_history_endpoint(request: Request):
    """
    Retrieves saved conversation history for the authenticated user.
    Enforces Row Level Security (RLS) - returns only the authenticated user's rows.
    Requires a valid Firebase ID token (Bearer token).
    """
    user = get_required_user(request)
    try:
        conversations = db.get_user_chat_history(user["id"])
        return {"conversations": conversations}
    except Exception as e:
        logger.error(f"Failed to retrieve chat history: {type(e).__name__}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve chat history safely",
        )

@app.delete("/api/chat/conversations/{conversation_id}")
def delete_conversation_endpoint(conversation_id: str, request: Request):
    """
    Deletes a specific conversation and its messages.
    Enforces RLS: User can only delete their own conversation.
    """
    user = get_required_user(request)
    try:
        success = db.delete_conversation(user["id"], conversation_id)
    except Exception as e:
        logger.error(f"Failed to delete conversation: {type(e).__name__}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete conversation safely",
        )
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Conversation not found or unauthorized",
        )
    return {"status": "ok", "message": "Conversation deleted successfully"}

@app.delete("/api/user/data")
def delete_user_data_endpoint(request: Request):
    """
    Deletes all saved conversations, messages, and profile data for the authenticated user.
    """
    user = get_required_user(request)
    try:
        deleted_count = db.delete_user_data(user["id"])
        return {
            "status": "ok",
            "deleted_conversations": deleted_count,
            "message": "All user data deleted successfully",
        }
    except Exception as e:
        logger.error(f"Failed to delete user data: {type(e).__name__}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete user data safely",
        )

@app.get("/api/user/profile")
def get_user_profile_endpoint(request: Request):
    """
    Retrieves the authenticated user's profile.
    """
    user = get_required_user(request)
    try:
        return db.get_user_profile(user["id"], default_email=user.get("email", ""))
    except Exception as e:
        logger.error(f"Failed to retrieve user profile: {type(e).__name__}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve user profile safely",
        )

@app.put("/api/user/profile")
def update_user_profile_endpoint(req: ProfileUpdateRequest, request: Request):
    """
    Updates the authenticated user's profile display name.
    """
    user = get_required_user(request)
    try:
        return db.update_user_profile(user["id"], display_name=req.display_name)
    except Exception as e:
        logger.error(f"Failed to update user profile: {type(e).__name__}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update user profile safely",
        )
