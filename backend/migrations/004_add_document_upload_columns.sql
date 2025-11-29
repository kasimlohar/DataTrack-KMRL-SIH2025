-- ==============================================
-- DATATRACK MIGRATION - ADD DOCUMENT UPLOAD COLUMNS
-- ==============================================
-- Migration: 004_add_document_upload_columns
-- Description: Add filename, content_type, file_size, s3_key columns to documents table
-- Date: 2025-11-29
-- Author: DataTrack Team
-- Purpose: Fix schema mismatch between backend code and database

BEGIN;

-- ==============================================
-- ADD MISSING COLUMNS FOR UPLOAD FLOW
-- ==============================================

-- Filename column (original filename from upload)
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS filename TEXT;

-- Content type / MIME type
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS content_type TEXT;

-- File size in bytes
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS file_size BIGINT;

-- S3 storage key
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS s3_key TEXT;

-- Extracted text (for search and display)
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS extracted_text TEXT;

-- Processing results as JSONB
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS ocr_result JSONB;

ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS classification_result JSONB;

ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS extraction_result JSONB;

ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS priority_result JSONB;

ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS summary_result JSONB;

-- Error message for failed processing
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS error_message TEXT;

-- Processing time tracking
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS processing_time_ms NUMERIC;

-- ==============================================
-- ADD PERFORMANCE INDEXES
-- ==============================================

-- Index for S3 key lookups (useful for file retrieval)
CREATE INDEX IF NOT EXISTS idx_documents_s3_key
ON public.documents (s3_key);

-- Index for filename pattern matching (for search)
CREATE INDEX IF NOT EXISTS idx_documents_filename
ON public.documents (filename text_pattern_ops);

-- Index for content type filtering
CREATE INDEX IF NOT EXISTS idx_documents_content_type
ON public.documents (content_type);

-- ==============================================
-- UPDATE MIGRATION HISTORY
-- ==============================================

INSERT INTO public.migration_history (version, description, checksum)
VALUES (
  '004_add_document_upload_columns',
  'Add filename, content_type, file_size, s3_key, processing result columns to documents table for upload flow integration',
  'sha256:' || encode(digest('004_upload_columns_2025_11_29', 'sha256'), 'hex')
)
ON CONFLICT (version) DO NOTHING;

-- ==============================================
-- VALIDATION
-- ==============================================

-- Verify columns were added
DO $$
DECLARE
    column_count integer;
BEGIN
    SELECT COUNT(*) INTO column_count
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'documents'
      AND column_name IN ('filename', 'content_type', 'file_size', 's3_key', 'extracted_text');

    IF column_count >= 5 THEN
        RAISE NOTICE 'SUCCESS: All upload columns added to documents table';
    ELSE
        RAISE NOTICE 'WARNING: Only % of 5 expected columns found', column_count;
    END IF;
END
$$;

COMMIT;

-- ==============================================
-- POST-MIGRATION VERIFICATION
-- ==============================================

-- List all columns in documents table
SELECT
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'documents'
ORDER BY ordinal_position;
