-- DataTrack KMRL - Complete Database Schema
-- Following ai-rules/03-supabase-conventions.md

-- =============================================================================
-- ENUMS
-- =============================================================================

CREATE TYPE user_role AS ENUM (
  'ADMIN',
  'MD',
  'DIRECTOR',
  'MANAGER',
  'SUPERVISOR',
  'ENGINEER',
  'OFFICER',
  'STAFF',
  'CONTRACTOR',
  'VIEWER'
);

CREATE TYPE department_type AS ENUM (
  'OPERATIONS',
  'ENGINEERING',
  'MAINTENANCE',
  'SAFETY',
  'FINANCE',
  'HR',
  'LEGAL',
  'IT',
  'PROCUREMENT',
  'CUSTOMER_RELATIONS'
);

CREATE TYPE document_category AS ENUM (
  'ENGINEERING',
  'MAINTENANCE',
  'SAFETY',
  'FINANCIAL',
  'REGULATORY',
  'HR',
  'LEGAL',
  'OPERATIONAL'
);

CREATE TYPE document_status AS ENUM (
  'PENDING',
  'PROCESSING',
  'COMPLETED',
  'APPROVED',
  'REJECTED',
  'DRAFT',
  'FAILED'
);

CREATE TYPE notification_type AS ENUM (
  'INFO',
  'WARNING',
  'ERROR',
  'SUCCESS',
  'URGENT',
  'DEADLINE_REMINDER'
);

CREATE TYPE compliance_status AS ENUM (
  'PENDING',
  'COMPLIANT',
  'NON_COMPLIANT',
  'OVERDUE',
  'NEEDS_REVIEW'
);

CREATE TYPE activity_type AS ENUM (
  'CREATE',
  'READ',
  'UPDATE',
  'DELETE',
  'APPROVE',
  'REJECT',
  'SHARE',
  'DOWNLOAD',
  'COMMENT'
);

-- =============================================================================
-- TABLES
-- =============================================================================

-- Users table
CREATE TABLE "user" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  role user_role NOT NULL DEFAULT 'STAFF',
  department department_type,
  avatar_url VARCHAR(500),
  phone VARCHAR(20),
  employee_id VARCHAR(50) UNIQUE,

  -- Status fields
  is_active BOOLEAN DEFAULT TRUE,
  email_verified BOOLEAN DEFAULT FALSE,

  -- Preferences
  preferences JSONB DEFAULT '{}',

  -- Audit fields
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ
);

