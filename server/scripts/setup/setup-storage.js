/**
 * Setup Supabase Storage Bucket
 * Smart India Hackathon 2025 - DataTrack
 *
 * This script creates the storage bucket and sets up RLS policies
 */

import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const BUCKET_NAME = process.env.STORAGE_BUCKET || 'documents';

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Missing Supabase credentials!');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

async function setupStorage() {
  try {
    console.log('\n🔧 Setting up Supabase Storage...\n');

    // Check if bucket exists
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();

    if (listError) {
      throw listError;
    }

    const bucketExists = buckets.some(b => b.name === BUCKET_NAME);

    if (bucketExists) {
      console.log(`✅ Bucket '${BUCKET_NAME}' already exists`);
    } else {
      console.log(`📦 Creating bucket '${BUCKET_NAME}'...`);

      const { data, error } = await supabase.storage.createBucket(BUCKET_NAME, {
        public: false, // Private bucket
        fileSizeLimit: 10485760, // 10MB
        allowedMimeTypes: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain',
          'image/jpeg',
          'image/png'
        ]
      });

      if (error) {
        throw error;
      }

      console.log(`✅ Bucket '${BUCKET_NAME}' created successfully`);
    }

    console.log('\n📋 Storage setup complete!');
    console.log('\n⚠️  IMPORTANT: RLS Policies');
    console.log('   You need to set up Storage RLS policies in Supabase Dashboard:');
    console.log('   1. Go to: Storage > Policies');
    console.log(`   2. Select bucket: ${BUCKET_NAME}`);
    console.log('   3. Add these policies:\n');

    console.log('   Policy 1: Allow authenticated users to upload');
    console.log('   Name: Allow authenticated uploads');
    console.log('   Definition: (bucket_id = \'documents\'):INSERT');
    console.log('   WITH CHECK: (bucket_id = \'documents\' AND auth.role() = \'authenticated\')\n');

    console.log('   Policy 2: Allow users to read their files');
    console.log('   Name: Allow authenticated reads');
    console.log('   Definition: (bucket_id = \'documents\'):SELECT');
    console.log('   USING: (bucket_id = \'documents\' AND auth.role() = \'authenticated\')\n');

    console.log('   Policy 3: Allow service role full access');
    console.log('   Name: Service role full access');
    console.log('   Definition: (bucket_id = \'documents\'):ALL');
    console.log('   USING: true\n');

    console.log('   OR run this SQL in Supabase SQL Editor:\n');
    console.log(`   -- Enable RLS on storage.objects
   ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

   -- Allow authenticated users to insert objects
   CREATE POLICY "Allow authenticated uploads"
   ON storage.objects FOR INSERT
   TO authenticated
   WITH CHECK (bucket_id = '${BUCKET_NAME}');

   -- Allow authenticated users to select objects
   CREATE POLICY "Allow authenticated reads"
   ON storage.objects FOR SELECT
   TO authenticated
   USING (bucket_id = '${BUCKET_NAME}');

   -- Allow service role full access
   CREATE POLICY "Service role full access"
   ON storage.objects FOR ALL
   TO service_role
   USING (bucket_id = '${BUCKET_NAME}');

   -- Allow authenticated users to update their objects
   CREATE POLICY "Allow authenticated updates"
   ON storage.objects FOR UPDATE
   TO authenticated
   USING (bucket_id = '${BUCKET_NAME}');

   -- Allow authenticated users to delete their objects
   CREATE POLICY "Allow authenticated deletes"
   ON storage.objects FOR DELETE
   TO authenticated
   USING (bucket_id = '${BUCKET_NAME}');`);

    console.log('\n');

  } catch (error) {
    console.error('❌ Error setting up storage:', error.message);
    process.exit(1);
  }
}

setupStorage();
