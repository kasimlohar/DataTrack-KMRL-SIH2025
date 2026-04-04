-- =====================================================================
-- DATATRACK KMRL - COMPLETE DATABASE REBUILD SCRIPT
-- =====================================================================
-- Purpose: Rebuild deleted Supabase database with conflict fixes
-- Source: Consolidated from migrations 001-006 + conflict resolutions
-- Conflicts Fixed:
--   1. Role "officer" renamed to "executive" (PRD alignment)
--   2. Category validation constraint added (8 valid categories)
--   3. Department validation via trigger (FK-like behavior)
-- =====================================================================
-- USAGE: Copy-paste entire file into Supabase SQL Editor and run
-- =====================================================================

BEGIN;

-- =====================================================================
-- 0. EXTENSIONS
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- =====================================================================
-- 1. MIGRATION HISTORY TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.migration_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL UNIQUE,
  description text,
  checksum text,
  applied_at timestamptz NOT NULL DEFAULT now(),
  applied_by text DEFAULT current_user
);

-- =====================================================================
-- 2. DOCUMENTS TABLE (Core)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Multi-tenant support
  tenant_id uuid,

  -- File metadata
  filename text,
  title text,
  description text,
  content_type text,
  file_size bigint,
  s3_key text,

  -- Ownership and audit
  created_by uuid, -- FK to be added after users table
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  -- Processing status
  status text NOT NULL DEFAULT 'UPLOADING', -- UPLOADING, PROCESSING, COMPLETED, FAILED
  language text,
  category text, -- ✅ CONFLICT FIX #2: Will add CHECK constraint below
  subcategory text,
  priority integer,
  confidence numeric,

  -- AI Processing outputs (JSONB columns)
  extracted_text text,
  ocr_result jsonb DEFAULT '{}'::jsonb,
  classification_result jsonb DEFAULT '{}'::jsonb,
  extraction_result jsonb DEFAULT '{}'::jsonb,
  priority_result jsonb DEFAULT '{}'::jsonb,
  summary_result jsonb DEFAULT '{}'::jsonb,

  -- Error tracking
  error_message text,
  summary text,
  metadata jsonb DEFAULT '{}'::jsonb,

  -- Versioning
  current_version_id uuid,

  -- Role-based workflow (from 004_role_based_assignments)
  assigned_to uuid,
  assigned_by uuid,
  department text, -- ✅ CONFLICT FIX #3: Will add validation trigger below
  assignment_date timestamptz,
  last_activity_at timestamptz DEFAULT now(),
  notification_sent boolean DEFAULT false,

  -- Stuck document detection (from 005stuck)
  last_status_update timestamptz DEFAULT now(),
  last_user_activity timestamptz DEFAULT now(),
  stuck_flag boolean DEFAULT false,
  stuck_reason text,
  stuck_detected_at timestamptz,
  deadline timestamptz,

  -- RAG indexing (from 002_add_rag)
  is_rag_indexed boolean DEFAULT false,
  chunk_count integer DEFAULT 0,

  UNIQUE (tenant_id, id)
);

-- ✅ CONFLICT FIX #2: Add category validation constraint
ALTER TABLE public.documents 
DROP CONSTRAINT IF EXISTS check_valid_category;

ALTER TABLE public.documents 
ADD CONSTRAINT check_valid_category 
CHECK (category IS NULL OR category IN (
  'Engineering', 
  'Maintenance', 
  'Safety', 
  'Financial', 
  'Regulatory', 
  'HR', 
  'Legal', 
  'Operational'
));

-- =====================================================================
-- 3. DOCUMENT VERSIONS TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.document_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  s3_key text,
  storage_provider text NOT NULL DEFAULT 'supabase',
  sha256 text,
  mime_type text,
  size_bytes bigint,
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  uploader_id uuid, -- FK to users, added after users table
  metadata jsonb DEFAULT '{}'::jsonb
);

-- =====================================================================
-- 4. ENTITIES TABLE (Structured extraction)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.entities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  entity_value text NOT NULL,
  value_normalized text,
  confidence numeric,
  span jsonb,
  raw jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================================
-- 5. EMBEDDINGS TABLE (Vector metadata)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.embeddings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  segment_id text,
  vector_id text,
  pinecone_namespace text,
  dims integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- =====================================================================
-- 6. FILE HASHES TABLE (Deduplication)
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.file_hashes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sha256 text UNIQUE NOT NULL,
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================================
-- 7. PERMISSIONS TABLE
-- =====================================================================
CREATE TABLE IF NOT EXISTS public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name text NOT NULL,
  resource text NOT NULL,
  actions text[],
  condition jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================================
