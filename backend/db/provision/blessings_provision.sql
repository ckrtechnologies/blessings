-- ==============================================================================
-- PROVISION NEW CLIENT: blessings
-- Run ONCE by hand as Postgres superuser (psql / Supabase Studio / pgAdmin).
-- Replace __APP_PASSWORD__ (openssl rand -base64 30), run, store in CKR vault,
-- and delete the filled copy. Keep __APP_PASSWORD__ in git.
-- ==============================================================================

-- 1. Schema + dedicated login role
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE SCHEMA IF NOT EXISTS blessings;

-- Ensure shared extensions are enabled in extensions schema (superuser only)
CREATE EXTENSION IF NOT EXISTS citext SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_trgm SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS btree_gist SCHEMA extensions;

DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'blessings_user') THEN
        CREATE ROLE blessings_user WITH LOGIN PASSWORD '__APP_PASSWORD__' CONNECTION LIMIT 30;
    ELSE
        ALTER ROLE blessings_user WITH PASSWORD '__APP_PASSWORD__' CONNECTION LIMIT 30;
    END IF;
END
$$;

-- 2. Schema access + search path (no access to public)
GRANT USAGE, CREATE ON SCHEMA blessings TO blessings_user;
GRANT USAGE ON SCHEMA extensions TO blessings_user;
ALTER ROLE blessings_user SET search_path TO blessings, extensions;

-- Allow Supabase Studio (running as postgres) to switch to client role via SET LOCAL ROLE
GRANT blessings_user TO postgres;

-- 3. Table & sequence privileges (current and future)
GRANT ALL ON ALL TABLES IN SCHEMA blessings TO blessings_user;
GRANT ALL ON ALL SEQUENCES IN SCHEMA blessings TO blessings_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA blessings GRANT ALL ON TABLES TO blessings_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA blessings GRANT ALL ON SEQUENCES TO blessings_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA blessings GRANT EXECUTE ON FUNCTIONS TO blessings_user;

-- 4. Lock out public access
REVOKE ALL ON SCHEMA public FROM blessings_user;

-- 5. Guard rails (one client cannot slow the shared Postgres)
ALTER ROLE blessings_user SET statement_timeout = '15s';
ALTER ROLE blessings_user SET idle_in_transaction_session_timeout = '30s';
ALTER ROLE blessings_user SET timezone = 'UTC';
