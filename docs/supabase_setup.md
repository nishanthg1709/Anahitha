# ANAHITHA — Supabase Database Architecture & Operator Setup Package

This document is the complete operator guide for preparing, executing, and verifying the Supabase PostgreSQL database foundation for the ANAHITHA Healthcare AI platform.

---

## 1. Architecture Overview

ANAHITHA adopts a **backend-mediated persistence architecture** designed for high security, zero frontend secret leakage, and clean separation between authentication and data storage:

```
[ Frontend Client ]
       │
       ├── 1. Authentication (Firebase Auth) ──> Issues Firebase ID Token (UID)
       │
       └── 2. API Requests ──> [ FastAPI Backend (Python) ]
                                      │
                                      ├── Verify Token & Extract UID
                                      ├── Strict User Ownership Check
                                      │
                                      └── [ Supabase Cloud ]
                                            ├── PostgreSQL Tables (service_role)
                                            │     ├── profiles
                                            │     ├── conversations
                                            │     └── messages
                                            └── pgvector Extension
                                                  ├── document_chunks
                                                  └── match_document_chunks() RPC
```

1. **Authentication:** User identity is verified on the FastAPI backend from client bearer tokens.
2. **Private Data Access:** The frontend **never connects directly** to private tables (`profiles`, `conversations`, `messages`). All private database read/write operations pass through FastAPI endpoints that enforce user authorization.
3. **Database Connection:** The backend communicates with Supabase using server-side credentials (`SUPABASE_SERVICE_ROLE_KEY`).
4. **Public Reference Data:** Knowledge base chunks (`document_chunks`) are public medical references and can be read by any role.

---

## 2. Tables and Relationships

### `public.profiles`
Stores user profile information, keyed by the Firebase UID.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `TEXT` | `PRIMARY KEY` | Firebase UID (alphanumeric string) |
| `email` | `TEXT` | Nullable | User email address |
| `display_name` | `TEXT` | Nullable | User display name |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, Default UTC now | Profile creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, Default UTC now | Profile last updated timestamp |

### `public.conversations`
Stores conversation threads owned by an authenticated user.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY`, Default `gen_random_uuid()` | Unique conversation identifier |
| `user_id` | `TEXT` | `NOT NULL`, `REFERENCES profiles(id) ON DELETE CASCADE` | Owner Firebase UID |
| `title` | `TEXT` | `NOT NULL`, Default `'Health Conversation'` | Conversation title |
| `mode` | `TEXT` | `NOT NULL`, Default `'chat'` | Conversation mode (`chat` or `wellness`) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, Default UTC now | Creation timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL`, Default UTC now | Last updated timestamp |

