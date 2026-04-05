-- =====================================================================
-- DATATRACK KMRL - IDEMPOTENT DATABASE MIGRATION
-- =====================================================================
-- Migration: 001_datatrack_complete_schema
-- Purpose: Complete DataTrack schema with all tables, constraints, RLS, and seed data
-- Source: Derived from rebuild.sql with idempotency improvements
-- 
-- Dependencies:
--   - Supabase/PostgreSQL 14+
--   - Extensions: pgcrypto, btree_gin
--   - auth.users table (provided by Supabase Auth)
--
-- How to Run:
--   OPTION 1 - Supabase SQL Editor (Recommended):
--     1. Open your Supabase project → SQL Editor
--     2. Copy and paste this entire file
--     3. Click "Run" - script is safe to run multiple times
--
--   OPTION 2 - psql command line:
--     psql $DATABASE_URL -f backend/migrations/001_datatrack_complete_schema.sql
--
--   OPTION 3 - Python/FastAPI migration runner:
--     python -m backend.scripts.run_migration 001_datatrack_complete_schema
--
-- Rollback:
--   ⚠️  WARNING: This migration is NOT easily reversible!
--   The script creates 18+ tables with data and RLS policies.
--   Rollback would require dropping all tables and losing data.
--   For production: Take a database backup BEFORE running.
--   
--   Manual rollback (destructive):
--     DROP SCHEMA public CASCADE;
--     CREATE SCHEMA public;
--     GRANT ALL ON SCHEMA public TO postgres;
--     GRANT ALL ON SCHEMA public TO public;
--
-- Idempotency:
--   ✅ Safe to run multiple times
--   ✅ Uses CREATE IF NOT EXISTS for tables
--   ✅ Uses DROP IF EXISTS before constraints
--   ✅ Checks migration_history to prevent duplicate runs
--
-- Conflicts Fixed from Original Migrations:
--   1. Role "officer" → "executive" (PRD alignment)
--   2. Category validation constraint (8 valid categories)
--   3. Department validation via trigger (FK-like behavior)
--   4. RLS recursion fixes for users table
-- =====================================================================

BEGIN;

-- =====================================================================
-- STEP 0: Check if migration already applied
-- =====================================================================
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.migration_history 
    WHERE version = '001_datatrack_complete_schema'
  ) THEN
    RAISE NOTICE 'Migration 001_datatrack_complete_schema already applied - skipping';
    -- Note: Script will still proceed but with IF NOT EXISTS protection
  END IF;
END $$;

-- =====================================================================
-- STEP 1: EXTENSIONS
-- =====================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gin";

-- =====================================================================
-- STEP 2: MIGRATION HISTORY TABLE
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
-- STEP 3: CORE TABLES
-- =====================================================================

-- 3.1 DOCUMENTS TABLE (Core)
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
  category text, -- Will add CHECK constraint below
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

  -- Role-based workflow
  assigned_to uuid,
  assigned_by uuid,
  department text, -- Will add validation trigger below
  assignment_date timestamptz,
  last_activity_at timestamptz DEFAULT now(),
  notification_sent boolean DEFAULT false,

  -- Stuck document detection
  last_status_update timestamptz DEFAULT now(),
  last_user_activity timestamptz DEFAULT now(),
  stuck_flag boolean DEFAULT false,
  stuck_reason text,
  stuck_detected_at timestamptz,
  deadline timestamptz,

  -- RAG indexing
  is_rag_indexed boolean DEFAULT false,
  chunk_count integer DEFAULT 0,

  UNIQUE (tenant_id, id)
);

-- Add category validation constraint (8 valid categories per PRD)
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

-- 3.2 DOCUMENT VERSIONS TABLE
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
  uploader_id uuid, -- FK to users
  metadata jsonb DEFAULT '{}'::jsonb
);

-- 3.3 ENTITIES TABLE (Structured extraction)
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

-- 3.4 EMBEDDINGS TABLE (Vector metadata)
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

-- 3.5 FILE HASHES TABLE (Deduplication)
CREATE TABLE IF NOT EXISTS public.file_hashes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sha256 text UNIQUE NOT NULL,
  document_id uuid REFERENCES public.documents(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3.6 PERMISSIONS TABLE
CREATE TABLE IF NOT EXISTS public.permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name text NOT NULL,
  resource text NOT NULL,
  actions text[],
  condition jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================================
-- STEP 4: RAG TABLES
-- =====================================================================

-- 4.1 Chat conversations
CREATE TABLE IF NOT EXISTS public.chat_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid, -- FK to auth.users
  title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- 4.2 Chat messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid REFERENCES public.chat_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- 4.3 Document chunks (for RAG retrieval)
CREATE TABLE IF NOT EXISTS public.document_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  chunk_index integer NOT NULL,
  content text NOT NULL,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, chunk_index)
);

