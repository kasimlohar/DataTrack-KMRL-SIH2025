-- ==============================================
-- DATATRACK SUPABASE MIGRATION - COMPLETE SCHEMA
-- ==============================================
-- Migration: 001_initial_schema
-- Description: Create all tables, triggers, indexes, and RLS policies
-- Date: 2025-11-28
-- Author: DataTrack Team

-- Start transaction for atomicity
BEGIN;

-- ==============================================
-- 1. EXTENSIONS (run once)
-- ==============================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS btree_gin;

-- ==============================================
-- 2. DOCUMENTS & VERSIONS TABLES
-- ==============================================

-- Main documents table
CREATE TABLE IF NOT EXISTS public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid, -- optional for multi-tenant deployments
  title text,
  description text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'UPLOADING', -- UPLOADING, PROCESSING, COMPLETED, FAILED
  language text, -- e.g. 'en', 'ml'
  category text,
  subcategory text,
  priority integer, -- 1..10
  confidence numeric, -- aggregate confidence
  summary text,
  metadata jsonb DEFAULT '{}'::jsonb, -- flexible LLM output, flags, routing
  current_version_id uuid, -- FK to document_versions(id)
  UNIQUE (tenant_id, id)
);

-- Document versions (keeps history of uploaded files)
CREATE TABLE IF NOT EXISTS public.document_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  storage_path text NOT NULL, -- e.g. uploads/{tenant}/{docid}/{filename}
  storage_provider text NOT NULL DEFAULT 'supabase',
  sha256 text, -- optional content hash for dedupe checks
  mime_type text,
  size_bytes bigint,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  uploader_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  metadata jsonb DEFAULT '{}'::jsonb
);

-- ==============================================
-- 3. ENTITIES TABLE (extracted structured data)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  entity_type text NOT NULL, -- date, amount, person, org, location, deadline, etc.
  entity_value text NOT NULL,
  value_normalized text, -- optional normalized value (e.g., ISO date)
  confidence numeric,
  span jsonb, -- { "start": 123, "end": 145, "text": "..." }
  raw jsonb, -- raw LLM response snippet
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ==============================================
-- 4. EMBEDDINGS TABLE (vector metadata store)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.embeddings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  segment_id text, -- optional segment within document (page-1, chunk-2)
  vector_id text, -- UUID or Pinecone reference id
  pinecone_namespace text,
  dims integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- ==============================================
-- 5. JOBS TABLE (processing audit)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  type text NOT NULL, -- PROCESS, OCR, EXTRACT, EMBED, INDEX
  status text NOT NULL DEFAULT 'PENDING', -- PENDING, RUNNING, SUCCESS, FAILED
  payload jsonb DEFAULT '{}'::jsonb,
  started_at timestamptz,
  finished_at timestamptz,
  error_text text,
  worker_id text, -- optional worker hostname/ID that executed job
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ==============================================
-- 6. PERMISSIONS TABLE (optional/flexible)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name text NOT NULL, -- e.g. 'engineer', 'safety-officer', 'admin'
  resource text NOT NULL, -- 'documents', 'entities', ...
  actions text[], -- array of allowed actions: ['read','write','delete']
  condition jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ==============================================
-- 7. FILE HASHES TABLE (deduplication)
-- ==============================================
CREATE TABLE IF NOT EXISTS public.file_hashes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sha256 text UNIQUE NOT NULL,
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ==============================================
-- 8. FUNCTIONS AND TRIGGERS
-- ==============================================

-- Function to set current_version_id on documents when a version is inserted
CREATE OR REPLACE FUNCTION public.set_current_version()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.documents
  SET current_version_id = NEW.id,
      updated_at = now()
  WHERE id = NEW.document_id;
  RETURN NEW;
END;
$$;

-- Trigger for auto-updating current_version_id
DROP TRIGGER IF EXISTS trg_set_current_version ON public.document_versions;
CREATE TRIGGER trg_set_current_version
AFTER INSERT ON public.document_versions
FOR EACH ROW
EXECUTE FUNCTION public.set_current_version();