### `public.messages`
Stores individual chat messages in a conversation.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY`, Default `gen_random_uuid()` | Unique message identifier |
| `conversation_id` | `UUID` | `NOT NULL`, `REFERENCES conversations(id) ON DELETE CASCADE` | Associated conversation |
| `user_id` | `TEXT` | `NOT NULL`, `REFERENCES profiles(id) ON DELETE CASCADE` | Owner Firebase UID |
| `sender` | `TEXT` | `NOT NULL`, `CHECK (sender IN ('user', 'anahitha'))` | Message author |
| `content` | `TEXT` | `NOT NULL` | Message text content |
| `mode` | `TEXT` | `NOT NULL`, Default `'chat'` | Interaction mode |
| `is_emergency` | `BOOLEAN` | `NOT NULL`, Default `FALSE` | Emergency flag |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, Default UTC now | Message timestamp |

### `public.document_chunks`
Stores MedlinePlus healthcare knowledge chunks and their vector embeddings.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `BIGSERIAL` | `PRIMARY KEY` | Auto-incrementing identifier |
| `content` | `TEXT` | `NOT NULL` | Chunk textual content (~500 words) |
| `embedding` | `vector(768)` | `NOT NULL` | 768-dimensional L2-normalized embedding |
| `source_title` | `TEXT` | `NOT NULL` | Medical document title |
| `publisher` | `TEXT` | `NOT NULL` | Publisher name (e.g. MedlinePlus) |
| `url` | `TEXT` | `NOT NULL` | Trusted reference URL |
| `date_saved` | `TEXT` | `NOT NULL` | Ingestion date string |
| `chunk_index` | `INT` | `NOT NULL` | Sequential chunk index within source |
| `chunk_hash` | `TEXT` | `NOT NULL`, `UNIQUE` | SHA-256 deduplication hash |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, Default UTC now | Creation timestamp |

---

## 3. Row Level Security (RLS) Strategy & Security Model

### Difference Between PostgreSQL GRANT Privileges and Row Level Security
A robust PostgreSQL security architecture operates in two distinct, sequential evaluation layers:

1. **Layer 1 — PostgreSQL GRANT Privileges (Object-Level Authorization):**
   - Controls whether a PostgreSQL role (`anon`, `authenticated`, `service_role`) has basic permission to execute SQL commands (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) on a specific table, or `EXECUTE` on a routine.
   - If a role lacks a table-level `SELECT` grant, queries are blocked immediately at the database level with `permission denied for table ...`.
   - In Supabase, default schema privileges often grant table-level CRUD permissions on the `public` schema to `anon` and `authenticated`. **Therefore, SQL GRANT privileges alone do not guarantee row privacy.**

2. **Layer 2 — Row Level Security Policies (Row-Level Filtering):**
   - Once a role passes Layer 1 (has table-level grant), PostgreSQL evaluates active RLS policies for that role and command.
   - When RLS is **enabled** on a table:
     - If **no policies** exist for a role, PostgreSQL enforces **DEFAULT DENY**. All queries from that role return zero rows (`SELECT`) or affect zero rows (`INSERT`/`UPDATE`/`DELETE`).
     - If policies exist, the `USING` and `WITH CHECK` clauses restrict exactly which rows that role can see or mutate.
   - **Service Role Bypass:** Roles with the `BYPASSRLS` attribute (such as Supabase's `service_role`) bypass all RLS policies completely.

---

### Table-Level Access Matrix & Defense-in-Depth Breakdown

| Table / Object | Role | SQL GRANT Privileges | RLS Status & Policies | Effective Application Access |
|---|---|---|---|---|
| **`public.profiles`** (Private) | `anon` / `authenticated` | Standard Supabase table grants | RLS ENABLED, **ZERO policies** | **BLOCKED (Default Deny)** — Cannot read or write user profiles directly. |
| | `service_role` (Backend) | ALL PRIVILEGES | Bypasses RLS (`BYPASSRLS = true`) | **FULL CRUD** — Mediated by FastAPI backend; backend validates user identity. |
| **`public.conversations`** (Private) | `anon` / `authenticated` | Standard Supabase table grants | RLS ENABLED, **ZERO policies** | **BLOCKED (Default Deny)** — Cannot read, create, or delete conversation threads. |
| | `service_role` (Backend) | ALL PRIVILEGES | Bypasses RLS (`BYPASSRLS = true`) | **FULL CRUD** — Mediated by FastAPI backend; strictly filters by `user_id == authenticated_uid`. |
| **`public.messages`** (Private) | `anon` / `authenticated` | Standard Supabase table grants | RLS ENABLED, **ZERO policies** | **BLOCKED (Default Deny)** — Cannot read or inject chat messages. |
| | `service_role` (Backend) | ALL PRIVILEGES | Bypasses RLS (`BYPASSRLS = true`) | **FULL CRUD** — Mediated by FastAPI backend; multi-row batch insert & cascade purge. |
| **`public.document_chunks`** (Public Knowledge) | `anon` / `authenticated` | `SELECT` | RLS ENABLED, Policy: `"Anyone can read document chunks" FOR SELECT USING (true)` | **READ-ONLY** — Can retrieve medical citation chunks for RAG. Cannot insert, update, or delete. |
| | `service_role` (Ingestion) | ALL PRIVILEGES | Bypasses RLS (`BYPASSRLS = true`) | **FULL CRUD** — Used exclusively by offline ingestion pipeline (`scripts/ingest.py`). |
| **`match_document_chunks()`** (RPC) | `anon` / `authenticated` | `EXECUTE` | Defined as `STABLE` function | **EXECUTABLE** — Can run vector cosine similarity queries for RAG context retrieval. |
| | `service_role` | `EXECUTE` | Defined as `STABLE` function | **EXECUTABLE** — Full execution capability. |

---

### Backend Service-Role Access Model & Zero Client Secret Leakage

1. **Why `service_role` Must Only Exist on the Backend:**
   - The `SUPABASE_SERVICE_ROLE_KEY` carries the `BYPASSRLS` permission in Postgres.
   - If exposed to client browsers or bundled in frontend bundles, any user could query or delete other users' confidential medical chats directly via PostgREST.
   - Hence, `SUPABASE_SERVICE_ROLE_KEY` resides strictly in server-side configuration (`backend/.env` / cloud container environment). It is never returned in API payloads, never used in Vite frontend code, and never checked into version control.

2. **Mandatory Backend Application-Layer Authorization:**
   - Because `service_role` bypasses PostgreSQL RLS, the FastAPI application layer is the authoritative security boundary for private data.
   - Every database operation in `backend/app/database.py`:
     - Verifies user authentication before querying.
     - Enforces ownership filters (`user_id == authenticated_user_id`) on every query, update, and deletion.
     - Prevents cross-user data leakage and blocks guest users from persisting data.

3. **Knowledge-Base Retrieval Flow:**
   - Unlike chat history, MedlinePlus medical reference chunks in `document_chunks` contain no confidential or personal patient information.
   - Both `anon` and `authenticated` roles are intentionally granted `SELECT` access and `EXECUTE` access on `match_document_chunks` so retrieval can function efficiently either via backend query or direct client search if required.
   - Modifications (chunk updates and upserts) are strictly limited to `service_role` during the ingestion run.

---

## 4. Firebase UID Compatibility

- **No `auth.users` Foreign Keys:** In Supabase Auth, user IDs are UUIDs stored in Supabase's internal `auth.users` table. In Firebase Auth, user IDs are 28-character alphanumeric strings. The schema uses `TEXT` for all user ID fields (`profiles.id`, `conversations.user_id`, `messages.user_id`), making it 100% compatible with Firebase UIDs.
- **No Supabase Auth Triggers:** Auto-creation triggers on `auth.users` are removed. User profile initialization is handled automatically by the backend upon first authenticated connection.
- **No `auth.uid()` Dependency:** RLS policies do not rely on Supabase's internal `auth.uid()` function.

### Future Firebase Integration Notes
When transitioning authentication fully to Firebase Authentication (Phase 4):
1. **Frontend Integration:** The React frontend will authenticate users with Firebase SDK (Google, Email/Password, or Phone OTP), obtaining a Firebase ID token.
2. **API Bearer Tokens:** The frontend sends the Firebase ID token in the `Authorization: Bearer <token>` header to the FastAPI backend.
3. **Backend Token Verification:** FastAPI validates the token using the Firebase Admin SDK and extracts `token["uid"]`.
4. **Data Isolation:** All database calls use this extracted UID as `user_id`. Because the database schema utilizes `TEXT` for all `user_id` columns, no database migration or schema alteration is needed when Firebase Authentication is plugged in.
5. **Decoupled Architecture:** Supabase functions purely as a robust PostgreSQL and vector database engine, completely decoupled from Supabase's proprietary auth tables.

---

## 5. Required Supabase Extensions

- **`vector` (pgvector):** Required to store 768-dimensional embeddings and perform cosine distance similarity calculations.
  - Enabled via: `CREATE EXTENSION IF NOT EXISTS vector;`

---

## 6. RPC Function Description

### `public.match_document_chunks`
Performs vector similarity search over embedded document chunks.

- **Parameters:**
  - `query_embedding vector(768)`: L2-normalized 768-dimensional query embedding vector.
  - `match_threshold float` (default `0.2`): Minimum similarity cutoff.
  - `match_count int` (default `4`): Maximum number of top chunks to return.
- **Return Columns:**
  - `id BIGINT`
  - `content TEXT`
  - `source_title TEXT`
  - `publisher TEXT`
  - `url TEXT`
  - `date_saved TEXT`
  - `similarity FLOAT`: Computed as `1 - (document_chunks.embedding <=> query_embedding)`.
- **Index Used:** HNSW vector index (`document_chunks_embedding_hnsw_idx`) using `vector_cosine_ops`.

---

## 7. Migration Execution Order & Database Setup Steps for a Future Operator

### Migration Execution Order:
The migrations must be executed sequentially in this strict order:
1. **Migration 1 (`20261110000000_init_schema.sql`):** Creates core application relational schema (`profiles`, `conversations`, `messages`), indexes, and enables RLS. Must be executed first so user relational integrity is established.
2. **Migration 2 (`20261110000001_create_document_chunks.sql`):** Enables the `vector` extension, creates the `document_chunks` table, configures HNSW cosine index, public read RLS policy, and defines the `match_document_chunks` similarity search RPC function.

### Database Setup Steps for a Future Operator:

#### Navigation:
1. Log in to your [Supabase Dashboard](https://supabase.com/dashboard).
2. Click on your project.
3. In the left navigation menu, locate the **SQL Editor** icon (icon with `>_` terminal symbol).
4. Click **New query** (top left).

#### Execution Sequence:

#### Step 1: Execute Migration 1 (Application Schema)
Paste and run the contents of `supabase/migrations/20261110000000_init_schema.sql`:
```sql
-- Supabase SQL Migration 1: Profiles, Conversations, and Messages
-- Designed for Firebase Authentication (Firebase UID as TEXT primary/foreign key)
-- Enforces Row Level Security (RLS) and performance indexes.