-- 8. RAG TABLES (from 002_add_rag_tables.sql)
-- =====================================================================

-- Chat conversations
CREATE TABLE IF NOT EXISTS public.chat_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid, -- FK to auth.users
  title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- Chat messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL,
  retrieved_document_ids uuid[],
  tokens_used integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- Document chunks
CREATE TABLE IF NOT EXISTS public.document_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL,
  chunk_text text NOT NULL,
  vector_id text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(document_id, chunk_index)
);

-- =====================================================================
-- 9. USERS TABLE (from 003_users_and_rbac.sql)
-- =====================================================================
-- ✅ CONFLICT FIX #1: Changed 'officer' to 'executive' everywhere

CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  name text NOT NULL,

  -- ✅ Role values: admin, manager, executive, staff, viewer (was "officer")
  role text NOT NULL DEFAULT 'staff',
  
  -- Departments: OPERATIONS, ENGINEERING, FINANCE, SAFETY, HR, IT, LEGAL, ADMINISTRATION, MAINTENANCE
  department text NOT NULL DEFAULT 'ADMINISTRATION',

  -- Optional fields
  employee_id text UNIQUE,
  designation text,
  phone text,
  avatar_url text,
  status text NOT NULL DEFAULT 'active',

  -- Timestamps
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);

-- =====================================================================
-- 10. NOTIFICATIONS TABLES (from 005_notifications.sql)
-- =====================================================================

-- Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  title text NOT NULL,
  message text NOT NULL,
  notification_type text NOT NULL DEFAULT 'info',
  
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  document_title text,
  
  priority integer NOT NULL DEFAULT 5,
  category text,
  channels text[] DEFAULT ARRAY['in_app'],
  
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  action_url text,
  metadata jsonb DEFAULT '{}'::jsonb,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Notification preferences
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  enable_in_app boolean NOT NULL DEFAULT true,
  enable_email boolean NOT NULL DEFAULT true,
  enable_sms boolean NOT NULL DEFAULT false,
  
  email_priority_threshold integer NOT NULL DEFAULT 7,
  sms_priority_threshold integer NOT NULL DEFAULT 9,
  
  subscribed_categories text[] DEFAULT ARRAY['SAFETY', 'ENGINEERING', 'FINANCIAL', 'MAINTENANCE', 'HR', 'LEGAL', 'OPERATIONAL'],
  
  quiet_hours_start time,
  quiet_hours_end time,
  quiet_hours_timezone text DEFAULT 'Asia/Kolkata',
  
  enable_daily_digest boolean NOT NULL DEFAULT false,
  digest_time time DEFAULT '09:00:00',
  
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  UNIQUE (user_id)
);

-- =====================================================================
-- 11. WORKFLOW TABLES (from 005stuck_document_detection.sql)
-- =====================================================================

-- Workflow thresholds
CREATE TABLE IF NOT EXISTS public.workflow_thresholds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  department text,
  priority_level integer DEFAULT 5,
  from_status text NOT NULL,
  to_status text NOT NULL,
  max_hours integer NOT NULL DEFAULT 48,
  inactivity_hours integer DEFAULT 24,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  UNIQUE (category, department, priority_level, from_status, to_status)
);

-- Activity log
CREATE TABLE IF NOT EXISTS public.activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  details jsonb DEFAULT '{}'::jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Stuck document escalations
CREATE TABLE IF NOT EXISTS public.stuck_document_escalations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  escalation_level integer NOT NULL DEFAULT 1,
  escalated_to uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  escalated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reason text NOT NULL,
  status text DEFAULT 'PENDING',
  created_at timestamptz NOT NULL DEFAULT now(),
  acknowledged_at timestamptz,
  resolved_at timestamptz
);

-- Stuck document notifications preferences
CREATE TABLE IF NOT EXISTS public.stuck_document_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  department text,
  notification_type text NOT NULL,
  enabled boolean DEFAULT true,
  threshold_hours integer DEFAULT 24,
  created_at timestamptz NOT NULL DEFAULT now(),
  
  UNIQUE (user_id, department, notification_type)
);

-- =====================================================================
-- 12. UPDATE FOREIGN KEYS FOR DOCUMENTS TABLE
-- =====================================================================

-- Add FK constraints to auth.users (now that users table exists)
ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_created_by_fkey;
ALTER TABLE public.documents 
  ADD CONSTRAINT documents_created_by_fkey 
  FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_assigned_to_fkey;
ALTER TABLE public.documents 
  ADD CONSTRAINT documents_assigned_to_fkey 
  FOREIGN KEY (assigned_to) REFERENCES auth.users(id) ON DELETE SET NULL;

