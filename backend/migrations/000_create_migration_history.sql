-- ==============================================
-- DATATRACK MIGRATION 000 - Create migration_history table
-- ==============================================
-- Migration: 000_create_migration_history
-- Description: Create migration tracking table (run this FIRST)
-- Date: 2025-12-02
-- Author: DataTrack Team

BEGIN;

-- ==============================================
-- CREATE MIGRATION HISTORY TABLE
-- ==============================================
CREATE TABLE IF NOT EXISTS public.migration_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL UNIQUE,
  description text,
  checksum text,
  applied_at timestamptz NOT NULL DEFAULT now(),
  applied_by text DEFAULT current_user
);

-- Add index for version lookups
CREATE INDEX IF NOT EXISTS idx_migration_history_version
ON public.migration_history (version);

-- Add index for applied_at for chronological queries
CREATE INDEX IF NOT EXISTS idx_migration_history_applied_at
ON public.migration_history (applied_at DESC);

-- Insert self-reference
INSERT INTO public.migration_history (version, description, checksum)
VALUES (
  '000_create_migration_history',
  'Create migration tracking table',
  'sha256:' || encode(digest('000_create_migration_history_2025_12_02', 'sha256'), 'hex')
)
ON CONFLICT (version) DO NOTHING;

COMMIT;

-- Verify table creation
SELECT
  table_name,
  table_type
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name = 'migration_history';