-- Function for updating updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_modified_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Trigger for documents updated_at
DROP TRIGGER IF EXISTS trg_documents_updated_at ON public.documents;
CREATE TRIGGER trg_documents_updated_at
BEFORE UPDATE ON public.documents
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();

-- ==============================================
-- 9. INDEXES FOR PERFORMANCE
-- ==============================================

-- Documents indexes
CREATE INDEX IF NOT EXISTS idx_documents_status ON public.documents (status);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON public.documents (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_category ON public.documents (category);
CREATE INDEX IF NOT EXISTS idx_documents_priority ON public.documents (priority);
CREATE INDEX IF NOT EXISTS idx_documents_created_by ON public.documents (created_by);

-- Document versions indexes
CREATE INDEX IF NOT EXISTS idx_document_versions_document_id ON public.document_versions (document_id);
CREATE INDEX IF NOT EXISTS idx_document_versions_storage_path ON public.document_versions (storage_path text_pattern_ops);
CREATE INDEX IF NOT EXISTS idx_document_versions_uploaded_at ON public.document_versions (uploaded_at DESC);

-- Entities indexes
CREATE INDEX IF NOT EXISTS idx_entities_document_id ON public.entities (document_id);
CREATE INDEX IF NOT EXISTS idx_entities_type ON public.entities (entity_type);
CREATE INDEX IF NOT EXISTS idx_entities_value ON public.entities (entity_value);

-- Embeddings indexes
CREATE INDEX IF NOT EXISTS idx_embeddings_document_id ON public.embeddings (document_id);
CREATE INDEX IF NOT EXISTS idx_embeddings_vector_id ON public.embeddings (vector_id);

-- Jobs indexes
CREATE INDEX IF NOT EXISTS idx_jobs_document_id ON public.jobs (document_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status_type ON public.jobs (type, status);
CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON public.jobs (created_at DESC);

-- Permissions indexes
CREATE INDEX IF NOT EXISTS idx_permissions_role_name ON public.permissions (role_name);

-- File hashes indexes
CREATE INDEX IF NOT EXISTS idx_file_hashes_sha256 ON public.file_hashes (sha256);

-- ==============================================
-- 10. UTILITY FUNCTIONS
-- ==============================================

-- Drop existing function first to avoid parameter conflicts
DROP FUNCTION IF EXISTS public.upsert_embedding(uuid, text, text, text, integer, jsonb);

-- Upsert embedding metadata by vector_id
CREATE OR REPLACE FUNCTION public.upsert_embedding(
  doc_id uuid,
  seg_id text,
  vector_id_param text,
  pinecone_ns text,
  dims integer,
  meta jsonb
) RETURNS uuid LANGUAGE plpgsql AS $$
DECLARE
  emb_id uuid;
BEGIN
  SELECT id INTO emb_id FROM public.embeddings WHERE vector_id = vector_id_param LIMIT 1;
  IF emb_id IS NOT NULL THEN
    UPDATE public.embeddings
    SET document_id = doc_id, segment_id = seg_id, pinecone_namespace = pinecone_ns, dims = dims, metadata = meta, created_at = now()
    WHERE id = emb_id;
    RETURN emb_id;
  ELSE
    INSERT INTO public.embeddings(document_id, segment_id, vector_id, pinecone_namespace, dims, metadata)
    VALUES (doc_id, seg_id, vector_id_param, pinecone_ns, dims, meta)
    RETURNING id INTO emb_id;
    RETURN emb_id;
  END IF;
END;
$$;

-- ==============================================
-- 11. VIEWS FOR CONVENIENCE
-- ==============================================

CREATE OR REPLACE VIEW public.v_documents_overview AS
SELECT
  d.*,
  COALESCE(e.entity_count, 0) AS entity_count,
  CASE WHEN emb.embedding_count > 0 THEN true ELSE false END AS has_embedding,
  dv.storage_path,
  dv.mime_type,
  dv.size_bytes
FROM public.documents d
LEFT JOIN (
  SELECT document_id, count(*) AS entity_count
  FROM public.entities
  GROUP BY document_id
) e ON e.document_id = d.id
LEFT JOIN (
  SELECT document_id, count(*) AS embedding_count
  FROM public.embeddings
  GROUP BY document_id
) emb ON emb.document_id = d.id
LEFT JOIN public.document_versions dv ON dv.id = d.current_version_id;

-- ==============================================
-- 12. ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================

-- Enable RLS on all tables
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

-- Documents RLS Policies
DROP POLICY IF EXISTS "documents_insert_authenticated" ON public.documents;
CREATE POLICY "documents_insert_authenticated" ON public.documents
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

DROP POLICY IF EXISTS "documents_select_owner" ON public.documents;
CREATE POLICY "documents_select_owner" ON public.documents
  FOR SELECT
  USING (created_by = auth.uid());

DROP POLICY IF EXISTS "documents_update_owner" ON public.documents;
CREATE POLICY "documents_update_owner" ON public.documents
  FOR UPDATE
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "documents_admins" ON public.documents;
CREATE POLICY "documents_admins" ON public.documents
  FOR ALL
  USING (
    COALESCE(
      current_setting('request.jwt.claims', true)::json->>'role',
      ''
    ) = 'admin'
  )
  WITH CHECK (
    COALESCE(
      current_setting('request.jwt.claims', true)::json->>'role',
      ''
    ) = 'admin'
  );

-- Document Versions RLS Policies
DROP POLICY IF EXISTS "document_versions_select_owner" ON public.document_versions;
CREATE POLICY "document_versions_select_owner" ON public.document_versions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = public.document_versions.document_id AND d.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "document_versions_insert_owner" ON public.document_versions;
CREATE POLICY "document_versions_insert_owner" ON public.document_versions
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = public.document_versions.document_id AND d.created_by = auth.uid()
    )
  );

