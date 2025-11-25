-- Migration: Add file_url column for S3 presigned URL storage
-- Date: 2025-11-25
-- Description: Align database with S3 integration code expecting file_url field.

-- Safety: Only add if missing
ALTER TABLE document
ADD COLUMN IF NOT EXISTS file_url TEXT;

-- Optional: Track last URL expiration (already added via prior migration) so no duplicate here
-- Column purpose:
COMMENT ON COLUMN document.file_url IS 'Last generated presigned file URL (ephemeral, may expire)';

-- NOTE: Consider not relying on this column for permanent access. Use storage_path to regenerate URLs.

DO $$
BEGIN
  RAISE NOTICE 'file_url column ensured on document table';
END $$;
