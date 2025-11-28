#!/usr/bin/env python3
"""
Complete migration runner to align documents table with service expectations
"""

import asyncio
import asyncpg
import os
from pathlib import Path

async def run_complete_migration():
    """Run the complete migration to add all missing columns"""

    # Get database URL from environment
    database_url = os.getenv('DATABASE_URL')
    if not database_url:
        print("❌ DATABASE_URL environment variable not set")
        return False

    migration_sql = """
-- Add all missing columns that the document service expects
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS filename text,
ADD COLUMN IF NOT EXISTS content_type text,
ADD COLUMN IF NOT EXISTS file_size bigint,
ADD COLUMN IF NOT EXISTS s3_key text,
ADD COLUMN IF NOT EXISTS extracted_text text,
ADD COLUMN IF NOT EXISTS classification_result jsonb,
ADD COLUMN IF NOT EXISTS extraction_result jsonb,
ADD COLUMN IF NOT EXISTS priority_result jsonb,
ADD COLUMN IF NOT EXISTS summary_result jsonb,
ADD COLUMN IF NOT EXISTS error_message text,
ADD COLUMN IF NOT EXISTS processing_time_ms bigint;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_documents_filename ON public.documents (filename);
CREATE INDEX IF NOT EXISTS idx_documents_content_type ON public.documents (content_type);
CREATE INDEX IF NOT EXISTS idx_documents_file_size ON public.documents (file_size);
CREATE INDEX IF NOT EXISTS idx_documents_s3_key ON public.documents (s3_key);

-- Update existing records to have defaults where null
UPDATE public.documents
SET
    filename = COALESCE(filename, title || '.pdf'),
    content_type = COALESCE(content_type, 'application/pdf'),
    file_size = COALESCE(file_size, 1024000),
    classification_result = COALESCE(classification_result, '{}'),
    extraction_result = COALESCE(extraction_result, '{}'),
    priority_result = COALESCE(priority_result, '{}'),
    summary_result = COALESCE(summary_result, '{}')
WHERE
    filename IS NULL OR
    content_type IS NULL OR
    file_size IS NULL OR
    classification_result IS NULL OR
    extraction_result IS NULL OR
    priority_result IS NULL OR
    summary_result IS NULL;

-- Insert migration record
INSERT INTO public.migration_history (version, description, checksum)
VALUES (
  '004_complete_documents_schema',
  'Add all missing columns to align documents table with service expectations',
  'sha256:004_complete_documents_schema_2025_11_28'
)
ON CONFLICT (version) DO NOTHING;
"""

    try:
        print("🔌 Connecting to Supabase database...")
        conn = await asyncpg.connect(database_url)

        print("🔄 Running complete migration: Adding all missing document columns")
        await conn.execute(migration_sql)

        print("✅ Migration completed successfully!")

        # Verify the columns were added
        print("🔍 Verifying all expected columns exist...")

        expected_columns = [
            'filename', 'content_type', 'file_size', 's3_key',
            'extracted_text', 'classification_result', 'extraction_result',
            'priority_result', 'summary_result', 'error_message', 'processing_time_ms'
        ]

        results = await conn.fetch(f"""
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'documents'
              AND column_name = ANY($1)
            ORDER BY column_name
        """, expected_columns)

        found_columns = [r['column_name'] for r in results]
        missing_columns = set(expected_columns) - set(found_columns)

        if results:
            print(f"✅ Found {len(results)} expected columns:")
            for result in results:
                print(f"   • {result['column_name']} ({result['data_type']}, nullable: {result['is_nullable']})")

        if missing_columns:
            print(f"⚠️  Still missing columns: {list(missing_columns)}")
        else:
            print("🎉 All expected columns are present!")

        await conn.close()
        return len(missing_columns) == 0

    except Exception as e:
        print(f"❌ Migration failed: {e}")
        return False

if __name__ == "__main__":
    # Load environment variables from .env file
    env_path = Path(__file__).parent / '.env'
    if env_path.exists():
        with open(env_path) as f:
            for line in f:
                if '=' in line and not line.startswith('#'):
                    key, value = line.strip().split('=', 1)
                    os.environ[key] = value

    success = asyncio.run(run_complete_migration())
    exit(0 if success else 1)