ALTER TABLE public.documents DROP CONSTRAINT IF EXISTS documents_assigned_by_fkey;
ALTER TABLE public.documents 
  ADD CONSTRAINT documents_assigned_by_fkey 
  FOREIGN KEY (assigned_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- Update document_versions FK
ALTER TABLE public.document_versions DROP CONSTRAINT IF EXISTS document_versions_uploader_id_fkey;
ALTER TABLE public.document_versions 
  ADD CONSTRAINT document_versions_uploader_id_fkey 
  FOREIGN KEY (uploader_id) REFERENCES public.users(id) ON DELETE SET NULL;

-- Update chat_conversations FK
ALTER TABLE public.chat_conversations DROP CONSTRAINT IF EXISTS chat_conversations_user_id_fkey;
ALTER TABLE public.chat_conversations 
  ADD CONSTRAINT chat_conversations_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- =====================================================================
-- 13. INDEXES (Performance optimization)
-- =====================================================================

-- Documents indexes
CREATE INDEX IF NOT EXISTS idx_documents_status ON public.documents (status);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON public.documents (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_category ON public.documents (category);
CREATE INDEX IF NOT EXISTS idx_documents_priority ON public.documents (priority);
CREATE INDEX IF NOT EXISTS idx_documents_created_by ON public.documents (created_by);
CREATE INDEX IF NOT EXISTS idx_documents_assigned_to ON public.documents (assigned_to);
CREATE INDEX IF NOT EXISTS idx_documents_department ON public.documents (department);
CREATE INDEX IF NOT EXISTS idx_documents_status_assigned ON public.documents (status, assigned_to);
CREATE INDEX IF NOT EXISTS idx_documents_assignment_date ON public.documents (assignment_date);
CREATE INDEX IF NOT EXISTS idx_documents_stuck_flag ON public.documents (stuck_flag);
CREATE INDEX IF NOT EXISTS idx_documents_last_status_update ON public.documents (last_status_update);
CREATE INDEX IF NOT EXISTS idx_documents_last_user_activity ON public.documents (last_user_activity);
CREATE INDEX IF NOT EXISTS idx_documents_deadline ON public.documents (deadline);

-- Full-text search index
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE tablename='documents' AND indexname='idx_documents_extracted_text') THEN
    CREATE INDEX idx_documents_extracted_text ON public.documents USING gin (to_tsvector('simple', coalesce(extracted_text, '')));
  END IF;
END$$;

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

-- File hashes indexes
CREATE INDEX IF NOT EXISTS idx_file_hashes_sha256 ON public.file_hashes (sha256);

-- Permissions indexes
CREATE INDEX IF NOT EXISTS idx_permissions_role_name ON public.permissions (role_name);

-- Chat indexes
CREATE INDEX IF NOT EXISTS idx_chat_conversations_user_id ON public.chat_conversations (user_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_id ON public.chat_messages (conversation_id);

-- Document chunks indexes
CREATE INDEX IF NOT EXISTS idx_document_chunks_document_id ON public.document_chunks (document_id);
CREATE INDEX IF NOT EXISTS idx_document_chunks_vector_id ON public.document_chunks (vector_id);

-- Users indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users (email);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users (role);
CREATE INDEX IF NOT EXISTS idx_users_department ON public.users (department);
CREATE INDEX IF NOT EXISTS idx_users_status ON public.users (status);

-- Notifications indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications (is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_document_id ON public.notifications (document_id);
CREATE INDEX IF NOT EXISTS idx_notifications_priority ON public.notifications (priority DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_type ON public.notifications (notification_type);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications (user_id, is_read, created_at DESC) WHERE is_read = false;

CREATE INDEX IF NOT EXISTS idx_notification_preferences_user_id ON public.notification_preferences (user_id);

-- Workflow indexes
CREATE INDEX IF NOT EXISTS idx_workflow_thresholds_category ON public.workflow_thresholds (category);
CREATE INDEX IF NOT EXISTS idx_workflow_thresholds_department ON public.workflow_thresholds (department);

-- Activity log indexes
CREATE INDEX IF NOT EXISTS idx_activity_log_doc_id ON public.activity_log (doc_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_user_id ON public.activity_log (user_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_action ON public.activity_log (action);
CREATE INDEX IF NOT EXISTS idx_activity_log_created_at ON public.activity_log (created_at);

-- Escalations indexes
CREATE INDEX IF NOT EXISTS idx_escalations_doc_id ON public.stuck_document_escalations (doc_id);
CREATE INDEX IF NOT EXISTS idx_escalations_escalated_to ON public.stuck_document_escalations (escalated_to);
CREATE INDEX IF NOT EXISTS idx_escalations_status ON public.stuck_document_escalations (status);

-- =====================================================================
-- 14. TRIGGERS & FUNCTIONS
-- =====================================================================

-- Set current version trigger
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

DROP TRIGGER IF EXISTS trg_set_current_version ON public.document_versions;
CREATE TRIGGER trg_set_current_version
AFTER INSERT ON public.document_versions
FOR EACH ROW
EXECUTE FUNCTION public.set_current_version();

-- Update modified column trigger
CREATE OR REPLACE FUNCTION public.update_modified_column()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_documents_updated_at ON public.documents;
CREATE TRIGGER trg_documents_updated_at
BEFORE UPDATE ON public.documents
FOR EACH ROW
EXECUTE FUNCTION public.update_modified_column();

-- Upsert embedding function
DROP FUNCTION IF EXISTS public.upsert_embedding(uuid, text, text, text, integer, jsonb);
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

-- Auto-create user profile trigger
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.users (id, email, name, role, department)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'staff'),
    COALESCE(NEW.raw_user_meta_data->>'department', 'ADMINISTRATION')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION handle_new_user();

-- Update user updated_at trigger
CREATE OR REPLACE FUNCTION update_user_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION update_user_updated_at();

-- Auto-assign document trigger
CREATE OR REPLACE FUNCTION auto_assign_document()
RETURNS TRIGGER AS $$
DECLARE
  staff_user_id UUID;
BEGIN
  IF NEW.status = 'PROCESSING' AND NEW.assigned_to IS NULL THEN
    SELECT u.department INTO NEW.department 
    FROM public.users u 
    WHERE u.id = NEW.created_by;
    
    SELECT u.id INTO staff_user_id
    FROM public.users u
    WHERE u.role = 'staff' 
    AND u.department = NEW.department 
    AND u.status = 'active'
    LIMIT 1;
    
    IF staff_user_id IS NOT NULL THEN
      NEW.assigned_to := staff_user_id;
      NEW.assigned_by := NEW.created_by;
      NEW.assignment_date := NOW();
      NEW.last_activity_at := NOW();
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_auto_assign_document ON public.documents;
CREATE TRIGGER trigger_auto_assign_document
  BEFORE INSERT OR UPDATE ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION auto_assign_document();

-- ✅ CONFLICT FIX #3: Department validation trigger
CREATE OR REPLACE FUNCTION validate_document_department()
RETURNS TRIGGER AS $$
DECLARE
  dept_exists boolean;
BEGIN
  -- Only validate if department is not null
  IF NEW.department IS NOT NULL THEN
    -- Check if department exists in active users
    SELECT EXISTS(
      SELECT 1 FROM public.users 
      WHERE department = NEW.department 
      AND status = 'active'
    ) INTO dept_exists;
    
    -- If department doesn't exist, set to NULL and log warning
    IF NOT dept_exists THEN
      RAISE WARNING 'Department % does not exist in active users. Setting to NULL.', NEW.department;
      NEW.department := NULL;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_validate_document_department ON public.documents;
CREATE TRIGGER trigger_validate_document_department
  BEFORE INSERT OR UPDATE ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION validate_document_department();

-- Update document activity trigger
CREATE OR REPLACE FUNCTION update_document_activity()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status != NEW.status OR OLD.updated_at != NEW.updated_at THEN
    NEW.last_activity_at := NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_document_activity ON public.documents;
CREATE TRIGGER trigger_update_document_activity
  BEFORE UPDATE ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION update_document_activity();

-- Update document timestamps (stuck detection)
CREATE OR REPLACE FUNCTION update_document_timestamps()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    NEW.last_status_update := now();
    
    IF OLD.stuck_flag = TRUE THEN
      NEW.stuck_flag := FALSE;
      NEW.stuck_reason := NULL;
      NEW.stuck_detected_at := NULL;
    END IF;
  END IF;
  
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_document_timestamps ON public.documents;
CREATE TRIGGER trg_update_document_timestamps
  BEFORE UPDATE ON public.documents
  FOR EACH ROW
  EXECUTE FUNCTION update_document_timestamps();

-- Log document activity trigger
CREATE OR REPLACE FUNCTION log_document_activity()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.documents 
  SET last_user_activity = now()
  WHERE id = NEW.doc_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_log_document_activity ON public.activity_log;
CREATE TRIGGER trg_log_document_activity
  AFTER INSERT ON public.activity_log
  FOR EACH ROW
  EXECUTE FUNCTION log_document_activity();

-- Notification triggers
CREATE OR REPLACE FUNCTION update_notifications_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_updated_at ON public.notifications;
CREATE TRIGGER trg_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION update_notifications_updated_at();

DROP TRIGGER IF EXISTS trg_notification_preferences_updated_at ON public.notification_preferences;
CREATE TRIGGER trg_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_notifications_updated_at();

CREATE OR REPLACE FUNCTION set_notification_read_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.is_read = true AND OLD.is_read = false THEN
    NEW.read_at = now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notifications_read_at ON public.notifications;
CREATE TRIGGER trg_notifications_read_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW
  EXECUTE FUNCTION set_notification_read_at();

-- =====================================================================
-- 15. HELPER FUNCTIONS
-- =====================================================================

-- Get unread notification count
CREATE OR REPLACE FUNCTION get_unread_notification_count(target_user_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  unread_count integer;
BEGIN
  SELECT COUNT(*)::integer INTO unread_count
  FROM public.notifications
  WHERE user_id = target_user_id AND is_read = false;
  RETURN unread_count;
END;
$$;

-- Mark all notifications as read
CREATE OR REPLACE FUNCTION mark_all_notifications_read(target_user_id uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  updated_count integer;
BEGIN
  UPDATE public.notifications
  SET is_read = true, read_at = now(), updated_at = now()
  WHERE user_id = target_user_id AND is_read = false;
  GET DIAGNOSTICS updated_count = ROW_COUNT;
  RETURN updated_count;
END;
$$;

-- Create default notification preferences
CREATE OR REPLACE FUNCTION create_default_notification_preferences(target_user_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  pref_id uuid;
BEGIN
  INSERT INTO public.notification_preferences (user_id)
  VALUES (target_user_id)
  ON CONFLICT (user_id) DO NOTHING
  RETURNING id INTO pref_id;
  RETURN pref_id;
END;
$$;

-- Get document threshold
CREATE OR REPLACE FUNCTION get_document_threshold(
  p_category text,
  p_department text,
  p_priority integer,
  p_from_status text,
  p_to_status text
) RETURNS TABLE (max_hours integer, inactivity_hours integer) AS $$
BEGIN
  RETURN QUERY
  SELECT wt.max_hours, wt.inactivity_hours
  FROM public.workflow_thresholds wt
  WHERE wt.category = p_category
  AND (wt.department = p_department OR wt.department IS NULL)
  AND (wt.priority_level = p_priority OR wt.priority_level IS NULL)
  AND wt.from_status = p_from_status
  AND wt.to_status = p_to_status
  ORDER BY 
    CASE WHEN wt.department = p_department THEN 1 ELSE 2 END,
    CASE WHEN wt.priority_level = p_priority THEN 1 ELSE 2 END
  LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT 48::integer, 24::integer;
  END IF;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- 16. VIEWS
-- =====================================================================

-- Documents overview view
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

-- User profiles view
CREATE OR REPLACE VIEW v_user_profiles AS
SELECT
  id, email, name, employee_id, role, department,
  designation, phone, avatar_url, status,
  created_at, updated_at, last_login_at
FROM public.users
WHERE status = 'active';

-- Document assignments view
CREATE OR REPLACE VIEW document_assignments AS
SELECT 
  d.*,
  creator.email as created_by_email,
  creator.name as created_by_name,
  creator.role as created_by_role,
  assignee.email as assigned_to_email,
  assignee.name as assigned_to_name,
  assignee.role as assigned_to_role,
  assigner.email as assigned_by_email,
  assigner.name as assigned_by_name
FROM public.documents d
LEFT JOIN public.users creator ON d.created_by = creator.id
LEFT JOIN public.users assignee ON d.assigned_to = assignee.id  
LEFT JOIN public.users assigner ON d.assigned_by = assigner.id;

-- Notifications with user details
CREATE OR REPLACE VIEW public.v_notifications_with_user AS
SELECT
  n.*,
  u.email as user_email,
  u.name as user_name,
  u.role as user_role,
  u.department as user_department
FROM public.notifications n
LEFT JOIN public.users u ON u.id = n.user_id;

-- Unread notification counts
CREATE OR REPLACE VIEW public.v_unread_notification_counts AS
SELECT
  user_id,
  COUNT(*) as unread_count,
  MAX(created_at) as latest_notification_at
FROM public.notifications
WHERE is_read = false
GROUP BY user_id;

-- Stuck documents view
CREATE OR REPLACE VIEW public.stuck_documents_view AS
SELECT 
  d.id, d.filename, d.title, d.category, d.department,
  d.status, d.priority, d.assigned_to,
  u.email as assigned_email, d.deadline,
  d.stuck_flag, d.stuck_reason, d.stuck_detected_at,
  EXTRACT(EPOCH FROM (now() - d.stuck_detected_at)) / 3600 as hours_stuck,
  d.last_status_update, d.last_user_activity, d.created_at
FROM public.documents d
LEFT JOIN auth.users u ON d.assigned_to = u.id
WHERE d.stuck_flag = TRUE
ORDER BY d.stuck_detected_at DESC;

-- =====================================================================
-- 17. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================================

-- Enable RLS on tables
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

-- Documents policies
DROP POLICY IF EXISTS documents_insert_authenticated ON public.documents;
CREATE POLICY documents_insert_authenticated ON public.documents
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

DROP POLICY IF EXISTS documents_select_owner ON public.documents;
CREATE POLICY documents_select_owner ON public.documents
  FOR SELECT
  USING (created_by = auth.uid());

DROP POLICY IF EXISTS documents_update_owner ON public.documents;
CREATE POLICY documents_update_owner ON public.documents
  FOR UPDATE
  USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS documents_admins ON public.documents;
CREATE POLICY documents_admins ON public.documents
  FOR ALL
  USING (
    COALESCE(current_setting('request.jwt.claims', true)::json->>'role','') = 'admin'
  )
  WITH CHECK (
    COALESCE(current_setting('request.jwt.claims', true)::json->>'role','') = 'admin'
  );

-- Document versions policies
DROP POLICY IF EXISTS document_versions_select_owner ON public.document_versions;
CREATE POLICY document_versions_select_owner ON public.document_versions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = public.document_versions.document_id AND d.created_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS document_versions_insert_owner ON public.document_versions;
CREATE POLICY document_versions_insert_owner ON public.document_versions
  FOR INSERT
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = public.document_versions.document_id AND d.created_by = auth.uid()
    )
  );

-- Entities policies
DROP POLICY IF EXISTS entities_select_owner ON public.entities;
CREATE POLICY entities_select_owner ON public.entities
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = public.entities.document_id AND d.created_by = auth.uid()
    )
  );

-- Embeddings policies
DROP POLICY IF EXISTS embeddings_select_owner ON public.embeddings;
CREATE POLICY embeddings_select_owner ON public.embeddings
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.documents d
      WHERE d.id = public.embeddings.document_id AND d.created_by = auth.uid()
    )
  );

-- Chat policies
DROP POLICY IF EXISTS chat_conversations_owner ON public.chat_conversations;
CREATE POLICY chat_conversations_owner ON public.chat_conversations
  FOR ALL USING (user_id = auth.uid());

DROP POLICY IF EXISTS chat_messages_owner ON public.chat_messages;
CREATE POLICY chat_messages_owner ON public.chat_messages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.chat_conversations c
      WHERE c.id = chat_messages.conversation_id AND c.user_id = auth.uid()
    )
  );

