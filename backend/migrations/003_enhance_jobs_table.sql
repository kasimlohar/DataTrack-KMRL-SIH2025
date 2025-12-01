-- ==============================================
-- DATATRACK MIGRATION - ENHANCE JOBS TABLE
-- ==============================================
-- Migration: 003_enhance_jobs_table
-- Description: Add better error tracking, retry counts, and DLQ support
-- Date: 2025-11-28
-- Author: DataTrack Team

-- Start transaction for atomicity
BEGIN;

-- ==============================================
-- 1. ADD NEW COLUMNS TO JOBS TABLE
-- ==============================================

-- Add retry tracking columns
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS retry_count integer DEFAULT 0;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS max_retries integer DEFAULT 3;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS next_retry_at timestamptz;

-- Add error tracking columns
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS error_count integer DEFAULT 0;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS last_error_at timestamptz;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS fatal_error boolean DEFAULT false;

-- Add processing metadata columns
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS processing_duration_ms integer;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS worker_hostname text;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS worker_version text;

-- Add DLQ tracking
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS moved_to_dlq_at timestamptz;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS dlq_reason text;

-- ==============================================
-- 2. UPDATE EXISTING RECORDS WITH DEFAULTS
-- ==============================================

-- Set default values for existing jobs
UPDATE public.jobs
SET
    retry_count = COALESCE((payload->>'retry_count')::integer, 0),
    error_count = CASE
        WHEN error_text IS NOT NULL THEN 1
        ELSE 0
    END,
    last_error_at = CASE
        WHEN error_text IS NOT NULL AND finished_at IS NOT NULL THEN finished_at
        ELSE NULL
    END
WHERE retry_count IS NULL OR error_count IS NULL;

-- ==============================================
-- 3. CREATE INDEXES FOR PERFORMANCE
-- ==============================================

-- Indexes for retry and error tracking
CREATE INDEX IF NOT EXISTS idx_jobs_retry_count ON public.jobs (retry_count);
CREATE INDEX IF NOT EXISTS idx_jobs_next_retry_at ON public.jobs (next_retry_at) WHERE next_retry_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_error_count ON public.jobs (error_count);
CREATE INDEX IF NOT EXISTS idx_jobs_last_error_at ON public.jobs (last_error_at DESC) WHERE last_error_at IS NOT NULL;

-- Indexes for DLQ
CREATE INDEX IF NOT EXISTS idx_jobs_dlq ON public.jobs (moved_to_dlq_at DESC) WHERE moved_to_dlq_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_status_dlq ON public.jobs (status) WHERE status = 'DLQ';

-- Worker tracking indexes
CREATE INDEX IF NOT EXISTS idx_jobs_worker_hostname ON public.jobs (worker_hostname);
CREATE INDEX IF NOT EXISTS idx_jobs_processing_duration ON public.jobs (processing_duration_ms) WHERE processing_duration_ms IS NOT NULL;

-- ==============================================
-- 4. CREATE FUNCTIONS FOR JOB METRICS
-- ==============================================

-- Function to get comprehensive job statistics
CREATE OR REPLACE FUNCTION public.get_job_statistics(
    time_window_hours integer DEFAULT 24
) RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
    stats jsonb;
    cutoff_time timestamptz;
BEGIN
    cutoff_time := now() - (time_window_hours || ' hours')::interval;

    WITH job_stats AS (
        SELECT
            status,
            COUNT(*) as count,
            AVG(processing_duration_ms) as avg_duration_ms,
            MAX(processing_duration_ms) as max_duration_ms,
            AVG(retry_count) as avg_retry_count,
            MAX(retry_count) as max_retry_count,
            COUNT(*) FILTER (WHERE error_count > 0) as jobs_with_errors,
            COUNT(*) FILTER (WHERE moved_to_dlq_at IS NOT NULL) as dlq_jobs
        FROM public.jobs
        WHERE created_at >= cutoff_time
        GROUP BY status
    ),
    total_stats AS (
        SELECT
            COUNT(*) as total_jobs,
            COUNT(*) FILTER (WHERE status = 'SUCCESS') as success_count,
            COUNT(*) FILTER (WHERE status = 'FAILED') as failed_count,
            COUNT(*) FILTER (WHERE status = 'DLQ') as dlq_count,
            COUNT(*) FILTER (WHERE retry_count > 0) as retried_jobs,
            AVG(processing_duration_ms) FILTER (WHERE status = 'SUCCESS') as avg_success_duration
        FROM public.jobs
        WHERE created_at >= cutoff_time
    )
    SELECT jsonb_build_object(
        'time_window_hours', time_window_hours,
        'total_stats', to_jsonb(ts.*),
        'by_status', jsonb_agg(to_jsonb(js.*)),
        'success_rate', CASE
            WHEN ts.total_jobs > 0 THEN ROUND((ts.success_count::numeric / ts.total_jobs::numeric) * 100, 2)
            ELSE 0
        END,
        'error_rate', CASE
            WHEN ts.total_jobs > 0 THEN ROUND(((ts.failed_count + ts.dlq_count)::numeric / ts.total_jobs::numeric) * 100, 2)
            ELSE 0
        END,
        'retry_rate', CASE
            WHEN ts.total_jobs > 0 THEN ROUND((ts.retried_jobs::numeric / ts.total_jobs::numeric) * 100, 2)
            ELSE 0
        END
    ) INTO stats
    FROM total_stats ts, job_stats js
    GROUP BY ts.total_jobs, ts.success_count, ts.failed_count, ts.dlq_count, ts.retried_jobs, ts.avg_success_duration;

    RETURN COALESCE(stats, '{}'::jsonb);