-- 1. Profiles Table (Keyed by Firebase UID)
CREATE TABLE IF NOT EXISTS public.profiles (
    id TEXT PRIMARY KEY,
    email TEXT,
    display_name TEXT,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 2. Conversations Table
CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'Health Conversation',
    mode TEXT NOT NULL DEFAULT 'chat',
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. Messages Table
CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    sender TEXT NOT NULL CHECK (sender IN ('user', 'anahitha')),
    content TEXT NOT NULL,
    mode TEXT NOT NULL DEFAULT 'chat',
    is_emergency BOOLEAN DEFAULT FALSE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Performance and Isolation Indexes
CREATE INDEX IF NOT EXISTS idx_profiles_created_at ON public.profiles(created_at);

CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON public.conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_created_at ON public.conversations(created_at);

CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON public.messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_user_id ON public.messages(user_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON public.messages(created_at);

-- Row Level Security (RLS) Configuration
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
```
Click **Run** (or `Cmd+Enter`). Verify `Success. No rows returned`.

#### Step 2: Execute Migration 2 (Vector Extension & Knowledge Base)
Create a second new query tab, paste and run `supabase/migrations/20261110000001_create_document_chunks.sql`:
```sql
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
CREATE UNIQUE INDEX IF NOT EXISTS document_chunks_url_chunk_idx
    ON public.document_chunks (url, chunk_index);

CREATE INDEX IF NOT EXISTS document_chunks_embedding_hnsw_idx
    ON public.document_chunks
    USING hnsw (embedding vector_cosine_ops);

-- 4. Row Level Security (RLS)
ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read document chunks" ON public.document_chunks;
CREATE POLICY "Anyone can read document chunks"
    ON public.document_chunks
    FOR SELECT
    USING (true);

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
```
Click **Run** (or `Cmd+Enter`). Verify `Success. No rows returned`.

#### Step 3: Run Verification Queries
Open a third query tab, paste the contents of `docs/verify_schema.sql` (or Section 8 below) and run.
Confirm:
- 4 tables created.
- 4 tables have `rls_enabled = true`.
- Foreign key delete rules are `CASCADE`.
- `vector` extension is listed in `pg_extension`.
- `match_document_chunks` function is listed.

---

## 8. Verification Queries (100% Read-Only)

Execute in Supabase SQL Editor:

```sql
-- 1. Check all 4 tables exist in 'public' schema
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('profiles', 'conversations', 'messages', 'document_chunks')
ORDER BY table_name;

-- 2. Verify Row-Level Security (RLS) is ENABLED on all 4 tables
SELECT schemaname, tablename, rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'conversations', 'messages', 'document_chunks')
ORDER BY tablename;

-- 3. Verify Foreign Keys and ON DELETE CASCADE behavior
SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table,
    ccu.column_name AS foreign_column,
    rc.delete_rule
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
JOIN information_schema.referential_constraints AS rc
  ON tc.constraint_name = rc.constraint_name
WHERE tc.table_schema = 'public'
  AND tc.constraint_type = 'FOREIGN KEY'
ORDER BY tc.table_name, kcu.column_name;

-- 4. Verify Column Types (Firebase UID compatibility: id & user_id must be TEXT)
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    (table_name = 'profiles' AND column_name IN ('id', 'email', 'display_name')) OR
    (table_name = 'conversations' AND column_name IN ('id', 'user_id', 'title', 'mode')) OR
    (table_name = 'messages' AND column_name IN ('id', 'conversation_id', 'user_id', 'sender')) OR
    (table_name = 'document_chunks' AND column_name IN ('id', 'chunk_hash', 'chunk_index'))
  )