-- Users policies (✅ Fixed from 006_fix_users_rls_recursion)
DROP POLICY IF EXISTS users_select_own ON public.users;
CREATE POLICY users_select_own ON public.users
  FOR SELECT
  USING (id = auth.uid());

DROP POLICY IF EXISTS users_select_admin ON public.users;
CREATE POLICY users_select_admin ON public.users
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auth.users au
      WHERE au.id = auth.uid()
      AND (
        au.raw_user_meta_data->>'role' = 'admin'
        OR au.raw_app_meta_data->>'role' = 'admin'
      )
    )
  );

DROP POLICY IF EXISTS users_insert_own ON public.users;
CREATE POLICY users_insert_own ON public.users
  FOR INSERT
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS users_update_own ON public.users;
CREATE POLICY users_update_own ON public.users
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS users_update_admin ON public.users;
CREATE POLICY users_update_admin ON public.users
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM auth.users au
      WHERE au.id = auth.uid()
      AND (
        au.raw_user_meta_data->>'role' = 'admin'
        OR au.raw_app_meta_data->>'role' = 'admin'
      )
    )
  );

-- Notifications policies
DROP POLICY IF EXISTS notifications_select_own ON public.notifications;
CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS notifications_update_own ON public.notifications;
CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS notifications_insert_service ON public.notifications;
CREATE POLICY notifications_insert_service ON public.notifications
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS notifications_admin ON public.notifications;
CREATE POLICY notifications_admin ON public.notifications
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM auth.users au
      WHERE au.id = auth.uid()
      AND (
        au.raw_user_meta_data->>'role' = 'admin'
        OR au.raw_app_meta_data->>'role' = 'admin'
      )
    )
  );

