#!/usr/bin/env python3
"""
Ingestion script for ANAHITHA Knowledge Base.
1. Reads all documents from knowledge_base/documents/ and metadata from knowledge_base/sources.csv.
2. Chunks documents into ~500 word passages with 100 word overlap.
3. Computes 768-dimensional vector embeddings using free-tier gemini-embedding-001.
4. Stores chunks with full citation metadata (content, embedding, source_title, publisher, url, date_saved, chunk_index, chunk_hash).
5. Safe to run repeatedly without creating duplicate rows (enforces chunk_hash uniqueness).
6. Reads SUPABASE_SERVICE_ROLE_KEY and SUPABASE_URL from backend/.env ONLY for this one-time script.
   The web server NEVER reads or loads this key.
"""

import os
import csv
import json
import time
import math
import hashlib
from typing import List, Dict, Any
from dotenv import load_dotenv
from google import genai
from google.genai import types
import urllib.request
import urllib.error

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DOCS_DIR = os.path.join(BASE_DIR, "knowledge_base", "documents")
SOURCES_CSV = os.path.join(BASE_DIR, "knowledge_base", "sources.csv")
CHUNKS_CACHE_JSON = os.path.join(BASE_DIR, "knowledge_base", "chunks.json")
ENV_PATH = os.path.join(BASE_DIR, "backend", ".env")

load_dotenv(dotenv_path=ENV_PATH)

def normalize_l2(vec: List[float]) -> List[float]:
    """Applies L2 normalization to ensure unit vector for cosine distance."""
    norm = math.sqrt(sum(x * x for x in vec))
    if norm == 0.0:
        return vec
    return [x / norm for x in vec]

def chunk_text(text: str, chunk_size: int = 500, overlap: int = 100) -> List[str]:
    words = text.split()
    if not words:
        return []
    chunks = []
    start = 0
    while start < len(words):
        end = min(start + chunk_size, len(words))
        chunk = " ".join(words[start:end])
        chunks.append(chunk)
        if end >= len(words):
            break
        start += (chunk_size - overlap)
    return chunks

def make_chunk_hash(url: str, chunk_index: int, content: str) -> str:
    key = f"{url}::{chunk_index}::{content}"
    return hashlib.sha256(key.encode("utf-8")).hexdigest()

def load_sources_metadata() -> Dict[str, Dict[str, str]]:
    sources = {}
    if not os.path.exists(SOURCES_CSV):
        raise FileNotFoundError(f"Missing sources file at {SOURCES_CSV}")
    with open(SOURCES_CSV, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            sources[row["file"]] = row
    return sources

def main():
    print("=" * 80)
    print("ANAHITHA KNOWLEDGE INGESTION PIPELINE")
    print("=" * 80)

    # 1. Check Gemini API key
    gemini_api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not gemini_api_key:
        print("ERROR: GEMINI_API_KEY is not set in backend/.env")
        return

    # 2. Check Supabase credentials for ingestion
    supabase_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    service_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()

    if not supabase_url or not service_role_key:
        print("NOTE: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY not configured in backend/.env.")
        print("Chunks will be embedded and cached locally to knowledge_base/chunks.json.")
        has_supabase = False
    else:
        has_supabase = True
        print(f"Supabase target: {supabase_url} (service_role authenticated)")

    sources_meta = load_sources_metadata()
    print(f"Loaded metadata for {len(sources_meta)} trusted source documents.")

    client = genai.Client(api_key=gemini_api_key)

    total_docs = 0
    all_chunks: List[Dict[str, Any]] = []

    # 3. Process each document
    for filename, meta in sources_meta.items():
        doc_path = os.path.join(DOCS_DIR, filename)
        if not os.path.exists(doc_path):
            print(f"Warning: Document {filename} not found at {doc_path}, skipping.")
            continue

        with open(doc_path, "r", encoding="utf-8") as f:
            raw_text = f.read()

        total_docs += 1
        chunks = chunk_text(raw_text, chunk_size=500, overlap=100)

        for idx, chunk_content in enumerate(chunks):
            ch_hash = make_chunk_hash(meta["url"], idx, chunk_content)
            all_chunks.append({
                "source_title": meta["title"],
                "publisher": meta["publisher"],
                "url": meta["url"],
                "date_saved": meta["date_saved"],
                "chunk_index": idx,
                "chunk_hash": ch_hash,
                "content": chunk_content,
            })

    print(f"Prepared {len(all_chunks)} chunks across {total_docs} documents.")
    print("Generating 768-dimensional embeddings using gemini-embedding-001...")

    # 4. Generate embeddings with rate-limit respect
    embedded_chunks = []
    batch_size = 5
    for i in range(0, len(all_chunks), batch_size):
        batch = all_chunks[i:i + batch_size]
        for item in batch:
            try:
                res = client.models.embed_content(
                    model="gemini-embedding-001",
                    contents=item["content"],
                    config=types.EmbedContentConfig(output_dimensionality=768),
                )
                vec = res.embeddings[0].values
                item["embedding"] = normalize_l2(vec)
                embedded_chunks.append(item)
            except Exception as e:
                print(f"Embedding error on chunk {item['chunk_hash'][:8]}: {e}")
                time.sleep(2.0)
                # Retry once
                try:
                    res = client.models.embed_content(
                        model="gemini-embedding-001",
                        contents=item["content"],
                        config=types.EmbedContentConfig(output_dimensionality=768),
                    )
                    item["embedding"] = normalize_l2(res.embeddings[0].values)
                    embedded_chunks.append(item)
                except Exception as retry_err:
                    print(f"Retry failed for chunk: {retry_err}")

            time.sleep(0.5)

        print(f"Embedded {len(embedded_chunks)}/{len(all_chunks)} chunks...")
        time.sleep(0.5)

    # 5. Save local cache (safe and offline fallback for all environments)
    with open(CHUNKS_CACHE_JSON, "w", encoding="utf-8") as f:
        json.dump(embedded_chunks, f, indent=2)
    print(f"Cached {len(embedded_chunks)} embedded chunks to {CHUNKS_CACHE_JSON}")

    # 6. Upload to Supabase if credentials are present
    supabase_stored_count = 0
    if has_supabase:
        print("Uploading chunks to Supabase document_chunks table (upserting on chunk_hash)...")
        rest_url = f"{supabase_url}/rest/v1/document_chunks?on_conflict=chunk_hash"
        headers = {
            "apikey": service_role_key,
            "Authorization": f"Bearer {service_role_key}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates",
        }

        # Send in batches of 10
        for i in range(0, len(embedded_chunks), 10):
            batch = embedded_chunks[i:i + 10]
            data = json.dumps(batch).encode("utf-8")
            req = urllib.request.Request(rest_url, data=data, headers=headers, method="POST")
            try:
                with urllib.request.urlopen(req, timeout=30) as resp:
                    if resp.status in (200, 201):
                        supabase_stored_count += len(batch)
            except urllib.error.HTTPError as e:
                body = e.read().decode("utf-8", errors="ignore")
                print(f"Supabase insertion warning (HTTP {e.code}): {body[:200]}")
            except Exception as e:
                print(f"Supabase connection warning: {e}")

    print("\n" + "=" * 80)
    print("INGESTION SUMMARY")
    print(f"Documents processed: {total_docs}")
    print(f"Total chunks embedded: {len(embedded_chunks)}")
    if has_supabase:
        print(f"Chunks synced to Supabase: {supabase_stored_count}")
    print("Pipeline completed.")
    print("=" * 80)

if __name__ == "__main__":
    main()

