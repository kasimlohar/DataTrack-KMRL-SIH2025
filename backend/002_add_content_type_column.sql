-- ==============================================
-- DATATRACK MIGRATION 002 - Add content_type column to documents
-- ==============================================
-- Migration: 002_add_content_type_column
-- Description: Add missing content_type column to documents table
-- Date: 2025-11-28
-- Author: DataTrack Team

-- Start transaction for atomicity
BEGIN;

-- Add content_type column to documents table
ALTER TABLE public.documents 
ADD COLUMN IF NOT EXISTS content_type text;

-- Add index for content_type for performance
CREATE INDEX IF NOT EXISTS idx_documents_content_type ON public.documents (content_type);

-- Update existing records to have a default content_type
UPDATE public.documents 
SET content_type = 'application/pdf' 
WHERE content_type IS NULL;

-- Insert migration record
INSERT INTO public.migration_history (version, description, checksum)
VALUES (
  '002_add_content_type_column',
  'Add content_type column to documents table for MIME type tracking',
  'sha256:' || encode(digest('002_add_content_type_column_2025_11_28', 'sha256'), 'hex')
)
ON CONFLICT (version) DO NOTHING;

-- Commit the transaction
COMMIT;

-- Verify the column was added
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'documents' 
  AND column_name = 'content_type';