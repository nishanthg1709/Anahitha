-- Supabase SQL Migration 2: Vector Extension and Knowledge Base Document Chunks
-- Supports 768-dimensional embeddings for Gemini (gemini-embedding-001)
-- Enforces uniqueness, fast HNSW vector cosine indexing, and vector similarity search RPC.

-- 1. Enable the pgvector extension to store and search embedding vectors
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Create document_chunks table
CREATE TABLE IF NOT EXISTS public.document_chunks (
    id BIGSERIAL PRIMARY KEY,
    content TEXT NOT NULL,
    embedding vector(768) NOT NULL,
    source_title TEXT NOT NULL,
    publisher TEXT NOT NULL,
    url TEXT NOT NULL,
    date_saved TEXT NOT NULL,
    chunk_index INT NOT NULL,
    chunk_hash TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. Uniqueness and Vector Similarity Indexes
-- Index on url and chunk_index to prevent duplicate passages from the same source
CREATE UNIQUE INDEX IF NOT EXISTS document_chunks_url_chunk_idx
    ON public.document_chunks (url, chunk_index);

-- Vector similarity index using HNSW for high-speed cosine distance similarity search
CREATE INDEX IF NOT EXISTS document_chunks_embedding_hnsw_idx
    ON public.document_chunks
    USING hnsw (embedding vector_cosine_ops);

-- 4. Row Level Security (RLS)
ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone (anon or authenticated) may read verified public medical reference chunks
-- Idempotent: drop policy first if re-running migration
DROP POLICY IF EXISTS "Anyone can read document chunks" ON public.document_chunks;
CREATE POLICY "Anyone can read document chunks"
    ON public.document_chunks
    FOR SELECT
    USING (true);

-- Writes (INSERT, UPDATE, DELETE) are restricted:
-- No write policies for public anon or authenticated roles.
-- Writes are performed exclusively by the offline ingestion pipeline (backend/scripts/ingest.py)
-- using the privileged service_role key.

-- 5. RPC match function for vector similarity search
CREATE OR REPLACE FUNCTION public.match_document_chunks (
    query_embedding vector(768),
    match_threshold FLOAT DEFAULT 0.2,
    match_count INT DEFAULT 4
)
RETURNS TABLE (
    id BIGINT,
    content TEXT,
    source_title TEXT,
    publisher TEXT,
    url TEXT,
    date_saved TEXT,
    similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
    SELECT
        document_chunks.id,
        document_chunks.content,
        document_chunks.source_title,
        document_chunks.publisher,
        document_chunks.url,
        document_chunks.date_saved,
        1 - (document_chunks.embedding <=> query_embedding) AS similarity
    FROM public.document_chunks
    WHERE 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
    ORDER BY document_chunks.embedding <=> query_embedding
    LIMIT match_count;
$$;