-- Main documents table
CREATE TABLE document (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Basic info
  title VARCHAR(500) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  file_path VARCHAR(1000) NOT NULL,
  file_size BIGINT NOT NULL,
  mime_type VARCHAR(100) NOT NULL,
  file_hash VARCHAR(128) UNIQUE,

  -- Classification
  category document_category,
  subcategory VARCHAR(100),
  classification_confidence DECIMAL(3,2),

  -- Priority & routing
  priority_score INTEGER CHECK (priority_score >= 1 AND priority_score <= 10) DEFAULT 5,
  urgency_level VARCHAR(20) DEFAULT 'medium',
  department department_type,

  -- Processing status
  processing_status document_status DEFAULT 'PENDING',
  processing_started_at TIMESTAMPTZ,
  processing_completed_at TIMESTAMPTZ,
  processing_metadata JSONB DEFAULT '{}',

  -- Compliance
  compliance_required BOOLEAN DEFAULT FALSE,
  compliance_status compliance_status DEFAULT 'PENDING',
  retention_period VARCHAR(50),
  next_review_date DATE,

  -- Access control
  visibility VARCHAR(20) DEFAULT 'department', -- public, department, restricted, private
  is_confidential BOOLEAN DEFAULT FALSE,

  -- Tags and search
  tags TEXT[] DEFAULT '{}',
  search_vector TSVECTOR,

  -- Source tracking
  source_type VARCHAR(50) DEFAULT 'upload', -- upload, email, whatsapp, api
  source_metadata JSONB DEFAULT '{}',

  -- Audit fields
  created_by UUID REFERENCES "user"(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Document content (OCR and AI results)
CREATE TABLE document_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES document(id) ON DELETE CASCADE NOT NULL,

  -- OCR results
  extracted_text TEXT,
  ocr_confidence DECIMAL(3,2),
  language_detected VARCHAR(10) DEFAULT 'en',
  page_count INTEGER DEFAULT 1,

  -- AI processing results
  extracted_entities JSONB DEFAULT '{}',
  key_value_pairs JSONB DEFAULT '{}',

  -- Summaries
  summary_executive TEXT,
  summary_technical TEXT,
  ai_insights TEXT,

  -- Action items and deadlines
  action_items JSONB DEFAULT '{}',
  detected_deadlines JSONB DEFAULT '{}',

  -- Quality metrics
  processing_quality_score DECIMAL(3,2),
  quality_issues TEXT[],

  -- Audit fields
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document versions (history tracking)
CREATE TABLE document_version (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES document(id) ON DELETE CASCADE NOT NULL,

  version_number VARCHAR(20) NOT NULL,
  file_path VARCHAR(1000) NOT NULL,
  file_size BIGINT NOT NULL,
  file_hash VARCHAR(128) NOT NULL,

  -- Change tracking
  change_summary TEXT,
  change_type VARCHAR(50), -- major, minor, patch, correction

  -- Version metadata
  is_current BOOLEAN DEFAULT FALSE,
  version_metadata JSONB DEFAULT '{}',

  -- Audit fields
  created_by UUID REFERENCES "user"(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),

  UNIQUE(document_id, version_number)
);

-- Document compliance tracking
CREATE TABLE document_compliance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES document(id) ON DELETE CASCADE NOT NULL,

  -- Compliance details
  compliance_type VARCHAR(100) NOT NULL,
  regulatory_body VARCHAR(200),
  regulation_reference VARCHAR(200),

  -- Deadlines and status
  deadline_date DATE,
  compliance_status compliance_status DEFAULT 'PENDING',
  completion_date DATE,

  -- Assignment
  assigned_to UUID REFERENCES "user"(id),
  reviewer_id UUID REFERENCES "user"(id),

  -- Comments and notes
  notes TEXT,
  compliance_evidence JSONB DEFAULT '{}',

  -- Audit fields
  created_by UUID REFERENCES "user"(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document comments and collaboration
CREATE TABLE document_comment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES document(id) ON DELETE CASCADE NOT NULL,

  comment_text TEXT NOT NULL,
  comment_type VARCHAR(50) DEFAULT 'general', -- general, review, approval, question

  -- Thread support
  parent_comment_id UUID REFERENCES document_comment(id),
  thread_position INTEGER DEFAULT 0,

  -- Status tracking
  is_resolved BOOLEAN DEFAULT FALSE,
  resolved_by UUID REFERENCES "user"(id),
  resolved_at TIMESTAMPTZ,

  -- Mentions and notifications
  mentioned_users UUID[] DEFAULT '{}',

  -- Audit fields
  created_by UUID REFERENCES "user"(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);

-- Notifications system
CREATE TABLE notification (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Recipients
  user_id UUID REFERENCES "user"(id) ON DELETE CASCADE NOT NULL,

  -- Content
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  notification_type notification_type DEFAULT 'INFO',

  -- Related entities
  document_id UUID REFERENCES document(id) ON DELETE SET NULL,
  related_entity_type VARCHAR(50), -- document, user, compliance, etc.
  related_entity_id UUID,

  -- Status and actions
  is_read BOOLEAN DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  action_url VARCHAR(500),
  action_label VARCHAR(100),

  -- Delivery tracking
  delivery_channels VARCHAR[] DEFAULT '{"in_app"}', -- in_app, email, sms
  delivery_status JSONB DEFAULT '{}',

  -- Scheduling
  scheduled_for TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,

  -- Audit fields
  created_by UUID REFERENCES "user"(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User activity audit log
CREATE TABLE user_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Actor
  user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  user_email VARCHAR(255), -- Denormalized for audit trail
  user_name VARCHAR(255),

  -- Action details
  activity_type activity_type NOT NULL,
  resource_type VARCHAR(50) NOT NULL, -- document, user, notification, etc.
  resource_id UUID,

  -- Context
  description TEXT NOT NULL,
  details JSONB DEFAULT '{}',

  -- Request metadata
  ip_address INET,
  user_agent TEXT,
  session_id VARCHAR(255),

  -- Audit fields
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Partitioning helper
  activity_date DATE DEFAULT (NOW()::DATE)
);

-- Document sharing and permissions
CREATE TABLE document_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID REFERENCES document(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES "user"(id) ON DELETE CASCADE NOT NULL,

  -- Permission details
  access_type VARCHAR(20) NOT NULL, -- read, write, admin
  granted_by UUID REFERENCES "user"(id) NOT NULL,

  -- Expiration
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT TRUE,

  -- Audit fields
  created_at TIMESTAMPTZ DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES "user"(id),

  UNIQUE(document_id, user_id)
);

-- Processing jobs queue
CREATE TABLE processing_job (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Job details
  job_type VARCHAR(50) NOT NULL, -- ocr, classification, extraction, summary
  job_status VARCHAR(20) DEFAULT 'PENDING', -- pending, running, completed, failed, cancelled

  -- Related entities
  document_id UUID REFERENCES document(id) ON DELETE CASCADE,
  user_id UUID REFERENCES "user"(id),

  -- Job data
  input_data JSONB DEFAULT '{}',
  output_data JSONB DEFAULT '{}',
  error_message TEXT,

  -- Progress tracking
  progress_percent INTEGER DEFAULT 0,
  current_step VARCHAR(100),
  total_steps INTEGER,

  -- Timing
  scheduled_for TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,

  -- Resource usage
  processing_time_seconds INTEGER,
  memory_used_mb INTEGER,

  -- Retry logic
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,

  -- Priority
  priority INTEGER DEFAULT 5,

  -- Audit fields
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Analytics and caching table
CREATE TABLE analytics_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Cache key
  cache_key VARCHAR(255) UNIQUE NOT NULL,
  metric_type VARCHAR(100) NOT NULL,

  -- Scope
  department department_type,
  user_id UUID REFERENCES "user"(id),
  date_range_start DATE,
  date_range_end DATE,

  -- Cached data
  data JSONB NOT NULL,
  metadata JSONB DEFAULT '{}',

  -- Cache management
  expires_at TIMESTAMPTZ NOT NULL,
  last_updated TIMESTAMPTZ DEFAULT NOW(),

  -- Audit fields
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =============================================================================
-- ENABLE ROW LEVEL SECURITY
-- =============================================================================

ALTER TABLE "user" ENABLE ROW LEVEL SECURITY;
ALTER TABLE document ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_version ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_compliance ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_comment ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE processing_job ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_cache ENABLE ROW LEVEL SECURITY;

-- =============================================================================
-- RLS POLICIES
-- =============================================================================

-- User policies
CREATE POLICY "users_read_own_profile" ON "user"
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "users_update_own_profile" ON "user"
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "users_read_department_colleagues" ON "user"
  FOR SELECT USING (
    department = (SELECT department FROM "user" WHERE id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM "user" WHERE id = auth.uid() AND role IN ('ADMIN', 'MANAGER', 'DIRECTOR')
    )
  );

-- Document policies
CREATE POLICY "documents_read_access" ON document
  FOR SELECT USING (
    -- Own documents
    created_by = auth.uid()
    OR
    -- Department documents (if not confidential)
    (department = (SELECT department FROM "user" WHERE id = auth.uid()) AND NOT is_confidential)
    OR
    -- Explicit access granted
    EXISTS (
      SELECT 1 FROM document_access
      WHERE document_id = document.id
      AND user_id = auth.uid()
      AND is_active = TRUE
      AND (expires_at IS NULL OR expires_at > NOW())
    )
    OR
    -- Admin/Director access
    EXISTS (
      SELECT 1 FROM "user"
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'DIRECTOR', 'MD')
    )
  );

CREATE POLICY "documents_create" ON document
  FOR INSERT WITH CHECK (
    auth.role() = 'authenticated' AND created_by = auth.uid()
  );

CREATE POLICY "documents_update_own" ON document
  FOR UPDATE USING (
    created_by = auth.uid()
    OR EXISTS (
      SELECT 1 FROM "user"
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'MANAGER', 'DIRECTOR')
      AND department = document.department
    )
  );

-- Document content policies (inherit from document)
CREATE POLICY "document_content_access" ON document_content
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM document
      WHERE document.id = document_content.document_id
    )
  );

-- Notification policies
CREATE POLICY "notifications_own_only" ON notification
  FOR ALL USING (user_id = auth.uid());

-- Activity log policies (read-only for admins)
CREATE POLICY "activity_admin_read" ON user_activity
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM "user"
      WHERE id = auth.uid()
      AND role IN ('ADMIN', 'DIRECTOR')
    )
  );