ORDER BY table_name, ordinal_position;

-- 5. Verify pgvector extension is installed
SELECT extname, extversion FROM pg_extension WHERE extname = 'vector';

-- 6. Verify HNSW vector index and unique indexes exist
SELECT tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'conversations', 'messages', 'document_chunks')
ORDER BY tablename, indexname;

-- 7A. Verify match_document_chunks RPC function existence, signature, language, and volatility
SELECT
    p.proname AS function_name,
    n.nspname AS schema_name,
    l.lanname AS language,
    CASE p.provolatile
        WHEN 'i' THEN 'IMMUTABLE'
        WHEN 's' THEN 'STABLE'
        WHEN 'v' THEN 'VOLATILE'
    END AS volatility,
    pg_get_function_identity_arguments(p.oid) AS argument_signature,
    pg_get_function_arguments(p.oid) AS full_argument_list,
    pg_get_function_result(p.oid) AS return_signature
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
JOIN pg_language l ON l.oid = p.prolang
WHERE n.nspname = 'public'
  AND p.proname = 'match_document_chunks';

-- 7B. Verify exact output columns and data types returned by match_document_chunks RPC
SELECT
    a.attname AS column_name,
    format_type(a.atttypid, a.atttypmod) AS column_type,
    a.attnum AS column_index
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
JOIN pg_type t ON t.oid = p.prorettype
JOIN pg_attribute a ON a.attrelid = t.typrelid
WHERE n.nspname = 'public'
  AND p.proname = 'match_document_chunks'
  AND a.attnum > 0
  AND NOT a.attisdropped
