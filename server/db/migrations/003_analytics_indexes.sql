-- Analytics Performance Indexes Migration
-- Optimizes query performance for analytics dashboards

-- ============================================================================
-- Document table indexes
-- ============================================================================

-- Index for date range queries (most common in analytics)
CREATE INDEX IF NOT EXISTS idx_document_created_at
ON "document" (created_at DESC)
WHERE deleted_at IS NULL;

-- Index for department filtering
CREATE INDEX IF NOT EXISTS idx_document_department
ON "document" (department)
WHERE deleted_at IS NULL;

-- Index for category filtering
CREATE INDEX IF NOT EXISTS idx_document_category
ON "document" (category)
WHERE deleted_at IS NULL;

-- Index for processing status queries
CREATE INDEX IF NOT EXISTS idx_document_processing_status
ON "document" (processing_status)
WHERE deleted_at IS NULL;

-- Index for priority queries
CREATE INDEX IF NOT EXISTS idx_document_priority_score
ON "document" (priority_score DESC)
WHERE deleted_at IS NULL;

-- Composite index for common analytics queries (department + date)
CREATE INDEX IF NOT EXISTS idx_document_dept_date
ON "document" (department, created_at DESC)
WHERE deleted_at IS NULL;

-- Composite index for category + date queries
CREATE INDEX IF NOT EXISTS idx_document_cat_date
ON "document" (category, created_at DESC)
WHERE deleted_at IS NULL;

-- Index for processing time calculations
CREATE INDEX IF NOT EXISTS idx_document_processing_times
ON "document" (created_at, processing_completed_at)
WHERE deleted_at IS NULL AND processing_completed_at IS NOT NULL;

-- Index for user activity tracking
CREATE INDEX IF NOT EXISTS idx_document_created_by_date
ON "document" (created_by, created_at DESC)
WHERE deleted_at IS NULL;

-- Index for file size analytics
CREATE INDEX IF NOT EXISTS idx_document_file_size
ON "document" (file_size)
WHERE deleted_at IS NULL AND file_size IS NOT NULL;

-- ============================================================================
-- Document content table indexes
-- ============================================================================

-- Index for accuracy metrics
CREATE INDEX IF NOT EXISTS idx_document_content_confidence
ON "document_content" (ocr_confidence)
WHERE ocr_confidence IS NOT NULL;

-- Foreign key optimization
CREATE INDEX IF NOT EXISTS idx_document_content_doc_id
ON "document_content" (document_id);

-- Index for language detection analytics
CREATE INDEX IF NOT EXISTS idx_document_content_language
ON "document_content" (language_detected)
WHERE language_detected IS NOT NULL;

-- ============================================================================
-- Document compliance table indexes
-- ============================================================================

-- Index for compliance status queries
CREATE INDEX IF NOT EXISTS idx_compliance_status
ON "document_compliance" (compliance_status);

-- Index for deadline tracking
CREATE INDEX IF NOT EXISTS idx_compliance_deadline
ON "document_compliance" (deadline_date)
WHERE deadline_date IS NOT NULL;

-- Composite index for compliance analytics (status + deadline)
CREATE INDEX IF NOT EXISTS idx_compliance_status_deadline
ON "document_compliance" (compliance_status, deadline_date);

-- Foreign key optimization
CREATE INDEX IF NOT EXISTS idx_compliance_document_id
ON "document_compliance" (document_id);

-- Index for assigned user queries
CREATE INDEX IF NOT EXISTS idx_compliance_assigned_to
ON "document_compliance" (assigned_to)
WHERE assigned_to IS NOT NULL;

-- Index for compliance type grouping
CREATE INDEX IF NOT EXISTS idx_compliance_type
ON "document_compliance" (compliance_type)
WHERE compliance_type IS NOT NULL;

-- ============================================================================
-- Notification table indexes
-- ============================================================================

-- Index for user notifications
CREATE INDEX IF NOT EXISTS idx_notification_user_id
ON "notification" (user_id, created_at DESC);

-- Index for unread notifications
CREATE INDEX IF NOT EXISTS idx_notification_unread
ON "notification" (user_id, is_read, created_at DESC)
WHERE is_read = FALSE;