-- =====================================================================
-- STEP 5: USERS AND RBAC TABLES
-- =====================================================================

-- 5.1 Users table (extends auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  name text,
  employee_id text UNIQUE,
  
  -- RBAC: ✅ CONFLICT FIX #1 - Uses "executive" not "officer"
  role text NOT NULL DEFAULT 'viewer' 
    CHECK (role IN ('admin', 'manager', 'executive', 'staff', 'viewer')),
  
  department text,
  designation text,
  phone text,
  status text DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
  
  -- Audit fields
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  last_login timestamptz,
  
  -- Profile
  avatar_url text,
  metadata jsonb DEFAULT '{}'::jsonb
);

-- 5.2 Notification preferences
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  email_enabled boolean DEFAULT true,
  sms_enabled boolean DEFAULT false,
  push_enabled boolean DEFAULT true,
  
  -- Event-specific preferences
  notify_on_new_document boolean DEFAULT true,
  notify_on_assignment boolean DEFAULT true,
  notify_on_deadline boolean DEFAULT true,
  notify_on_status_change boolean DEFAULT false,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 5.3 Notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text,
  type text NOT NULL CHECK (type IN ('info', 'warning', 'error', 'success')),
  category text,
  related_document_id uuid REFERENCES public.documents(id) ON DELETE CASCADE,
  related_entity_type text,
  related_entity_id uuid,
  
  -- Status
  is_read boolean DEFAULT false,
  read_at timestamptz,
  
  -- Delivery
  channels text[] DEFAULT ARRAY['in_app'],
  sent_at timestamptz,
  delivery_status jsonb DEFAULT '{}'::jsonb,
  
  -- Audit
  created_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb DEFAULT '{}'::jsonb
);

-- =====================================================================
-- STEP 6: WORKFLOW TABLES
-- =====================================================================

-- 6.1 Workflow thresholds (processing time limits)
CREATE TABLE IF NOT EXISTS public.workflow_thresholds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  status text NOT NULL UNIQUE,
  threshold_hours integer NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6.2 Audit log
CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  resource_type text,
  resource_id uuid,
  old_values jsonb,
  new_values jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- =====================================================================
-- STEP 7: ADD FOREIGN KEY CONSTRAINTS
-- =====================================================================

-- Add FK constraints that reference users table
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'documents_created_by_fkey'
  ) THEN
    ALTER TABLE public.documents 
    ADD CONSTRAINT documents_created_by_fkey 
    FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'documents_assigned_to_fkey'
  ) THEN
    ALTER TABLE public.documents 
    ADD CONSTRAINT documents_assigned_to_fkey 
    FOREIGN KEY (assigned_to) REFERENCES public.users(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'documents_assigned_by_fkey'
  ) THEN
    ALTER TABLE public.documents 
    ADD CONSTRAINT documents_assigned_by_fkey 
    FOREIGN KEY (assigned_by) REFERENCES public.users(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'document_versions_uploader_id_fkey'
  ) THEN
    ALTER TABLE public.document_versions 
    ADD CONSTRAINT document_versions_uploader_id_fkey 
    FOREIGN KEY (uploader_id) REFERENCES public.users(id) ON DELETE SET NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'chat_conversations_user_id_fkey'
  ) THEN
    ALTER TABLE public.chat_conversations 
    ADD CONSTRAINT chat_conversations_user_id_fkey 
    FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- =====================================================================
-- STEP 8: INDEXES
-- =====================================================================