-- Entities RLS Policies
DROP POLICY IF EXISTS "entities_select_owner" ON public.entities;
CREATE POLICY "entities_select_owner" ON public.entities
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = public.entities.document_id AND d.created_by = auth.uid()
    )
  );

-- Embeddings RLS Policies
DROP POLICY IF EXISTS "embeddings_select_owner" ON public.embeddings;
CREATE POLICY "embeddings_select_owner" ON public.embeddings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = public.embeddings.document_id AND d.created_by = auth.uid()
    )
  );

-- Jobs RLS Policies
DROP POLICY IF EXISTS "jobs_select_owner" ON public.jobs;
CREATE POLICY "jobs_select_owner" ON public.jobs
  FOR SELECT
  USING (
    document_id IS NULL
    OR EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = public.jobs.document_id AND d.created_by = auth.uid()
    )
  );

-- ==============================================
-- MIGRATION VALIDATION
-- ==============================================

-- Insert a migration record to track completion
CREATE TABLE IF NOT EXISTS public.migration_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL UNIQUE,
  description text,
  applied_at timestamptz NOT NULL DEFAULT now(),
  checksum text
);

INSERT INTO public.migration_history (version, description, checksum)
VALUES (
  '001_initial_schema',
  'Initial DataTrack schema with tables, triggers, indexes, and RLS policies',
  'sha256:' || encode(digest('001_initial_schema_2025_11_28', 'sha256'), 'hex')
)
ON CONFLICT (version) DO NOTHING;

-- Commit the transaction
COMMIT;

-- ==============================================
-- POST-MIGRATION VALIDATION QUERIES
-- ==============================================

-- Verify all tables were created
SELECT
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('documents', 'document_versions', 'entities', 'embeddings', 'jobs', 'permissions', 'file_hashes')
ORDER BY table_name;

-- Verify triggers were created
SELECT
  trigger_name,
  event_manipulation,
  event_object_table
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- Verify RLS is enabled
SELECT
  schemaname,
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('documents', 'document_versions', 'entities', 'embeddings', 'jobs')
ORDER BY tablename;