-- Index for notification type
CREATE INDEX IF NOT EXISTS idx_notification_type
ON "notification" (notification_type);

-- Foreign key optimization for documents
CREATE INDEX IF NOT EXISTS idx_notification_document_id
ON "notification" (document_id)
WHERE document_id IS NOT NULL;

-- ============================================================================
-- Processing job table indexes
-- ============================================================================

-- Index for time-series analytics
CREATE INDEX IF NOT EXISTS idx_processing_job_created_at
ON "processing_job" (created_at DESC);

-- Composite index for job status tracking
CREATE INDEX IF NOT EXISTS idx_processing_job_status_date
ON "processing_job" (job_status, created_at DESC);

-- Foreign key optimization
CREATE INDEX IF NOT EXISTS idx_processing_job_doc_id
ON "processing_job" (document_id)
WHERE document_id IS NOT NULL;

-- ============================================================================
-- User table indexes
-- ============================================================================

-- Index for role-based queries
CREATE INDEX IF NOT EXISTS idx_user_role
ON "user" (role);

-- Index for department-based queries
CREATE INDEX IF NOT EXISTS idx_user_department
ON "user" (department)
WHERE department IS NOT NULL;

-- Index for active user queries
CREATE INDEX IF NOT EXISTS idx_user_created_at
ON "user" (created_at DESC);

-- ============================================================================
-- Materialized view for pre-computed analytics (optional optimization)
-- ============================================================================

-- Daily statistics materialized view for faster dashboard loads
CREATE MATERIALIZED VIEW IF NOT EXISTS mv_daily_analytics AS
SELECT
  DATE(d.created_at) as date,
  d.department,
  d.category,
  COUNT(*)::int as document_count,
  AVG(dc.ocr_confidence)::numeric(5,2) as avg_accuracy,
  AVG(EXTRACT(EPOCH FROM (d.processing_completed_at - d.created_at)))::numeric(10,2) as avg_processing_time,
  COUNT(CASE WHEN d.compliance_status = 'COMPLIANT' THEN 1 END)::int as compliant_count,
  COUNT(CASE WHEN d.compliance_status = 'PENDING' THEN 1 END)::int as pending_count,
  COUNT(CASE WHEN d.compliance_status = 'OVERDUE' THEN 1 END)::int as overdue_count,
  SUM(d.file_size)::bigint as total_file_size
FROM "document" d
LEFT JOIN "document_content" dc ON d.id = dc.document_id
WHERE d.deleted_at IS NULL
GROUP BY DATE(d.created_at), d.department, d.category;

-- Index on materialized view
CREATE INDEX IF NOT EXISTS idx_mv_daily_analytics_date
ON mv_daily_analytics (date DESC);

CREATE INDEX IF NOT EXISTS idx_mv_daily_analytics_dept
ON mv_daily_analytics (department, date DESC);

-- ============================================================================
-- Comments for documentation
-- ============================================================================

COMMENT ON INDEX idx_document_created_at IS 'Optimizes date range queries for analytics dashboards';
COMMENT ON INDEX idx_document_dept_date IS 'Composite index for department-filtered time-series analytics';
COMMENT ON INDEX idx_compliance_status_deadline IS 'Optimizes compliance dashboard queries';
COMMENT ON MATERIALIZED VIEW mv_daily_analytics IS 'Pre-computed daily statistics for faster dashboard loads. Refresh daily.';

-- ============================================================================
-- Performance optimization notes
-- ============================================================================

-- Note: Run VACUUM ANALYZE manually after migration if needed:
-- VACUUM ANALYZE "document";
-- VACUUM ANALYZE "document_content";
-- VACUUM ANALYZE "document_compliance";
-- VACUUM ANALYZE "notification";
-- VACUUM ANALYZE "processing_job";
-- VACUUM ANALYZE "user";

-- Note: Materialized view should be refreshed regularly
-- Example refresh command (run as cron job):
-- REFRESH MATERIALIZED VIEW CONCURRENTLY mv_daily_analytics;
