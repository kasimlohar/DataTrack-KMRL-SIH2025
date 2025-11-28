#!/usr/bin/env python3
"""
Migration runner for enhanced jobs table
"""

import asyncio
import asyncpg
import os
from pathlib import Path

async def run_jobs_migration():
    """Run the jobs table enhancement migration"""

    # Get database URL from environment
    database_url = os.getenv('DATABASE_URL')
    if not database_url:
        print("❌ DATABASE_URL environment variable not set")
        return False

    migration_sql = """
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

-- Add DLQ tracking
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS moved_to_dlq_at timestamptz;
ALTER TABLE public.jobs ADD COLUMN IF NOT EXISTS dlq_reason text;

-- Update existing records with defaults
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

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_jobs_retry_count ON public.jobs (retry_count);
CREATE INDEX IF NOT EXISTS idx_jobs_next_retry_at ON public.jobs (next_retry_at) WHERE next_retry_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_error_count ON public.jobs (error_count);
CREATE INDEX IF NOT EXISTS idx_jobs_last_error_at ON public.jobs (last_error_at DESC) WHERE last_error_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_dlq ON public.jobs (moved_to_dlq_at DESC) WHERE moved_to_dlq_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_jobs_worker_hostname ON public.jobs (worker_hostname);

-- Insert migration record
INSERT INTO public.migration_history (version, description, checksum)
VALUES (
  '003_enhance_jobs_table',
  'Enhanced jobs table with retry tracking, error metrics, and DLQ support',
  'sha256:003_enhance_jobs_table_2025_11_28'
)
ON CONFLICT (version) DO NOTHING;
"""

    try:
        print("🔌 Connecting to Supabase database...")
        conn = await asyncpg.connect(database_url)

        print("🔄 Running migration: Enhance jobs table")
        await conn.execute(migration_sql)

        print("✅ Jobs table migration completed successfully!")

        # Verify the columns were added
        print("🔍 Verifying new columns exist...")
        results = await conn.fetch("""
            SELECT column_name, data_type, is_nullable
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'jobs'
              AND column_name IN (
                'retry_count', 'max_retries', 'next_retry_at',
                'error_count', 'last_error_at', 'fatal_error',
                'processing_duration_ms', 'worker_hostname',
                'moved_to_dlq_at', 'dlq_reason'
              )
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
    # Load environment variables from worker.env file
    env_path = Path(__file__).parent / 'worker.env'
    if env_path.exists():
        with open(env_path) as f:
            for line in f:
                if '=' in line and not line.startswith('#'):
                    key, value = line.strip().split('=', 1)
                    os.environ[key] = value

    # Convert Supabase URL to direct postgres URL
    supabase_url = os.getenv('SUPABASE_URL', '')
    service_key = os.getenv('SUPABASE_SERVICE_ROLE_KEY', '')

    if supabase_url and 'supabase.co' in supabase_url:
        # Extract project ref from Supabase URL
        project_ref = supabase_url.split('//')[1].split('.')[0]
        # Build direct postgres connection
        database_url = f"postgresql://postgres.{project_ref}:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres"
        print(f"⚠️  Please set DATABASE_URL directly to: {database_url}")
        print("   Replace [YOUR-PASSWORD] with your actual database password")
        return

    success = asyncio.run(run_jobs_migration())
    exit(0 if success else 1)