ORDER BY a.attnum;

-- 7C. Verify EXECUTE privilege on match_document_chunks RPC across application roles
SELECT
    r.rolname AS role_name,
    p.proname AS function_name,
    has_function_privilege(r.rolname, p.oid, 'EXECUTE') AS can_execute
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
CROSS JOIN (
    SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role')
) r
WHERE n.nspname = 'public'
  AND p.proname = 'match_document_chunks'
ORDER BY r.rolname;

-- 7D. Check explicit routine grants on match_document_chunks
SELECT
    grantee,
    routine_name,
    privilege_type,
    is_grantable
FROM information_schema.routine_privileges
WHERE routine_schema = 'public'
  AND routine_name = 'match_document_chunks'
ORDER BY grantee;

-- 8. Verify Row Level Security (RLS) policies on all tables
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'conversations', 'messages', 'document_chunks')
ORDER BY tablename;

-- 9. Inspect explicit SQL table GRANT privileges for application roles
SELECT
    grantee,
    table_name,
    privilege_type,
    is_grantable
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('profiles', 'conversations', 'messages', 'document_chunks')
  AND grantee IN ('anon', 'authenticated', 'service_role')
ORDER BY table_name, grantee, privilege_type;

-- 10. Verify effective table-level permissions (SQL GRANT status) across key CRUD operations
SELECT
    r.rolname AS role_name,
    t.tablename AS table_name,
    has_table_privilege(r.rolname, 'public.' || quote_ident(t.tablename), 'SELECT') AS can_select,
    has_table_privilege(r.rolname, 'public.' || quote_ident(t.tablename), 'INSERT') AS can_insert,
    has_table_privilege(r.rolname, 'public.' || quote_ident(t.tablename), 'UPDATE') AS can_update,
    has_table_privilege(r.rolname, 'public.' || quote_ident(t.tablename), 'DELETE') AS can_delete