END;
$$;

-- Function to get jobs requiring attention (failed, stuck, etc.)
CREATE OR REPLACE FUNCTION public.get_jobs_requiring_attention()
RETURNS TABLE (
    id uuid,
    document_id uuid,
    status text,
    error_text text,
    retry_count integer,
    last_error_at timestamptz,
    created_at timestamptz,
    issue_type text,
    priority integer
) LANGUAGE plpgsql AS $$
BEGIN
    RETURN QUERY
    SELECT
        j.id,
        j.document_id,
        j.status,
        j.error_text,
        j.retry_count,
        j.last_error_at,
        j.created_at,
        CASE
            WHEN j.status = 'DLQ' THEN 'dead_letter_queue'
            WHEN j.status = 'RUNNING' AND j.started_at < now() - interval '1 hour' THEN 'stuck_job'
            WHEN j.status = 'FAILED' AND j.retry_count >= j.max_retries THEN 'max_retries_exceeded'
            WHEN j.status = 'RETRY' AND j.next_retry_at < now() - interval '10 minutes' THEN 'overdue_retry'
            WHEN j.error_count >= 5 THEN 'high_error_count'
            ELSE 'unknown'
        END as issue_type,
        CASE
            WHEN j.status = 'DLQ' THEN 1
            WHEN j.status = 'RUNNING' AND j.started_at < now() - interval '1 hour' THEN 2
            WHEN j.status = 'FAILED' THEN 3
            WHEN j.error_count >= 3 THEN 4
            ELSE 5
        END as priority
    FROM public.jobs j
    WHERE
        j.status IN ('DLQ', 'FAILED')
        OR (j.status = 'RUNNING' AND j.started_at < now() - interval '1 hour')
        OR (j.status = 'RETRY' AND j.next_retry_at < now() - interval '10 minutes')
        OR j.error_count >= 5
    ORDER BY priority, j.last_error_at DESC NULLS LAST, j.created_at DESC;
END;
$$;

-- ==============================================
-- 5. CREATE VIEWS FOR MONITORING
-- ==============================================

-- View for job queue health monitoring
CREATE OR REPLACE VIEW public.v_job_queue_health AS
SELECT
    -- Current queue status
    COUNT(*) FILTER (WHERE status = 'PENDING') as pending_jobs,
    COUNT(*) FILTER (WHERE status = 'RUNNING') as running_jobs,
    COUNT(*) FILTER (WHERE status = 'RETRY') as retry_jobs,
    COUNT(*) FILTER (WHERE status = 'SUCCESS') as success_jobs,
    COUNT(*) FILTER (WHERE status = 'FAILED') as failed_jobs,
    COUNT(*) FILTER (WHERE status = 'DLQ') as dlq_jobs,

    -- Error metrics
    AVG(error_count) FILTER (WHERE error_count > 0) as avg_error_count,
    MAX(error_count) as max_error_count,
    COUNT(*) FILTER (WHERE error_count > 3) as high_error_jobs,

    -- Retry metrics
    AVG(retry_count) FILTER (WHERE retry_count > 0) as avg_retry_count,
    MAX(retry_count) as max_retry_count,
    COUNT(*) FILTER (WHERE retry_count >= max_retries) as max_retry_jobs,

    -- Performance metrics
    AVG(processing_duration_ms) FILTER (WHERE status = 'SUCCESS') as avg_success_duration_ms,
    PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY processing_duration_ms)
        FILTER (WHERE status = 'SUCCESS') as p95_success_duration_ms,

    -- Time-based metrics
    COUNT(*) FILTER (WHERE created_at >= now() - interval '1 hour') as jobs_last_hour,
    COUNT(*) FILTER (WHERE created_at >= now() - interval '24 hours') as jobs_last_24h,

    -- Worker metrics
    COUNT(DISTINCT worker_id) FILTER (WHERE status = 'RUNNING') as active_workers,

    -- Health score (0-100)
    CASE
        WHEN COUNT(*) = 0 THEN 100
        ELSE GREATEST(0, 100 - (
            (COUNT(*) FILTER (WHERE status = 'FAILED') * 10) +
            (COUNT(*) FILTER (WHERE status = 'DLQ') * 20) +
            (COUNT(*) FILTER (WHERE error_count > 3) * 5) +
            (COUNT(*) FILTER (WHERE retry_count >= max_retries) * 15)
        ) / COUNT(*) * 100)
    END as health_score