DROP POLICY IF EXISTS notification_preferences_own ON public.notification_preferences;
CREATE POLICY notification_preferences_own ON public.notification_preferences
  FOR ALL
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- =====================================================================
-- 18. SEED DATA
-- =====================================================================

-- Insert default workflow thresholds
INSERT INTO public.workflow_thresholds (category, department, from_status, to_status, max_hours, inactivity_hours) VALUES
('OPERATIONAL', NULL, 'UPLOADING', 'PROCESSING', 2, 1),
('OPERATIONAL', NULL, 'PROCESSING', 'COMPLETED', 24, 8),
('ADMINISTRATIVE', NULL, 'UPLOADING', 'PROCESSING', 4, 2),
('ADMINISTRATIVE', NULL, 'PROCESSING', 'COMPLETED', 48, 12),
('SAFETY', NULL, 'UPLOADING', 'PROCESSING', 1, 0.5),
('SAFETY', NULL, 'PROCESSING', 'COMPLETED', 12, 4),
('MAINTENANCE', NULL, 'UPLOADING', 'PROCESSING', 6, 2),
('MAINTENANCE', NULL, 'PROCESSING', 'COMPLETED', 72, 24),
('ENGINEERING', NULL, 'UPLOADING', 'PROCESSING', 8, 4),
('ENGINEERING', NULL, 'PROCESSING', 'COMPLETED', 96, 24)
ON CONFLICT (category, department, priority_level, from_status, to_status) DO NOTHING;