CREATE POLICY "activity_create_own" ON user_activity
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- =============================================================================
-- INDEXES
-- =============================================================================

-- User table indexes
CREATE INDEX idx_user_email ON "user"(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_user_department ON "user"(department) WHERE deleted_at IS NULL;
CREATE INDEX idx_user_role ON "user"(role) WHERE deleted_at IS NULL;
CREATE INDEX idx_user_active ON "user"(is_active) WHERE deleted_at IS NULL;

-- Document table indexes
CREATE INDEX idx_document_category ON document(category) WHERE deleted_at IS NULL;
CREATE INDEX idx_document_department ON document(department) WHERE deleted_at IS NULL;
CREATE INDEX idx_document_priority ON document(priority_score DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_document_status ON document(processing_status) WHERE deleted_at IS NULL;
CREATE INDEX idx_document_created_by ON document(created_by) WHERE deleted_at IS NULL;
CREATE INDEX idx_document_created_at ON document(created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_document_file_hash ON document(file_hash) WHERE deleted_at IS NULL;

-- Composite indexes for common queries
CREATE INDEX idx_document_category_priority ON document(category, priority_score DESC, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_document_department_status ON document(department, processing_status) WHERE deleted_at IS NULL;
CREATE INDEX idx_document_compliance ON document(compliance_required, compliance_status) WHERE deleted_at IS NULL;

-- Full-text search index
CREATE INDEX idx_document_search_vector ON document USING gin(search_vector);
CREATE INDEX idx_document_tags ON document USING gin(tags);

-- Document content indexes
CREATE INDEX idx_document_content_document_id ON document_content(document_id);
CREATE INDEX idx_document_content_language ON document_content(language_detected);

-- Notification indexes
CREATE INDEX idx_notification_user_unread ON notification(user_id, is_read, created_at DESC);
CREATE INDEX idx_notification_document ON notification(document_id) WHERE document_id IS NOT NULL;
CREATE INDEX idx_notification_type ON notification(notification_type, created_at DESC);

-- Activity log indexes (partitioned by date)
CREATE INDEX idx_activity_user_date ON user_activity(user_id, activity_date DESC);
CREATE INDEX idx_activity_resource ON user_activity(resource_type, resource_id, created_at DESC);
CREATE INDEX idx_activity_date ON user_activity(activity_date DESC);

-- Processing job indexes
CREATE INDEX idx_job_status_priority ON processing_job(job_status, priority DESC, scheduled_for);
CREATE INDEX idx_job_document ON processing_job(document_id);
CREATE INDEX idx_job_type_status ON processing_job(job_type, job_status);

-- Analytics cache indexes
CREATE INDEX idx_analytics_cache_key ON analytics_cache(cache_key);
CREATE INDEX idx_analytics_cache_expires ON analytics_cache(expires_at);
CREATE INDEX idx_analytics_cache_type_dept ON analytics_cache(metric_type, department);

-- =============================================================================
-- TRIGGERS
-- =============================================================================

-- Update updated_at timestamp trigger function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_user_updated_at BEFORE UPDATE ON "user"
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_document_updated_at BEFORE UPDATE ON document
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_document_content_updated_at BEFORE UPDATE ON document_content
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_document_compliance_updated_at BEFORE UPDATE ON document_compliance
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_processing_job_updated_at BEFORE UPDATE ON processing_job
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Search vector update trigger
CREATE OR REPLACE FUNCTION update_document_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := setweight(to_tsvector('english', COALESCE(NEW.title, '')), 'A') ||
                      setweight(to_tsvector('english', COALESCE(array_to_string(NEW.tags, ' '), '')), 'B') ||
                      setweight(to_tsvector('english', COALESCE(NEW.subcategory, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER document_search_vector_update
  BEFORE INSERT OR UPDATE OF title, tags, subcategory ON document
  FOR EACH ROW EXECUTE FUNCTION update_document_search_vector();

-- =============================================================================
-- VIEWS FOR COMMON QUERIES
-- =============================================================================

-- Active documents view
CREATE VIEW active_documents AS
SELECT
  d.*,
  dc.extracted_text,
  dc.summary_executive,
  u.name as created_by_name,
  u.email as created_by_email
FROM document d
LEFT JOIN document_content dc ON d.id = dc.document_id
LEFT JOIN "user" u ON d.created_by = u.id
WHERE d.deleted_at IS NULL;

-- User dashboard stats view
CREATE VIEW user_dashboard_stats AS
SELECT
  u.id as user_id,
  u.department,
  COUNT(d.id) as total_documents,
  COUNT(d.id) FILTER (WHERE d.processing_status = 'PENDING') as pending_documents,
  COUNT(d.id) FILTER (WHERE d.priority_score >= 8) as high_priority_documents,
  COUNT(d.id) FILTER (WHERE d.created_at::date = CURRENT_DATE) as documents_today,
  COUNT(n.id) FILTER (WHERE n.is_read = FALSE) as unread_notifications
FROM "user" u
LEFT JOIN document d ON d.created_by = u.id AND d.deleted_at IS NULL
LEFT JOIN notification n ON n.user_id = u.id AND n.is_read = FALSE
WHERE u.deleted_at IS NULL
GROUP BY u.id, u.department;

-- =============================================================================
-- STORED FUNCTIONS
-- =============================================================================

-- Function to get document statistics for dashboard
CREATE OR REPLACE FUNCTION get_document_stats(
  user_id_param UUID,
  date_from DATE DEFAULT NULL,
  date_to DATE DEFAULT NULL
)
RETURNS JSON AS $$
DECLARE
  result JSON;
  user_dept department_type;
  user_role_val user_role;
BEGIN
  -- Get user department and role
  SELECT department, role INTO user_dept, user_role_val
  FROM "user" WHERE id = user_id_param;

  -- Build statistics
  WITH stats AS (
    SELECT
      COUNT(*) as total_documents,
      COUNT(*) FILTER (WHERE processing_status = 'PENDING') as pending_documents,
      COUNT(*) FILTER (WHERE priority_score >= 8) as critical_documents,
      COUNT(*) FILTER (WHERE compliance_required = TRUE AND compliance_status != 'COMPLIANT') as compliance_issues,
      AVG(priority_score) as avg_priority,
      COUNT(DISTINCT category) as categories_used
    FROM document d
    WHERE d.deleted_at IS NULL
    AND (date_from IS NULL OR d.created_at::date >= date_from)
    AND (date_to IS NULL OR d.created_at::date <= date_to)
    AND (
      user_role_val IN ('ADMIN', 'DIRECTOR', 'MD')
      OR d.department = user_dept
      OR d.created_by = user_id_param
    )
  )
  SELECT json_build_object(
    'totalDocuments', total_documents,
    'pendingDocuments', pending_documents,
    'criticalDocuments', critical_documents,
    'complianceIssues', compliance_issues,
    'avgPriority', ROUND(avg_priority, 2),
    'categoriesUsed', categories_used,
    'userDepartment', user_dept,
    'userRole', user_role_val,
    'generatedAt', NOW()
  ) INTO result FROM stats;

  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to create audit log entry
CREATE OR REPLACE FUNCTION create_audit_log(
  user_id_param UUID,
  activity_type_param activity_type,
  resource_type_param VARCHAR(50),
  resource_id_param UUID,
  description_param TEXT,
  details_param JSONB DEFAULT '{}'
)
RETURNS UUID AS $$
DECLARE
  log_id UUID;
  user_info RECORD;
BEGIN
  -- Get user info
  SELECT email, name INTO user_info
  FROM "user" WHERE id = user_id_param;

  -- Create audit log entry
  INSERT INTO user_activity (
    user_id,
    user_email,
    user_name,
    activity_type,
    resource_type,
    resource_id,
    description,
    details
  ) VALUES (
    user_id_param,
    user_info.email,
    user_info.name,
    activity_type_param,
    resource_type_param,
    resource_id_param,
    description_param,
    details_param
  ) RETURNING id INTO log_id;

  RETURN log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================================================
-- STORAGE BUCKETS
-- =============================================================================

-- Create storage bucket for documents
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'documents',
  'documents',
  false,
  52428800, -- 50MB limit
  ARRAY['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png', 'text/plain']
);

-- Storage RLS policies
CREATE POLICY "Users can upload to their folder" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'documents'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can read accessible files" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'documents'
    AND (
      auth.uid()::text = (storage.foldername(name))[1]
      OR EXISTS (
        SELECT 1 FROM document d
        WHERE d.file_path = name
        AND (
          d.created_by = auth.uid()
          OR d.department = (SELECT department FROM "user" WHERE id = auth.uid())
          OR EXISTS (
            SELECT 1 FROM document_access da
            WHERE da.document_id = d.id
            AND da.user_id = auth.uid()
            AND da.is_active = TRUE
          )
        )
      )
    )
  );

-- =============================================================================
-- DEMO DATA SEEDING (Optional)
-- =============================================================================

-- Insert demo departments and roles (for development)

INSERT INTO "user" (email, name, role, department, employee_id) VALUES
  ('admin@kmrl.gov.in', 'System Administrator', 'ADMIN', 'IT', 'EMP001'),
  ('director.ops@kmrl.gov.in', 'Operations Director', 'DIRECTOR', 'OPERATIONS', 'EMP002'),
  ('manager.safety@kmrl.gov.in', 'Safety Manager', 'MANAGER', 'SAFETY', 'EMP003'),
  ('engineer.civil@kmrl.gov.in', 'Civil Engineer', 'ENGINEER', 'ENGINEERING', 'EMP004'),
  ('officer.finance@kmrl.gov.in', 'Finance Officer', 'OFFICER', 'FINANCE', 'EMP005');

-- =============================================================================
-- TYPE GENERATION COMMAND
-- =============================================================================

-- Run this command to generate TypeScript types:
-- npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.types.ts

COMMENT ON SCHEMA public IS 'DataTrack KMRL Document Management System - Complete Database Schema';