FROM (
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename IN ('profiles', 'conversations', 'messages', 'document_chunks')
) t
CROSS JOIN (
    SELECT rolname
    FROM pg_roles
    WHERE rolname IN ('anon', 'authenticated', 'service_role')
) r
ORDER BY t.tablename, r.rolname;

-- 11. Verify role attributes (RLS bypass capability)
SELECT
    rolname AS role_name,
    rolsuper AS is_superuser,
    rolbypassrls AS bypasses_rls,
    rolcanlogin AS can_login
FROM pg_roles
WHERE rolname IN ('anon', 'authenticated', 'service_role')
ORDER BY rolname;
```

---

## 9. Environment Variable Names & Credential Separation

### Credential Separation:
ANAHITHA strictly segregates credentials between client and server layers to maintain zero client-side privilege escalation:
- **Client (Frontend):** Receives only public anonymous keys (`VITE_SUPABASE_ANON_KEY`, `VITE_SUPABASE_URL`). It has no direct write or read privileges to private health conversations.
- **Server (Backend FastAPI):** Holds the administrative `SUPABASE_SERVICE_ROLE_KEY` securely in memory. It communicates directly with Supabase PostgREST and enforces user-level authorization checks before any operation.
- **Strict Isolation:** `SUPABASE_SERVICE_ROLE_KEY` bypasses all PostgreSQL Row Level Security policies. It must **NEVER** be shared with the frontend, bundled in client builds, or checked into version control.

### Environment Variable Names & Configuration:

#### Backend Configuration (`backend/.env` or Container Environment)

| Variable Name | Purpose | Sensitivity |
|---|---|---|
| `SUPABASE_URL` | Base URL of Supabase project (`https://<project-ref>.supabase.co`) | Non-secret |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side administrative key. Used by FastAPI adapter and ingestion script. | **CONFIDENTIAL (Server-Only)** |
| `SUPABASE_ANON_KEY` | Public key used for client/anon RAG retrieval. | Public/Client Safe |
| `SUPABASE_JWT_SECRET` | Current JWT secret for token signature decoding. | **CONFIDENTIAL (Server-Only)** |
| `GEMINI_API_KEY` | Google AI Studio free-tier API key for LLM and embeddings. | **CONFIDENTIAL (Server-Only)** |
| `GEMINI_MODEL` | Primary model (`gemini-3.8-flash`). | Non-secret |
| `GEMINI_FALLBACK_MODEL` | Fallback model (`gemini-3.5-flash`). | Non-secret |
| `ALLOWED_CORS_ORIGINS` | Allowed browser origins (`http://localhost:5173`). | Non-secret |
| `TRUSTED_PROXY` | `false` locally; `true` behind reverse proxy. | Non-secret |
| `MAX_RECENT_TURNS` | Multi-turn conversational context depth limit (default `6`). | Non-secret |

### Frontend Configuration (`frontend/.env`)

| Variable Name | Purpose | Sensitivity |
|---|---|---|
| `VITE_SUPABASE_URL` | Supabase project URL | Public/Client Safe |
| `VITE_SUPABASE_ANON_KEY` | Supabase public anonymous key | Public/Client Safe |

### Strict Security Rule for `service_role`:
- The `SUPABASE_SERVICE_ROLE_KEY` bypasses all Postgres Row Level Security.
- It must **NEVER** be committed to Git, bundled into Vite frontend code, or exposed in client responses.
- It resides exclusively in `backend/.env` or cloud container environment variables.

---

## 10. Ingestion Requirements for MedlinePlus Knowledge Chunks

Once Migration 2 is executed in Supabase:
1. Ensure `GEMINI_API_KEY`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` are present in `backend/.env`.
2. Run the offline ingestion script:
   ```bash
   cd backend && venv/bin/python scripts/ingest.py
   ```
3. The script:
   - Reads 16 MedlinePlus documents from `knowledge_base/documents/`.
   - Generates 50 chunks (500 words with 100 word overlap).
   - Computes 768-dimensional L2-normalized embeddings via `gemini-embedding-001`.
   - Saves local fallback cache to `knowledge_base/chunks.json`.
   - Uploads/upserts chunks to `public.document_chunks` in Supabase via PostgREST.
