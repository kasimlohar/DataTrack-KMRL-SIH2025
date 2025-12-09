-- Migration: Add deadline and reminder columns to documents table
-- Description: Adds deadline tracking and reminder functionality to documents
-- Date: 2025-12-09

-- Add deadline column
ALTER TABLE documents
ADD COLUMN IF NOT EXISTS deadline TIMESTAMPTZ;

-- Add reminder_sent column (tracks if reminder has been sent)
ALTER TABLE documents
ADD COLUMN IF NOT EXISTS reminder_sent BOOLEAN DEFAULT FALSE;

-- Add reminder_days_before column (how many days before deadline to send reminder)
ALTER TABLE documents
ADD COLUMN IF NOT EXISTS reminder_days_before INTEGER DEFAULT 3;

-- Create index on deadline for efficient querying
CREATE INDEX IF NOT EXISTS idx_documents_deadline
ON documents(deadline)
WHERE deadline IS NOT NULL;

-- Create index for reminder queries (deadline set, reminder not sent)
CREATE INDEX IF NOT EXISTS idx_documents_deadline_reminder
ON documents(deadline, reminder_sent)
WHERE deadline IS NOT NULL AND reminder_sent = FALSE;

-- Add comment to columns
COMMENT ON COLUMN documents.deadline IS 'Document deadline/due date';
COMMENT ON COLUMN documents.reminder_sent IS 'Whether deadline reminder has been sent';
COMMENT ON COLUMN documents.reminder_days_before IS 'Days before deadline to send reminder (default: 3)';

-- Grant necessary permissions (adjust based on your setup)
-- GRANT SELECT, UPDATE ON documents TO authenticated;
