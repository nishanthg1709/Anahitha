import os
import json
import threading
import httpx
import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient

from main import app
from app.retrieval import (
    normalize_l2,
    dot_product,
    embed_query,
    retrieve_knowledge,
    _query_supabase_rpc,
    _query_local_chunks_cache,
    get_local_chunks,
    clear_chunks_cache,
)
from app.chat_service import build_system_instruction

client = TestClient(app)

@pytest.fixture(autouse=True)
def reset_retrieval_cache():
    """Ensure in-memory chunk cache is clean before and after each test."""
    clear_chunks_cache()
    yield
    clear_chunks_cache()

# 1. Math & Normalization Tests

def test_normalize_l2_basic():
    vec = [3.0, 4.0]
    norm_vec = normalize_l2(vec)
    assert pytest.approx(norm_vec[0]) == 0.6
    assert pytest.approx(norm_vec[1]) == 0.8
    # Norm of normalized vector is 1.0
    assert pytest.approx(sum(x * x for x in norm_vec)) == 1.0

def test_normalize_l2_zero_vector():
    zero_vec = [0.0, 0.0, 0.0]
    result = normalize_l2(zero_vec)
    assert result == zero_vec

def test_dot_product():
    a = [1.0, 0.0]
    b = [0.0, 1.0]
    assert dot_product(a, b) == 0.0  # Orthogonal

    c = [0.6, 0.8]
    assert pytest.approx(dot_product(c, c)) == 1.0  # Unit dot unit = 1

# 2. Query Embedding Unit Test (Mocked)

@patch("app.retrieval.genai.Client")
def test_embed_query_mocked(mock_client_cls):
    mock_client = MagicMock()
    mock_client_cls.return_value = mock_client

    mock_res = MagicMock()
    # Mock a 768-dimensional vector
    mock_values = [0.1] * 768
    mock_res.embeddings = [MagicMock(values=mock_values)]
    mock_client.models.embed_content.return_value = mock_res

    res_vec = embed_query("How much water should I drink?", api_key="dummy-key")
    assert len(res_vec) == 768
    assert pytest.approx(sum(x * x for x in res_vec)) == 1.0

# 3. Retrieval Formatting and Thresholding Tests

def test_retrieval_thresholding_and_ranking():
    # Synthetic query vector of dimension 4
    q_vec = [1.0, 0.0, 0.0, 0.0]

    # Mock chunk data
    mock_chunks = [
        {
            "content": "Low similarity chunk",
            "source_title": "Unrelated Topic",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/unrelated.html",
            "date_saved": "2026-11-09",
            "embedding": [0.2, 0.8, 0.0, 0.0],  # Dot with q = 0.2
        },
        {
            "content": "High similarity chunk",
            "source_title": "Healthy Sleep",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/healthysleep.html",
            "date_saved": "2026-11-09",
            "embedding": [0.95, 0.05, 0.0, 0.0],  # Dot with q = 0.95
        },
        {
            "content": "Moderate similarity chunk",
            "source_title": "Rest and Fatigue",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/rest.html",
            "date_saved": "2026-11-09",
            "embedding": [0.65, 0.25, 0.0, 0.0],  # Dot with q = 0.65
        },
        {
            "content": "Borderline chunk below threshold",
            "source_title": "General Health",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/general.html",
            "date_saved": "2026-11-09",
            "embedding": [0.45, 0.55, 0.0, 0.0],  # Dot with q = 0.45
        },
    ]

    with patch("builtins.open", MagicMock()):
        with patch("json.load", return_value=mock_chunks):
            # Threshold = 0.52: only chunks with score >= 0.52 should be returned
            results = _query_local_chunks_cache(q_vec, threshold=0.52, top_k=4)

            assert len(results) == 2
            # Check descending order
            assert results[0]["source_title"] == "Healthy Sleep"
            assert results[0]["similarity"] == 0.95
            assert results[1]["source_title"] == "Rest and Fatigue"
            assert results[1]["similarity"] == 0.65
            # Formatted correctly
            assert "content" in results[0]
            assert "url" in results[0]
            assert "publisher" in results[0]

