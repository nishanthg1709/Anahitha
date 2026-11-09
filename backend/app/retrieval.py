import os
import json
import math
import logging
from typing import List, Dict, Any, Optional
import urllib.request
import urllib.error
from dotenv import load_dotenv
from google import genai
from google.genai import types

from app.config import get_gemini_api_key

logger = logging.getLogger("anahitha.retrieval")

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CHUNKS_CACHE_JSON = os.path.join(BASE_DIR, "knowledge_base", "chunks.json")
DEFAULT_THRESHOLD = 0.52
DEFAULT_TOP_K = 4

def normalize_l2(vec: List[float]) -> List[float]:
    """Applies L2 normalization so dot product equals cosine similarity."""
    if not isinstance(vec, (list, tuple)):
        return []
    try:
        float_vec = [float(x) for x in vec]
        norm = math.sqrt(sum(x * x for x in float_vec))
        if norm == 0.0:
            return float_vec
        return [x / norm for x in float_vec]
    except (TypeError, ValueError):
        return []

def dot_product(vec_a: List[float], vec_b: List[float]) -> float:
    try:
        return sum(float(a) * float(b) for a, b in zip(vec_a, vec_b))
    except (TypeError, ValueError):
        return 0.0

def embed_query(query: str, api_key: Optional[str] = None) -> List[float]:
    """
    Computes a 768-dimensional L2-normalized embedding vector for a query
    using gemini-embedding-001.
    """
    key = api_key or get_gemini_api_key()
    if not key:
        logger.warning("Retrieval skipped: GEMINI_API_KEY is not configured")
        return []

    try:
        http_opts = types.HttpOptions(timeout=8000, retry_options=types.HttpRetryOptions(attempts=1))
        client = genai.Client(api_key=key, http_options=http_opts)
        res = client.models.embed_content(
            model="gemini-embedding-001",
            contents=query,
            config=types.EmbedContentConfig(output_dimensionality=768),
        )
        values = getattr(res.embeddings[0], "values", None)
        if not isinstance(values, (list, tuple)):
            return []
        return normalize_l2(values)
    except Exception as e:
        logger.error(f"Failed to embed query: {type(e).__name__}")
        return []

def _query_supabase_rpc(
    query_vec: List[float],
    threshold: float = DEFAULT_THRESHOLD,
    top_k: int = DEFAULT_TOP_K,
) -> Optional[List[Dict[str, Any]]]:
    """
    Queries Supabase RPC match_document_chunks if configured.
    Returns None if Supabase is unavailable or returns an error.
    """
    if not query_vec or not isinstance(query_vec, list) or not all(isinstance(x, (int, float)) for x in query_vec):
        return None
    supabase_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    # Anon key or service key for reading document_chunks
    supabase_key = os.getenv("SUPABASE_ANON_KEY", "").strip() or os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not supabase_url or not supabase_key:
        return None

    rpc_url = f"{supabase_url}/rest/v1/rpc/match_document_chunks"
    headers = {
        "apikey": supabase_key,
        "Authorization": f"Bearer {supabase_key}",
        "Content-Type": "application/json",
    }
    body = json.dumps({
        "query_embedding": query_vec,
        "match_threshold": threshold,
        "match_count": top_k,
    }).encode("utf-8")

    try:
        req = urllib.request.Request(rpc_url, data=body, headers=headers, method="POST")
        with urllib.request.urlopen(req, timeout=5) as resp:
            if resp.status == 200:
                data = json.loads(resp.read().decode("utf-8"))
                return data
    except Exception as e:
        logger.debug(f"Supabase RPC match unavailable, using local cache: {type(e).__name__}")
        return None
    return None

def _query_local_chunks_cache(
    query_vec: List[float],
    threshold: float = DEFAULT_THRESHOLD,
    top_k: int = DEFAULT_TOP_K,
) -> List[Dict[str, Any]]:
    """
    Searches knowledge_base/chunks.json via exact cosine similarity.
    High-performance, local, and completely offline fallback.
    """
    if not os.path.exists(CHUNKS_CACHE_JSON):
        logger.warning(f"Local chunks cache not found at {CHUNKS_CACHE_JSON}")
        return []

    try:
        with open(CHUNKS_CACHE_JSON, "r", encoding="utf-8") as f:
            chunks = json.load(f)
    except Exception as e:
        logger.error(f"Failed to read chunks cache: {e}")
        return []

    scored_chunks = []
    for chunk in chunks:
        ch_embedding = chunk.get("embedding")
        if not ch_embedding or len(ch_embedding) != len(query_vec):
            continue
        sim = dot_product(query_vec, ch_embedding)
        if sim >= threshold:
            scored_chunks.append({
                "content": chunk.get("content", ""),
                "source_title": chunk.get("source_title", "Medical Reference"),
                "publisher": chunk.get("publisher", "MedlinePlus"),
                "url": chunk.get("url", ""),
                "date_saved": chunk.get("date_saved", ""),
                "similarity": round(sim, 4),
            })

    # Sort descending by similarity
    scored_chunks.sort(key=lambda x: x["similarity"], reverse=True)
    return scored_chunks[:top_k]

def retrieve_knowledge(
    query: str,
    threshold: float = DEFAULT_THRESHOLD,
    top_k: int = DEFAULT_TOP_K,
    api_key: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """
    Public entry point for chat-time RAG retrieval:
    1. Embed query with gemini-embedding-001 (768d, L2 normalized).
    2. Try Supabase RPC match_document_chunks.
    3. If Supabase is unavailable, fall back to exact cosine search over cached chunks.
    4. Enforce similarity threshold; return top matching chunks with citation metadata.
    """
    if not query or not query.strip():
        return []

    query_vec = embed_query(query.strip(), api_key=api_key)
    if not query_vec:
        return []

    # 1. Try Supabase
    rpc_results = _query_supabase_rpc(query_vec, threshold=threshold, top_k=top_k)
    if rpc_results is not None and len(rpc_results) > 0:
        logger.info(f"Retrieved {len(rpc_results)} chunks from Supabase RPC")
        return rpc_results

    # 2. Fall back to local chunks cache
    cached_results = _query_local_chunks_cache(query_vec, threshold=threshold, top_k=top_k)
    logger.info(f"Retrieved {len(cached_results)} chunks from knowledge base cache (threshold={threshold})")
    return cached_results
