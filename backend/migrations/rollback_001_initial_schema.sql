-- ==============================================
-- DATATRACK SUPABASE ROLLBACK SCRIPT
-- ==============================================
-- Rollback for: 001_initial_schema
-- Description: Safely remove all tables, triggers, functions, and policies created in migration 001
-- Date: 2025-11-28
-- Author: DataTrack Team
-- WARNING: This will delete all data in DataTrack tables!

-- Start transaction for atomicity
BEGIN;

-- ==============================================
-- 1. DROP RLS POLICIES FIRST
-- ==============================================

-- Documents policies
DROP POLICY IF EXISTS "documents_insert_authenticated" ON public.documents;
DROP POLICY IF EXISTS "documents_select_owner" ON public.documents;
DROP POLICY IF EXISTS "documents_update_owner" ON public.documents;
DROP POLICY IF EXISTS "documents_admins" ON public.documents;

-- Document versions policies
DROP POLICY IF EXISTS "document_versions_select_owner" ON public.document_versions;
DROP POLICY IF EXISTS "document_versions_insert_owner" ON public.document_versions;

-- Entities policies
DROP POLICY IF EXISTS "entities_select_owner" ON public.entities;

-- Embeddings policies
DROP POLICY IF EXISTS "embeddings_select_owner" ON public.embeddings;

-- Jobs policies
DROP POLICY IF EXISTS "jobs_select_owner" ON public.jobs;

-- ==============================================
-- 2. DISABLE RLS ON TABLES
-- ==============================================
ALTER TABLE IF EXISTS public.documents DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.document_versions DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.entities DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.embeddings DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.jobs DISABLE ROW LEVEL SECURITY;

-- ==============================================
-- 3. DROP TRIGGERS
-- ==============================================
DROP TRIGGER IF EXISTS trg_set_current_version ON public.document_versions;
DROP TRIGGER IF EXISTS trg_documents_updated_at ON public.documents;

-- ==============================================
-- 4. DROP VIEWS
-- ==============================================
DROP VIEW IF EXISTS public.v_documents_overview;

-- ==============================================
-- 5. DROP FUNCTIONS
-- ==============================================
DROP FUNCTION IF EXISTS public.set_current_version();
DROP FUNCTION IF EXISTS public.update_modified_column();
DROP FUNCTION IF EXISTS public.upsert_embedding(uuid, text, text, text, integer, jsonb);

-- ==============================================
-- 6. DROP INDEXES (will be auto-dropped with tables, but explicit for clarity)
-- ==============================================

-- Documents indexes
DROP INDEX IF EXISTS public.idx_documents_status;
DROP INDEX IF EXISTS public.idx_documents_created_at;
DROP INDEX IF EXISTS public.idx_documents_category;
DROP INDEX IF EXISTS public.idx_documents_priority;
DROP INDEX IF EXISTS public.idx_documents_created_by;

-- Document versions indexes
DROP INDEX IF EXISTS public.idx_document_versions_document_id;
DROP INDEX IF EXISTS public.idx_document_versions_storage_path;
DROP INDEX IF EXISTS public.idx_document_versions_uploaded_at;

-- Entities indexes
DROP INDEX IF EXISTS public.idx_entities_document_id;
DROP INDEX IF EXISTS public.idx_entities_type;
DROP INDEX IF EXISTS public.idx_entities_value;

-- Embeddings indexes
DROP INDEX IF EXISTS public.idx_embeddings_document_id;
DROP INDEX IF EXISTS public.idx_embeddings_vector_id;

-- Jobs indexes
DROP INDEX IF EXISTS public.idx_jobs_document_id;
DROP INDEX IF EXISTS public.idx_jobs_status_type;
DROP INDEX IF EXISTS public.idx_jobs_created_at;

-- Permissions indexes
DROP INDEX IF EXISTS public.idx_permissions_role_name;

-- File hashes indexes
DROP INDEX IF EXISTS public.idx_file_hashes_sha256;

-- ==============================================
-- 7. DROP TABLES (in reverse dependency order)
-- ==============================================

-- Drop dependent tables first (those with foreign keys)
DROP TABLE IF EXISTS public.file_hashes CASCADE;
DROP TABLE IF EXISTS public.jobs CASCADE;
DROP TABLE IF EXISTS public.embeddings CASCADE;
DROP TABLE IF EXISTS public.entities CASCADE;
DROP TABLE IF EXISTS public.document_versions CASCADE;
DROP TABLE IF EXISTS public.permissions CASCADE;

-- Drop main documents table
DROP TABLE IF EXISTS public.documents CASCADE;

-- Drop migration tracking table
DROP TABLE IF EXISTS public.migration_history CASCADE;

-- ==============================================
-- 8. REMOVE MIGRATION RECORD (if exists)
-- ==============================================

-- Note: If migration_history table was dropped above, this will be ignored
DELETE FROM public.migration_history
WHERE version = '001_initial_schema';

-- ==============================================
-- ROLLBACK VALIDATION
-- ==============================================

-- Verify tables are gone
DO $$
DECLARE
    table_count integer;
BEGIN
    SELECT COUNT(*) INTO table_count
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name IN ('documents', 'document_versions', 'entities', 'embeddings', 'jobs', 'permissions', 'file_hashes');

    IF table_count > 0 THEN
        RAISE NOTICE 'WARNING: % DataTrack tables still exist after rollback', table_count;
    ELSE
        RAISE NOTICE 'SUCCESS: All DataTrack tables have been removed';
    END IF;
END
$$;

-- Commit the rollback transaction
COMMIT;

-- ==============================================
-- POST-ROLLBACK INFORMATION
-- ==============================================

-- Show remaining tables (should not include our DataTrack tables)
SELECT
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
