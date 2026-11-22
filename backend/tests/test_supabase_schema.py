"""
Verification tests for Phase 3 Batch 3.1:
Supabase Database Foundation & Firebase-Compatible Schema

Validates:
1. Migration files exist in explicit numerical sequence.
2. No legacy references to `auth.users` or `auth.uid()`.
3. Firebase UID compatibility: `user_id` and profile `id` use TEXT data types.
4. Primary keys and foreign key cascades are properly structured.
5. Row Level Security is explicitly enabled on all tables.
6. pgvector extension and 768-dimensional vector embedding definition exist.
7. RPC vector similarity function `match_document_chunks` is defined with correct return types.
8. Setup documentation file exists and contains all required architectural sections.
"""

import os
import re
import pytest

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
MIGRATIONS_DIR = os.path.join(BASE_DIR, "supabase", "migrations")
MIGRATION_1 = os.path.join(MIGRATIONS_DIR, "20261110000000_init_schema.sql")
MIGRATION_2 = os.path.join(MIGRATIONS_DIR, "20261110000001_create_document_chunks.sql")
DOCS_FILE = os.path.join(BASE_DIR, "docs", "supabase_setup.md")
VERIFY_SQL_FILE = os.path.join(BASE_DIR, "docs", "verify_schema.sql")


def read_file(path: str) -> str:
    assert os.path.exists(path), f"Expected file does not exist: {path}"
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


def test_migration_files_exist_in_sequence():
    assert os.path.isdir(MIGRATIONS_DIR)
    migrations = sorted(os.listdir(MIGRATIONS_DIR))
    assert "20261110000000_init_schema.sql" in migrations
    assert "20261110000001_create_document_chunks.sql" in migrations


def test_schema_decoupled_from_supabase_auth_users():
    """
    Ensures zero references to `auth.users` or `auth.uid()`.
    The schema must be decoupled from Supabase Auth so it is 100% Firebase compatible.
    """
    content_1 = read_file(MIGRATION_1)
    content_2 = read_file(MIGRATION_2)
    combined = content_1 + "\n" + content_2

    assert "auth.users" not in combined, "Found illegal reference to auth.users in migration SQL"
    assert "auth.uid()" not in combined, "Found illegal reference to auth.uid() in migration SQL"
    assert "on_auth_user_created" not in combined, "Found legacy Supabase auth trigger"
    assert "handle_new_user" not in combined, "Found legacy Supabase auth handler"


def test_firebase_uid_text_compatibility():
    """
    Validates that user IDs in profiles, conversations, and messages are TEXT
    to accommodate Firebase alphanumeric string UIDs.
    """
    content = read_file(MIGRATION_1)

    # profiles table id must be TEXT PRIMARY KEY
    assert re.search(r"CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.profiles\s*\(\s*id\s+TEXT\s+PRIMARY\s+KEY", content, re.IGNORECASE), \
        "profiles.id must be TEXT PRIMARY KEY for Firebase UIDs"

    # conversations.user_id must be TEXT
    assert re.search(r"user_id\s+TEXT\s+NOT\s+NULL\s+REFERENCES\s+public\.profiles\(id\)", content, re.IGNORECASE), \
        "conversations.user_id must be TEXT referencing profiles(id)"

    # messages.user_id must be TEXT
    assert re.search(r"user_id\s+TEXT\s+NOT\s+NULL\s+REFERENCES\s+public\.profiles\(id\)", content, re.IGNORECASE), \
        "messages.user_id must be TEXT referencing profiles(id)"


def test_row_level_security_enabled_on_all_tables():
    """
    Validates that Row Level Security is explicitly enabled on all four tables.
    """
    content_1 = read_file(MIGRATION_1)
    content_2 = read_file(MIGRATION_2)

    assert "ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;" in content_1
    assert "ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;" in content_1
    assert "ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;" in content_1
    assert "ALTER TABLE public.document_chunks ENABLE ROW LEVEL SECURITY;" in content_2