-- =====================================================================
-- 19. CREATE DEMO USERS
-- =====================================================================
-- ✅ CONFLICT FIX #1: All "officer" roles changed to "executive"

-- Helper function to create auth users
CREATE OR REPLACE FUNCTION create_auth_user(
  user_email text,
  user_password text,
  user_name text DEFAULT NULL
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  new_user_id uuid;
  encrypted_pw text;
BEGIN
  SELECT id INTO new_user_id FROM auth.users WHERE email = user_email;
  IF new_user_id IS NOT NULL THEN
    RAISE NOTICE 'User % already exists with ID %', user_email, new_user_id;
    RETURN new_user_id;
  END IF;

  new_user_id := gen_random_uuid();
  encrypted_pw := crypt(user_password, gen_salt('bf'));

  INSERT INTO auth.users (
    id, instance_id, email, encrypted_password,
    email_confirmed_at, created_at, updated_at,
    raw_app_meta_data, raw_user_meta_data,
    is_super_admin, role, aud,
    confirmation_token, recovery_token,
    email_change_token_new, email_change
  ) VALUES (
    new_user_id,
    '00000000-0000-0000-0000-000000000000',
    user_email,
    encrypted_pw,
    now(), now(), now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    COALESCE(jsonb_build_object('name', user_name), '{}'::jsonb),
    false, 'authenticated', 'authenticated',
    '', '', '', ''
  );

  RAISE NOTICE 'Created user % with ID %', user_email, new_user_id;
  RETURN new_user_id;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Error creating user %: %', user_email, SQLERRM;
    RETURN NULL;
END;
$$;

-- Create demo users
SELECT create_auth_user('admin@kmrl.gov.in', 'Demo@123', 'System Admin');
SELECT create_auth_user('md@kmrl.gov.in', 'Demo@123', 'Dr. Rajesh Kumar');
SELECT create_auth_user('engg.manager@kmrl.gov.in', 'Demo@123', 'Arun Menon');
SELECT create_auth_user('safety@kmrl.gov.in', 'Demo@123', 'Priya Nair');
SELECT create_auth_user('finance.manager@kmrl.gov.in', 'Demo@123', 'Deepika Sharma');
SELECT create_auth_user('ops.staff@kmrl.gov.in', 'Demo@123', 'Vikram Singh');
SELECT create_auth_user('maint.staff@kmrl.gov.in', 'Demo@123', 'Suresh Kumar');
SELECT create_auth_user('hr@kmrl.gov.in', 'Demo@123', 'Anjali Menon');
SELECT create_auth_user('legal@kmrl.gov.in', 'Demo@123', 'Adv. Ramesh Pillai');
SELECT create_auth_user('viewer@kmrl.gov.in', 'Demo@123', 'Guest User');

-- Wait for trigger to complete
SELECT pg_sleep(1);

-- Update user profiles (✅ All "officer" changed to "executive")
UPDATE public.users SET
  name = 'System Admin', employee_id = 'KMRL-ADMIN-001',
  role = 'admin', department = 'IT',
  designation = 'System Administrator',
  phone = '+91-484-2206000', status = 'active'
WHERE email = 'admin@kmrl.gov.in';

UPDATE public.users SET
  name = 'Dr. Rajesh Kumar', employee_id = 'KMRL-EXEC-001',
  role = 'manager', department = 'ADMINISTRATION',
  designation = 'Managing Director',
  phone = '+91-484-2206001', status = 'active'
WHERE email = 'md@kmrl.gov.in';

UPDATE public.users SET
  name = 'Arun Menon', employee_id = 'KMRL-2019-0142',
  role = 'manager', department = 'ENGINEERING',
  designation = 'Chief Engineer - Civil',
  phone = '+91-484-2206020', status = 'active'
WHERE email = 'engg.manager@kmrl.gov.in';

-- ✅ Safety Officer: officer → executive
UPDATE public.users SET
  name = 'Priya Nair', employee_id = 'KMRL-2020-0087',
  role = 'executive', department = 'SAFETY',
  designation = 'Safety Officer',
  phone = '+91-484-2206030', status = 'active'
WHERE email = 'safety@kmrl.gov.in';

UPDATE public.users SET
  name = 'Deepika Sharma', employee_id = 'KMRL-2018-0034',
  role = 'manager', department = 'FINANCE',
  designation = 'Finance Manager',
  phone = '+91-484-2206040', status = 'active'
WHERE email = 'finance.manager@kmrl.gov.in';

UPDATE public.users SET
  name = 'Vikram Singh', employee_id = 'KMRL-2021-0156',
  role = 'staff', department = 'OPERATIONS',
  designation = 'Operations Supervisor',
  phone = '+91-484-2206050', status = 'active'
WHERE email = 'ops.staff@kmrl.gov.in';

UPDATE public.users SET
  name = 'Suresh Kumar', employee_id = 'KMRL-2022-0201',
  role = 'staff', department = 'MAINTENANCE',
  designation = 'Maintenance Technician',
  phone = '+91-484-2206060', status = 'active'
WHERE email = 'maint.staff@kmrl.gov.in';

-- ✅ HR Officer: officer → executive
UPDATE public.users SET
  name = 'Anjali Menon', employee_id = 'KMRL-2019-0098',
  role = 'executive', department = 'HR',
  designation = 'HR Officer',
  phone = '+91-484-2206070', status = 'active'
WHERE email = 'hr@kmrl.gov.in';

-- ✅ Legal Advisor: officer → executive
UPDATE public.users SET
  name = 'Adv. Ramesh Pillai', employee_id = 'KMRL-2017-0012',
  role = 'executive', department = 'LEGAL',
  designation = 'Legal Advisor',
  phone = '+91-484-2206080', status = 'active'
WHERE email = 'legal@kmrl.gov.in';

UPDATE public.users SET
  name = 'Guest User', employee_id = 'KMRL-GUEST-001',
  role = 'viewer', department = 'ADMINISTRATION',
  designation = 'Guest', status = 'active'
WHERE email = 'viewer@kmrl.gov.in';

-- Create notification preferences for all users
INSERT INTO public.notification_preferences (user_id)
SELECT id FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- Cleanup helper function
DROP FUNCTION IF EXISTS create_auth_user(text, text, text);

-- =====================================================================
-- 20. RECORD MIGRATIONS IN HISTORY
-- =====================================================================

INSERT INTO public.migration_history (version, description, checksum) VALUES
  ('001_full_schema_for_datatrack', 'Full schema with processing columns and RLS', 'rebuild_v1'),
  ('002_add_rag_tables', 'Chat and RAG indexing tables', 'rebuild_v1'),
  ('003_users_and_rbac', 'Users table with RBAC (executive role fix)', 'rebuild_v1'),
  ('004_add_new_users', 'Demo users seeded (executive role fix)', 'rebuild_v1'),
  ('004_role_based_assignments', 'Assignment workflow columns', 'rebuild_v1'),
  ('005_notifications', 'Notifications system', 'rebuild_v1'),
  ('005stuck_document_detection', 'Stuck document detection', 'rebuild_v1'),
  ('006_fix_users_rls_recursion', 'Fixed RLS recursion issues', 'rebuild_v1'),
  ('CONFLICT_FIX_1_executive_role', 'Renamed officer to executive', 'rebuild_v1'),
  ('CONFLICT_FIX_2_category_constraint', 'Added category validation', 'rebuild_v1'),
  ('CONFLICT_FIX_3_department_validation', 'Added department validation trigger', 'rebuild_v1')
ON CONFLICT (version) DO NOTHING;

COMMIT;

-- =====================================================================
-- REBUILD COMPLETE
-- =====================================================================
-- Next steps:
-- 1. Run smoke-tests.sql to verify schema
-- 2. Update backend/frontend code to use "executive" instead of "officer"
-- 3. Test document upload with category validation
-- =====================================================================