# 4. In-Memory Chunk Caching Tests

def test_cache_loads_chunks_from_disk_and_subsequent_calls_reuse_cache():
    mock_data = [
        {
            "content": "Sample cached medical chunk",
            "source_title": "Test Title",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/sample.html",
            "embedding": [0.1] * 768,
        }
    ]
    with patch("os.path.exists", return_value=True):
        with patch("builtins.open", MagicMock()):
            with patch("json.load", return_value=mock_data) as mock_json_load:
                # First call loads from disk
                chunks1 = get_local_chunks()
                assert len(chunks1) == 1
                assert chunks1[0]["source_title"] == "Test Title"
                assert mock_json_load.call_count == 1

                # Second call reuses in-memory cache without calling json.load again
                chunks2 = get_local_chunks()
                assert len(chunks2) == 1
                assert mock_json_load.call_count == 1

def test_cache_invalidation_allows_reloading():
    mock_data = [{"content": "Data", "source_title": "Title", "publisher": "P", "url": "U", "embedding": [0.1] * 768}]
    with patch("os.path.exists", return_value=True):
        with patch("builtins.open", MagicMock()):
            with patch("json.load", return_value=mock_data) as mock_json_load:
                get_local_chunks()
                assert mock_json_load.call_count == 1

                # Invalidate cache
                clear_chunks_cache()

                # Subsequent call must reload from disk
                get_local_chunks()
                assert mock_json_load.call_count == 2

def test_cache_missing_file_handled_safely():
    with patch("os.path.exists", return_value=False):
        chunks = get_local_chunks()
        assert chunks == []

def test_cache_malformed_json_handled_safely():
    with patch("os.path.exists", return_value=True):
        with patch("builtins.open", MagicMock()):
            with patch("json.load", side_effect=json.JSONDecodeError("Invalid JSON", "doc", 0)):
                chunks = get_local_chunks()
                assert chunks == []

def test_cache_unexpected_io_error_handled_safely():
    with patch("os.path.exists", return_value=True):
        with patch("builtins.open", side_effect=PermissionError("Permission denied")):
            chunks = get_local_chunks()
            assert chunks == []

def test_cache_concurrent_calls_thread_safe():
    mock_data = [
        {
            "content": "Concurrent data",
            "source_title": "Concurrent",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/concurrent.html",
            "embedding": [0.1] * 768,
        }
    ]
    load_count = 0

    def slow_json_load(*args, **kwargs):
        nonlocal load_count
        load_count += 1
        import time
        time.sleep(0.01)
        return mock_data

    with patch("os.path.exists", return_value=True):
        with patch("builtins.open", MagicMock()):
            with patch("json.load", side_effect=slow_json_load):
                results = []
                threads = []

                def worker():
                    chunks = get_local_chunks()
                    results.append(len(chunks))

                for _ in range(10):
                    t = threading.Thread(target=worker)
                    threads.append(t)
                    t.start()

                for t in threads:
                    t.join()

                assert len(results) == 10
                assert all(r == 1 for r in results)
                # Ensure json.load was called exactly once across all 10 concurrent threads
                assert load_count == 1

# 5. Supabase RPC Retrieval Tests via httpx

def test_supabase_rpc_success_via_httpx():
    mock_rpc_data = [
        {
            "content": "Supabase chunk",
            "source_title": "Supabase Source",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/supabase.html",
            "similarity": 0.88,
        }
    ]
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = mock_rpc_data

    mock_client = MagicMock()
    mock_client.post.return_value = mock_resp
    mock_client.__enter__.return_value = mock_client
    mock_client.__exit__.return_value = None

    with patch.dict(os.environ, {"SUPABASE_URL": "https://test.supabase.co", "SUPABASE_ANON_KEY": "test-key"}):
        with patch("httpx.Client", return_value=mock_client):
            results = _query_supabase_rpc([0.1] * 768)
            assert results == mock_rpc_data
            mock_client.post.assert_called_once()
            call_kwargs = mock_client.post.call_args.kwargs
            assert call_kwargs["json"]["match_threshold"] == 0.52
            assert call_kwargs["json"]["match_count"] == 4
            assert call_kwargs["headers"]["apikey"] == "test-key"

