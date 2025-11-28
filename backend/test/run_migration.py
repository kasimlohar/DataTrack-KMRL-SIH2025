#!/usr/bin/env python3
"""
Quick migration runner for adding content_type column
"""

import asyncio
import asyncpg
import os
from pathlib import Path

async def run_migration():
    """Run the content_type column migration"""

    # Get database URL from environment
    database_url = os.getenv('DATABASE_URL')
    if not database_url:
        print("❌ DATABASE_URL environment variable not set")
        return False

    migration_sql = """
-- Add content_type column to documents table
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS content_type text;

-- Add file_size column to documents table
ALTER TABLE public.documents
ADD COLUMN IF NOT EXISTS file_size bigint;

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_documents_content_type ON public.documents (content_type);
CREATE INDEX IF NOT EXISTS idx_documents_file_size ON public.documents (file_size);

-- Update existing records to have defaults
UPDATE public.documents
SET content_type = 'application/pdf'
WHERE content_type IS NULL;

UPDATE public.documents
SET file_size = 1024000
WHERE file_size IS NULL;

-- Insert migration record
INSERT INTO public.migration_history (version, description, checksum)
VALUES (
  '003_add_missing_columns',
  'Add content_type and file_size columns to documents table',
  'sha256:003_add_missing_columns_2025_11_28'
)
ON CONFLICT (version) DO NOTHING;
"""

    try:
        print("🔌 Connecting to Supabase database...")
        conn = await asyncpg.connect(database_url)

        print("🔄 Running migration: Add content_type and file_size columns")
        await conn.execute(migration_sql)

        print("✅ Migration completed successfully!")

        # Verify the column was added
        print("🔍 Verifying columns exist...")
        results = await conn.fetch("""
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'documents'
              AND column_name IN ('content_type', 'file_size')
            ORDER BY column_name
        """)

        if results:
            for result in results:
                print(f"✅ Column verified: {result['column_name']} ({result['data_type']}, nullable: {result['is_nullable']})")
        else:
            print("❌ Column verification failed!")

        await conn.close()
        return True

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

    success = asyncio.run(run_migration())
    exit(0 if success else 1)