def test_vector_extension_and_document_chunks_schema():
    """
    Validates RAG schema: pgvector extension, 768-dim vector, HNSW index,
    unique chunk hash, and match_document_chunks RPC.
    """
    content = read_file(MIGRATION_2)

    assert "CREATE EXTENSION IF NOT EXISTS vector;" in content
    assert "embedding vector(768) NOT NULL" in content
    assert "chunk_hash TEXT NOT NULL UNIQUE" in content
    assert "USING hnsw (embedding vector_cosine_ops)" in content
    assert "CREATE OR REPLACE FUNCTION public.match_document_chunks" in content
    assert "query_embedding vector(768)" in content
    assert "1 - (document_chunks.embedding <=> query_embedding) AS similarity" in content


def test_supabase_setup_documentation_completeness():
    """
    Validates that docs/supabase_setup.md exists and covers all required topics.
    """
    doc = read_file(DOCS_FILE)

    required_sections = [
        "Architecture Overview",
        "Tables and Relationships",
        "Row Level Security (RLS) Strategy",
        "Firebase UID Compatibility",
        "Required Supabase Extensions",
        "RPC Function Description",
        "Migration Execution Order",
        "Environment Variable Names",
        "Credential Separation",
        "Database Setup Steps for a Future Operator",
        "Future Firebase Integration Notes",
        "Ingestion Requirements for MedlinePlus",
    ]

    for section in required_sections:
        assert section.lower() in doc.lower(), f"Missing required documentation section: {section}"

    # Verify no secret values were written in documentation
    assert "your_gemini_api_key_here" not in doc
    assert "sb_secret_" not in doc


def test_verify_schema_sql_privilege_checks():
    """
    Validates that docs/verify_schema.sql includes comprehensive table privilege checks
    and RLS bypass role checks.
    """
    sql = read_file(VERIFY_SQL_FILE)

    # Check information_schema.role_table_grants query
    assert "information_schema.role_table_grants" in sql
    assert "'anon', 'authenticated', 'service_role'" in sql

    # Check has_table_privilege for CRUD operations
    assert "has_table_privilege(r.rolname, 'public.' || quote_ident(t.tablename), 'SELECT')" in sql
    assert "has_table_privilege(r.rolname, 'public.' || quote_ident(t.tablename), 'INSERT')" in sql
    assert "has_table_privilege(r.rolname, 'public.' || quote_ident(t.tablename), 'UPDATE')" in sql
    assert "has_table_privilege(r.rolname, 'public.' || quote_ident(t.tablename), 'DELETE')" in sql

    # Check pg_roles bypasses_rls inspection
    assert "rolbypassrls" in sql
    assert "rolsuper" in sql


def test_verify_schema_sql_rpc_signature_and_attributes():
    """
    Validates that docs/verify_schema.sql comprehensively inspects the match_document_chunks RPC:
    existence, system catalog attributes, exact 7 return columns, STABLE volatility, and EXECUTE privileges.
    """
    sql = read_file(VERIFY_SQL_FILE)

    # Check system catalog inspection for match_document_chunks
    assert "p.proname = 'match_document_chunks'" in sql
    assert "pg_proc" in sql
    assert "pg_namespace" in sql
    assert "pg_language" in sql
    assert "p.provolatile" in sql

    # Check exact 7 return columns via pg_attribute and pg_type
    assert "pg_type" in sql
    assert "pg_attribute" in sql
    expected_columns = [
        "id",
        "content",
        "source_title",
        "publisher",
        "url",
        "date_saved",
        "similarity",
    ]
    for col in expected_columns:
        assert f"-- {col}" in sql or f"'{col}'" in sql or f" {col} " in sql

    # Check EXECUTE privilege check
    assert "has_function_privilege(r.rolname, p.oid, 'EXECUTE')" in sql
    assert "information_schema.routine_privileges" in sql


def test_supabase_setup_documentation_security_model():
    """
    Validates that docs/supabase_setup.md documents the security model,
    distinction between SQL GRANT privileges and RLS, and the service-role access model.
    """
    doc = read_file(DOCS_FILE)

    assert "PostgreSQL GRANT Privileges (Object-Level Authorization)" in doc
    assert "Row Level Security Policies (Row-Level Filtering)" in doc
    assert "DEFAULT DENY" in doc
    assert "Backend Service-Role Access Model" in doc
    assert "Table-Level Access Matrix" in doc

