-- Enable the pgvector extension to store and search embedding vectors
create extension if not exists vector;

-- Create document_chunks table
create table if not exists public.document_chunks (
    id bigserial primary key,
    content text not null,
    embedding vector(768) not null,
    source_title text not null,
    publisher text not null,
    url text not null,
    date_saved text not null,
    chunk_index int not null,
    chunk_hash text not null unique,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Index on url and chunk_index to prevent duplicate chunks
create unique index if not exists document_chunks_url_chunk_idx
    on public.document_chunks (url, chunk_index);

-- Vector similarity index using HNSW for high-speed cosine similarity search
create index if not exists document_chunks_embedding_hnsw_idx
    on public.document_chunks
    using hnsw (embedding vector_cosine_ops);

-- Enable Row Level Security (RLS)
alter table public.document_chunks enable row level security;

-- Policy: Anyone may read trusted document chunks
create policy "Anyone can read document chunks"
    on public.document_chunks
    for select
    using (true);

-- Writes are restricted: no insert/update/delete policy for anon or authenticated roles.
-- Only the service_role key (used by the ingestion script) can insert or modify chunks.

-- RPC match function for vector similarity search
create or replace function public.match_document_chunks (
    query_embedding vector(768),
    match_threshold float default 0.2,
    match_count int default 4
)
returns table (
    id bigint,
    content text,
    source_title text,
    publisher text,
    url text,
    date_saved text,
    similarity float
)
language sql stable
as $$
    select
        document_chunks.id,
        document_chunks.content,
        document_chunks.source_title,
        document_chunks.publisher,
        document_chunks.url,
        document_chunks.date_saved,
        1 - (document_chunks.embedding <=> query_embedding) as similarity
    from public.document_chunks
    where 1 - (document_chunks.embedding <=> query_embedding) > match_threshold
    order by document_chunks.embedding <=> query_embedding
    limit match_count;
$$;

