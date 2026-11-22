-- ==============================================================================
-- ANAHITHA — READ-ONLY SUPABASE VERIFICATION QUERIES
-- ==============================================================================
-- Run these queries in the Supabase SQL Editor after executing Migrations 1 and 2.
-- All queries are 100% READ-ONLY (no data or schema modifications).
-- ==============================================================================

-- 1. Check all 4 tables exist in 'public' schema
SELECT
    table_name,
    table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('profiles', 'conversations', 'messages', 'document_chunks')
ORDER BY table_name;
-- Expected output: 4 rows (conversations, document_chunks, messages, profiles)

-- 2. Verify Row-Level Security (RLS) is ENABLED on all 4 tables
SELECT
    schemaname,
    tablename,
    rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'conversations', 'messages', 'document_chunks')
ORDER BY tablename;
-- Expected output: 4 rows, all with rls_enabled = true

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
-- Expected output:
-- conversations.user_id -> profiles.id (CASCADE)
-- messages.conversation_id -> conversations.id (CASCADE)
-- messages.user_id -> profiles.id (CASCADE)

-- 4. Verify Column Types (Firebase UID compatibility: id & user_id must be TEXT)
SELECT
    table_name,
    column_name,
    data_type,
    is_nullable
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
SELECT
    extname,
    extversion
FROM pg_extension
WHERE extname = 'vector';
-- Expected output: 1 row with extname = 'vector'

-- 6. Verify HNSW vector index and unique indexes exist
SELECT
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'conversations', 'messages', 'document_chunks')
ORDER BY tablename, indexname;
-- Expected output includes:
-- document_chunks_embedding_hnsw_idx (USING hnsw (embedding vector_cosine_ops))
-- document_chunks_url_chunk_idx (UNIQUE)
-- idx_conversations_user_id
-- idx_messages_conversation_id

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
-- Expected output:
-- function_name      : match_document_chunks
-- schema_name        : public
-- language           : sql
-- volatility         : STABLE
-- argument_signature : query_embedding vector, match_threshold double precision, match_count integer
-- full_argument_list : query_embedding vector, match_threshold double precision DEFAULT 0.2, match_count integer DEFAULT 4
-- return_signature   : TABLE(id bigint, content text, source_title text, publisher text, url text, date_saved text, similarity double precision)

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
-- Expected output (exactly 7 columns):
-- 1 | id           | bigint
-- 2 | content      | text
-- 3 | source_title | text
-- 4 | publisher    | text
-- 5 | url          | text
-- 6 | date_saved   | text
-- 7 | similarity   | double precision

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
-- Expected output:
-- anon           : can_execute = true (used for public RAG retrieval)
-- authenticated  : can_execute = true (used for user RAG retrieval)
-- service_role   : can_execute = true (used for backend ingestion & retrieval)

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
-- Expected output:
-- Exactly 1 public policy on document_chunks ("Anyone can read document chunks" for SELECT).
-- ZERO policies on profiles, conversations, and messages (enforces DEFAULT DENY for anon/authenticated).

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
-- NOTE: In Supabase, tables in public schema may have default table GRANTs to anon/authenticated.
-- HOWEVER, Row Level Security (RLS) provides the active row filter:
-- - On profiles, conversations, and messages: RLS default-deny blocks rows despite any table GRANT.
-- - On document_chunks: SELECT is permitted by RLS policy; INSERT/UPDATE/DELETE are blocked.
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
-- Expected output:
-- anon          : bypasses_rls = false (RLS is strictly enforced)
-- authenticated : bypasses_rls = false (RLS is strictly enforced)
-- service_role  : bypasses_rls = true  (Backend service role bypasses RLS policies)