FROM public.jobs
WHERE created_at >= now() - interval '24 hours';

-- View for DLQ jobs requiring manual intervention
CREATE OR REPLACE VIEW public.v_dlq_jobs AS
SELECT
    j.*,
    EXTRACT(EPOCH FROM (now() - j.moved_to_dlq_at))/3600 as hours_in_dlq,
    d.title as document_title,
    d.category as document_category
FROM public.jobs j
LEFT JOIN public.documents d ON d.id = j.document_id
WHERE j.status = 'DLQ'
ORDER BY j.moved_to_dlq_at DESC;

-- ==============================================
-- 6. TRIGGERS FOR AUTOMATIC UPDATES
-- ==============================================

-- Function to update error tracking on job status changes
CREATE OR REPLACE FUNCTION public.update_job_error_tracking()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    -- Update error count if error_text changed
    IF NEW.error_text IS DISTINCT FROM OLD.error_text AND NEW.error_text IS NOT NULL THEN
        NEW.error_count = COALESCE(OLD.error_count, 0) + 1;
        NEW.last_error_at = now();
    END IF;

    -- Update DLQ timestamp if status changed to DLQ
    IF NEW.status = 'DLQ' AND OLD.status != 'DLQ' THEN
        NEW.moved_to_dlq_at = now();
        IF NEW.dlq_reason IS NULL THEN
            NEW.dlq_reason = NEW.error_text;
        END IF;
    END IF;

    -- Calculate processing duration for completed jobs
    IF NEW.status IN ('SUCCESS', 'FAILED', 'DLQ') AND NEW.started_at IS NOT NULL AND NEW.finished_at IS NOT NULL THEN
        NEW.processing_duration_ms = EXTRACT(EPOCH FROM (NEW.finished_at - NEW.started_at)) * 1000;
    END IF;

    RETURN NEW;
END;
$$;

-- Create trigger for job error tracking
DROP TRIGGER IF EXISTS trg_job_error_tracking ON public.jobs;
CREATE TRIGGER trg_job_error_tracking
    BEFORE UPDATE ON public.jobs
    FOR EACH ROW
    EXECUTE FUNCTION public.update_job_error_tracking();

-- ==============================================
-- 7. INSERT MIGRATION RECORD
-- ==============================================

INSERT INTO public.migration_history (version, description, checksum)
VALUES (
    '003_enhance_jobs_table',
    'Enhanced jobs table with retry tracking, error metrics, and DLQ support',
    'sha256:' || encode(digest('003_enhance_jobs_table_2025_11_28', 'sha256'), 'hex')
)
ON CONFLICT (version) DO NOTHING;

-- Commit the transaction
COMMIT;

-- ==============================================
-- POST-MIGRATION VALIDATION
-- ==============================================

-- Verify new columns were added
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'jobs'
  AND column_name IN (
    'retry_count', 'max_retries', 'next_retry_at',
    'error_count', 'last_error_at', 'fatal_error',
    'processing_duration_ms', 'worker_hostname', 'worker_version',
    'moved_to_dlq_at', 'dlq_reason'
  )
ORDER BY column_name;

-- Test the new functions
SELECT public.get_job_statistics(24);

-- Show jobs requiring attention
SELECT * FROM public.get_jobs_requiring_attention() LIMIT 5;

-- Show job queue health
SELECT * FROM public.v_job_queue_health;
