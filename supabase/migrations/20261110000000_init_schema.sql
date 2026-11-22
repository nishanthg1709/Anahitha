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
-- Enable RLS on all user-facing tables.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Architectural Security Decision:
-- The ANAHITHA architecture uses a server-side backend pattern where FastAPI communicates
-- with Supabase using the service_role key stored strictly on the backend server.
-- The service_role key has administrative privileges and bypasses Postgres RLS.
-- Therefore:
-- 1. With RLS enabled and NO permissive policies defined for anon or authenticated roles,
--    direct browser access via Supabase PostgREST is blocked by default (defense-in-depth).
-- 2. Mandatory user isolation is enforced inside the FastAPI backend application layer,
--    where the user's cryptographically verified UID is checked before any operation.
-- 3. The service_role key is NEVER exposed to the frontend client.
