-- Migration: Add S3 storage fields to document table
-- Date: November 25, 2025
-- Description: Adds fields for AWS S3 storage integration

-- Add S3-specific columns to document table
ALTER TABLE document
ADD COLUMN IF NOT EXISTS storage_provider TEXT DEFAULT 'supabase',
ADD COLUMN IF NOT EXISTS storage_path TEXT,
ADD COLUMN IF NOT EXISTS url_expires_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS needs_review BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS alternative_categories JSONB,
ADD COLUMN IF NOT EXISTS processing_metrics JSONB;

-- Add comments for documentation
COMMENT ON COLUMN document.storage_provider IS 'Storage backend: s3 or supabase';
COMMENT ON COLUMN document.storage_path IS 'S3 object key or Supabase storage path';
COMMENT ON COLUMN document.url_expires_at IS 'Presigned URL expiration timestamp (for S3)';
COMMENT ON COLUMN document.needs_review IS 'Flag for low-confidence documents requiring manual review';
COMMENT ON COLUMN document.alternative_categories IS 'Alternative category suggestions with confidence scores';
COMMENT ON COLUMN document.processing_metrics IS 'Detailed processing metrics (durations, retries, etc)';

-- Add index for storage_path lookups
CREATE INDEX IF NOT EXISTS idx_document_storage_path ON document(storage_path);

-- Add index for expired URLs
CREATE INDEX IF NOT EXISTS idx_document_url_expires ON document(url_expires_at)
WHERE url_expires_at IS NOT NULL;

-- Add index for documents needing review
CREATE INDEX IF NOT EXISTS idx_document_needs_review ON document(needs_review)
WHERE needs_review = true;

-- Add index for storage provider
CREATE INDEX IF NOT EXISTS idx_document_storage_provider ON document(storage_provider);

-- Create document_entities table for extracted entities
CREATE TABLE IF NOT EXISTS document_entities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL, -- 'date', 'amount', 'location', 'person', etc.
  entity_value TEXT NOT NULL,
  confidence DECIMAL(3,2),
  context TEXT, -- Surrounding text for context
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for entity queries
CREATE INDEX IF NOT EXISTS idx_document_entities_document_id ON document_entities(document_id);
CREATE INDEX IF NOT EXISTS idx_document_entities_type ON document_entities(entity_type);
CREATE INDEX IF NOT EXISTS idx_document_entities_value ON document_entities(entity_value);

-- Add comments
COMMENT ON TABLE document_entities IS 'Extracted entities from documents (dates, amounts, locations, etc.)';
COMMENT ON COLUMN document_entities.entity_type IS 'Type of entity (date, amount, location, person, reference_number, etc.)';
COMMENT ON COLUMN document_entities.confidence IS 'Extraction confidence score (0.00 to 1.00)';
COMMENT ON COLUMN document_entities.context IS 'Surrounding text for verification';

-- Create processing_logs table for audit trail
CREATE TABLE IF NOT EXISTS processing_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  document_id UUID REFERENCES documents(id) ON DELETE CASCADE,
  stage TEXT NOT NULL, -- 'ocr', 'classification', 'entities', 'priority'
  status TEXT NOT NULL, -- 'started', 'completed', 'failed'
  duration_ms INTEGER,
  error_message TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for processing logs
CREATE INDEX IF NOT EXISTS idx_processing_logs_document_id ON processing_logs(document_id);
CREATE INDEX IF NOT EXISTS idx_processing_logs_stage ON processing_logs(stage);
CREATE INDEX IF NOT EXISTS idx_processing_logs_status ON processing_logs(status);
CREATE INDEX IF NOT EXISTS idx_processing_logs_created_at ON processing_logs(created_at DESC);

-- Add comments
COMMENT ON TABLE processing_logs IS 'Audit log for AI processing pipeline stages';
COMMENT ON COLUMN processing_logs.stage IS 'Processing stage (ocr, classification, entities, priority)';
COMMENT ON COLUMN processing_logs.status IS 'Stage status (started, completed, failed)';
COMMENT ON COLUMN processing_logs.duration_ms IS 'Processing duration in milliseconds';

-- Create function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add trigger for document_entities
DROP TRIGGER IF EXISTS update_document_entities_updated_at ON document_entities;
CREATE TRIGGER update_document_entities_updated_at
  BEFORE UPDATE ON document_entities
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Update existing documents to have storage_provider (if any exist)
UPDATE document
SET storage_provider = 'supabase'
WHERE storage_provider IS NULL;

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'Migration completed successfully: S3 storage fields added';
END $$;
