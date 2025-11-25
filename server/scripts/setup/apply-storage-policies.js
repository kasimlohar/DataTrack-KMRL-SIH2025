/**
 * Apply Storage RLS Policies
 * Smart India Hackathon 2025 - DataTrack
 */

import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET_NAME = 'documents';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

async function applyRLSPolicies() {
  console.log('\n🔐 Applying Storage RLS Policies...\n');

  const policies = [
    {
      name: 'Allow authenticated uploads',
      sql: `
        CREATE POLICY IF NOT EXISTS "Allow authenticated uploads"
        ON storage.objects FOR INSERT
        TO authenticated
        WITH CHECK (bucket_id = '${BUCKET_NAME}');
      `
    },
    {
      name: 'Allow authenticated reads',
      sql: `
        CREATE POLICY IF NOT EXISTS "Allow authenticated reads"
        ON storage.objects FOR SELECT
        TO authenticated
        USING (bucket_id = '${BUCKET_NAME}');
      `
    },
    {
      name: 'Service role full access',
      sql: `
        CREATE POLICY IF NOT EXISTS "Service role full access"
        ON storage.objects FOR ALL
        TO service_role
        USING (bucket_id = '${BUCKET_NAME}');
      `
    },
    {
      name: 'Allow authenticated updates',
      sql: `
        CREATE POLICY IF NOT EXISTS "Allow authenticated updates"
        ON storage.objects FOR UPDATE
        TO authenticated
        USING (bucket_id = '${BUCKET_NAME}');
      `
    },
    {
      name: 'Allow authenticated deletes',
      sql: `
        CREATE POLICY IF NOT EXISTS "Allow authenticated deletes"
        ON storage.objects FOR DELETE
        TO authenticated
        USING (bucket_id = '${BUCKET_NAME}');
      `
    }
  ];

  // First enable RLS
  console.log('1. Enabling RLS on storage.objects...');
  try {
    await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;'
    });
    console.log('   ✅ RLS enabled\n');
  } catch (error) {
    console.log('   ⚠️  RLS may already be enabled:', error.message, '\n');
  }

  // Apply each policy
  for (const policy of policies) {
    console.log(`2. Creating policy: ${policy.name}...`);
    try {
      const { error } = await supabase.rpc('exec_sql', { sql: policy.sql });
      if (error) throw error;
      console.log('   ✅ Policy created\n');
    } catch (error) {
      if (error.message.includes('already exists')) {
        console.log('   ⚠️  Policy already exists\n');
      } else {
        console.log(`   ❌ Error: ${error.message}\n`);
      }
    }
  }

  console.log('✅ Storage RLS policies applied!\n');
  console.log('Note: The Supabase RPC method may not be available.');
  console.log('If policies failed, please run the SQL manually in Supabase Dashboard > SQL Editor:\n');
  console.log(`
-- Enable RLS
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies (if needed)
DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated reads" ON storage.objects;
DROP POLICY IF EXISTS "Service role full access" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated updates" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated deletes" ON storage.objects;

-- Create policies
CREATE POLICY "Allow authenticated uploads"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'documents');

CREATE POLICY "Allow authenticated reads"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'documents');

CREATE POLICY "Service role full access"
ON storage.objects FOR ALL
TO service_role
USING (bucket_id = 'documents');

CREATE POLICY "Allow authenticated updates"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'documents');

CREATE POLICY "Allow authenticated deletes"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'documents');
  `);
}

applyRLSPolicies();