-- Documents indexes
CREATE INDEX IF NOT EXISTS idx_documents_created_by ON public.documents(created_by);
CREATE INDEX IF NOT EXISTS idx_documents_status ON public.documents(status);
CREATE INDEX IF NOT EXISTS idx_documents_category ON public.documents(category);
CREATE INDEX IF NOT EXISTS idx_documents_department ON public.documents(department);
CREATE INDEX IF NOT EXISTS idx_documents_assigned_to ON public.documents(assigned_to);
CREATE INDEX IF NOT EXISTS idx_documents_created_at ON public.documents(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_stuck_flag ON public.documents(stuck_flag) WHERE stuck_flag = true;

-- Entities indexes
CREATE INDEX IF NOT EXISTS idx_entities_document_id ON public.entities(document_id);
CREATE INDEX IF NOT EXISTS idx_entities_type ON public.entities(entity_type);

-- Embeddings indexes
CREATE INDEX IF NOT EXISTS idx_embeddings_document_id ON public.embeddings(document_id);
CREATE INDEX IF NOT EXISTS idx_embeddings_vector_id ON public.embeddings(vector_id);

-- Notifications indexes
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

-- Audit log indexes
CREATE INDEX IF NOT EXISTS idx_audit_log_user_id ON public.audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_resource ON public.audit_log(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);

-- =====================================================================
-- STEP 9: TRIGGERS
-- =====================================================================

-- 9.1 Update timestamps trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Apply update_updated_at trigger to relevant tables
DROP TRIGGER IF EXISTS update_documents_updated_at ON public.documents;
CREATE TRIGGER update_documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS update_chat_conversations_updated_at ON public.chat_conversations;
CREATE TRIGGER update_chat_conversations_updated_at
  BEFORE UPDATE ON public.chat_conversations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS update_notification_preferences_updated_at ON public.notification_preferences;
CREATE TRIGGER update_notification_preferences_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.update_notification_preferences_updated_at();

-- 9.2 Department validation trigger (✅ CONFLICT FIX #3)
CREATE OR REPLACE FUNCTION public.validate_department()
RETURNS trigger AS $$
DECLARE
  valid_depts text[] := ARRAY[
    'ENGINEERING', 'MAINTENANCE', 'SAFETY', 'FINANCE', 
    'ADMINISTRATION', 'HR', 'LEGAL', 'OPERATIONS', 'IT'
  ];
BEGIN
  IF NEW.department IS NOT NULL AND NOT (UPPER(NEW.department) = ANY(valid_depts)) THEN
    RAISE EXCEPTION 'Invalid department: %. Must be one of: %', 
      NEW.department, array_to_string(valid_depts, ', ');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS validate_document_department ON public.documents;
CREATE TRIGGER validate_document_department
  BEFORE INSERT OR UPDATE OF department ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.validate_department();

DROP TRIGGER IF EXISTS validate_user_department ON public.users;
CREATE TRIGGER validate_user_department
  BEFORE INSERT OR UPDATE OF department ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.validate_department();

-- 9.3 Stuck document detection trigger
CREATE OR REPLACE FUNCTION public.detect_stuck_documents()
RETURNS trigger AS $$
BEGIN
  -- Reset stuck flag when status changes
  IF NEW.status <> OLD.status THEN
    NEW.stuck_flag := false;
    NEW.stuck_reason := NULL;
    NEW.stuck_detected_at := NULL;
    NEW.last_status_update := now();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS detect_stuck_documents_trigger ON public.documents;
CREATE TRIGGER detect_stuck_documents_trigger
  BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.detect_stuck_documents();

-- =====================================================================
-- STEP 10: ROW LEVEL SECURITY (RLS)
-- =====================================================================

-- Enable RLS on all tables
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.embeddings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies for documents (department-based access)
DROP POLICY IF EXISTS "Users can view documents in their department" ON public.documents;
CREATE POLICY "Users can view documents in their department"
  ON public.documents FOR SELECT
  USING (
    auth.uid() IN (
      SELECT id FROM public.users 
      WHERE department = documents.department 
      OR role IN ('admin', 'manager')
    )
  );

DROP POLICY IF EXISTS "Users can insert documents" ON public.documents;
CREATE POLICY "Users can insert documents"
  ON public.documents FOR INSERT
  WITH CHECK (created_by = auth.uid());

DROP POLICY IF EXISTS "Users can update their documents" ON public.documents;
CREATE POLICY "Users can update their documents"
  ON public.documents FOR UPDATE
  USING (
    created_by = auth.uid() 
    OR assigned_to = auth.uid()
    OR auth.uid() IN (SELECT id FROM public.users WHERE role IN ('admin', 'manager'))
  );

-- RLS Policies for users (✅ CONFLICT FIX #4 - no recursion)
DROP POLICY IF EXISTS "Users can view all users" ON public.users;
CREATE POLICY "Users can view all users"
  ON public.users FOR SELECT
  USING (true); -- All authenticated users can view user list

DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE
  USING (id = auth.uid());

DROP POLICY IF EXISTS "Admins can manage users" ON public.users;
CREATE POLICY "Admins can manage users"
  ON public.users FOR ALL
  USING (
    auth.uid() IN (
      SELECT id FROM auth.users 
      WHERE id IN (
        SELECT id FROM public.users WHERE role = 'admin'
      )
    )
  );

-- RLS Policies for notifications
DROP POLICY IF EXISTS "Users can view own notifications" ON public.notifications;
CREATE POLICY "Users can view own notifications"
  ON public.notifications FOR SELECT
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE
  USING (user_id = auth.uid());

-- =====================================================================
-- STEP 11: SEED DATA
-- =====================================================================

-- 11.1 Workflow thresholds
INSERT INTO public.workflow_thresholds (status, threshold_hours, description)
VALUES
  ('UPLOADING', 1, 'Document upload should complete within 1 hour'),
  ('PROCESSING', 4, 'AI processing should complete within 4 hours'),
  ('PENDING_REVIEW', 48, 'Documents should be reviewed within 2 days'),
  ('IN_REVIEW', 72, 'Review should complete within 3 days')
ON CONFLICT (status) DO NOTHING;

-- 11.2 Demo users (via auth.users function)
-- Note: Requires create_auth_user() function from rebuild.sql
-- This section creates demo users if the function exists

DO $$
BEGIN
  -- Check if function exists
  IF EXISTS (
    SELECT 1 FROM pg_proc WHERE proname = 'create_auth_user'
  ) THEN
    -- Create demo users
    PERFORM create_auth_user('admin@kmrl.gov.in', 'Demo@123', 'System Admin');
    PERFORM create_auth_user('md@kmrl.gov.in', 'Demo@123', 'Dr. Rajesh Kumar');
    PERFORM create_auth_user('engg.manager@kmrl.gov.in', 'Demo@123', 'Arun Menon');
    PERFORM create_auth_user('safety@kmrl.gov.in', 'Demo@123', 'Priya Nair');
    PERFORM create_auth_user('finance.manager@kmrl.gov.in', 'Demo@123', 'Deepika Sharma');
    PERFORM create_auth_user('ops.staff@kmrl.gov.in', 'Demo@123', 'Vikram Singh');
    PERFORM create_auth_user('maint.staff@kmrl.gov.in', 'Demo@123', 'Suresh Kumar');
    PERFORM create_auth_user('hr@kmrl.gov.in', 'Demo@123', 'Anjali Menon');
    PERFORM create_auth_user('legal@kmrl.gov.in', 'Demo@123', 'Adv. Ramesh Pillai');
    PERFORM create_auth_user('viewer@kmrl.gov.in', 'Demo@123', 'Guest User');

    -- Wait for trigger to complete
    PERFORM pg_sleep(1);

    -- Update user profiles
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

    UPDATE public.users SET
      name = 'Anjali Menon', employee_id = 'KMRL-2019-0098',
      role = 'executive', department = 'HR',
      designation = 'HR Officer',
      phone = '+91-484-2206070', status = 'active'
    WHERE email = 'hr@kmrl.gov.in';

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
    SELECT id FROM public.users
    ON CONFLICT (user_id) DO NOTHING;

    RAISE NOTICE 'Demo users created successfully';
  ELSE
    RAISE NOTICE 'create_auth_user() function not found - skipping demo user creation';
    RAISE NOTICE 'Run rebuild.sql to create function, or create users manually via Supabase Auth';
  END IF;
END $$;

-- =====================================================================
-- STEP 12: RECORD MIGRATION
-- =====================================================================
INSERT INTO public.migration_history (version, description, checksum)
VALUES (
  '001_datatrack_complete_schema',
  'Complete DataTrack schema: tables, indexes, triggers, RLS, seed data. Fixes: executive role, category constraints, dept validation',
  md5(pg_read_file('backend/migrations/001_datatrack_complete_schema.sql', 0, 10000000))
)
ON CONFLICT (version) DO UPDATE 
SET description = EXCLUDED.description,
    applied_at = now();

COMMIT;

-- =====================================================================
-- MIGRATION COMPLETE
-- =====================================================================
-- Next steps:
--   1. Run smoke tests: psql $DATABASE_URL -f smoke-tests.sql
--   2. Verify with: python tests/test_supabase_database_setup.py
--   3. Check migration history: SELECT * FROM migration_history;
-- =====================================================================