def test_supabase_rpc_http_failure_falls_back():
    mock_resp = MagicMock()
    mock_resp.status_code = 500

    mock_client = MagicMock()
    mock_client.post.return_value = mock_resp
    mock_client.__enter__.return_value = mock_client
    mock_client.__exit__.return_value = None

    with patch.dict(os.environ, {"SUPABASE_URL": "https://test.supabase.co", "SUPABASE_ANON_KEY": "test-key"}):
        with patch("httpx.Client", return_value=mock_client):
            results = _query_supabase_rpc([0.1] * 768)
            assert results is None

def test_supabase_rpc_timeout_or_connection_error_falls_back():
    mock_client = MagicMock()
    mock_client.post.side_effect = httpx.ConnectTimeout("Connection timed out")
    mock_client.__enter__.return_value = mock_client
    mock_client.__exit__.return_value = None

    with patch.dict(os.environ, {"SUPABASE_URL": "https://test.supabase.co", "SUPABASE_ANON_KEY": "test-key"}):
        with patch("httpx.Client", return_value=mock_client):
            results = _query_supabase_rpc([0.1] * 768)
            assert results is None

# 6. Prompt Injection & Formatting

def test_build_system_instruction_with_retrieved_chunks():
    chunks = [
        {
            "source_title": "Fluid and Electrolyte Balance",
            "publisher": "MedlinePlus",
            "content": "Electrolytes help balance the amount of water in your body.",
        }
    ]
    prompt = build_system_instruction(mode="guidance", retrieved_chunks=chunks)
    assert "Dr. Anahitha" in prompt
    assert "TRUSTED MEDICAL KNOWLEDGE CONTEXT" in prompt
    assert "SOURCE: Fluid and Electrolyte Balance (MedlinePlus)" in prompt
    assert "Electrolytes help balance the amount of water in your body." in prompt
    assert "Never invent sources" in prompt

# 7. Integration: Emergency Bypasses Retrieval Entirely

@patch("main.retrieve_knowledge")
@patch("main.generate_companion_reply")
def test_emergency_bypasses_retrieval_and_gemini(mock_gemini, mock_retrieve):
    # Acute emergency message
    emergency_payload = {
        "message": "I am having severe crushing chest pain and cannot breathe",
        "mode": "chat",
    }
    resp = client.post("/api/chat", json=emergency_payload)
    assert resp.status_code == 200
    data = resp.json()

    assert data["emergency"] is True
    assert "Call 112" in data["reply"]
    assert data["sources"] == []

    # Verification: retrieval and Gemini were NEVER called
    mock_retrieve.assert_not_called()
    mock_gemini.assert_not_called()

# 8. Integration: Normal Chat Retrieves Chunks and Returns Sources

@patch("main.retrieve_knowledge")
@patch("main.generate_companion_reply")
def test_normal_chat_retrieves_chunks_and_returns_sources(mock_gemini, mock_retrieve):
    mock_retrieve.return_value = [
        {
            "source_title": "Healthy Sleep",
            "publisher": "MedlinePlus",
            "url": "https://medlineplus.gov/healthysleep.html",
            "content": "Adults need 7-9 hours of sleep per night.",
            "similarity": 0.75,
        }
    ]
    mock_gemini.return_value = (
        "According to MedlinePlus, adults need 7 to 9 hours of sleep each night.",
        None,
    )

    resp = client.post("/api/chat", json={"message": "How much sleep do adults need?", "mode": "wellness"})
    assert resp.status_code == 200
    data = resp.json()

    assert data["emergency"] is False
    assert "7 to 9 hours" in data["reply"]
    assert len(data["sources"]) == 1
    assert data["sources"][0]["title"] == "Healthy Sleep"
    assert data["sources"][0]["url"] == "https://medlineplus.gov/healthysleep.html"
    assert data["sources"][0]["publisher"] == "MedlinePlus"

    # Verify retrieval was invoked with the user message
    mock_retrieve.assert_called_once_with("How much sleep do adults need?")
