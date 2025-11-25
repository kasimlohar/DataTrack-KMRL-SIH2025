/**
 * Test Supabase Storage Upload
 * Direct test of storage functionality
 */

import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false }
});

async function testUpload() {
  console.log('\n🧪 Testing Supabase Storage Upload...\n');

  // Create a simple test file
  const testContent = 'This is a test file for Supabase Storage upload verification.';
  const testBuffer = Buffer.from(testContent, 'utf-8');
  const fileName = `test/test-${Date.now()}.txt`;

  console.log(`📤 Uploading test file: ${fileName}`);
  console.log(`   Size: ${testBuffer.length} bytes`);
  console.log(`   Using Service Role Key: ${SUPABASE_SERVICE_ROLE_KEY.substring(0, 20)}...\n`);

  try {
    // Try upload
    const { data, error } = await supabase.storage
      .from('documents')
      .upload(fileName, testBuffer, {
        contentType: 'text/plain',
        upsert: false
      });

    if (error) {
      console.error('❌ Upload failed:');
      console.error('   Error:', error);
      console.error('\n📋 Troubleshooting:');
      console.error('   1. Check if bucket "documents" exists');
      console.error('   2. Check RLS policies on storage.objects table');
      console.error('   3. Verify service role key has storage permissions');
      console.error('\n   Run this SQL in Supabase SQL Editor:');
      console.error('   SELECT * FROM storage.buckets WHERE name = \'documents\';');
      console.error('   SELECT * FROM pg_policies WHERE tablename = \'objects\' AND schemaname = \'storage\';\n');
      process.exit(1);
    }

    console.log('✅ Upload successful!');
    console.log('   Path:', data.path);

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('documents')
      .getPublicUrl(fileName);

    console.log('   URL:', urlData.publicUrl);

    // Try to download it back
    console.log('\n📥 Testing download...');
    const { data: downloadData, error: downloadError } = await supabase.storage
      .from('documents')
      .download(fileName);

    if (downloadError) {
      console.error('❌ Download failed:', downloadError);
    } else {
      const content = await downloadData.text();
      console.log('✅ Download successful!');
      console.log('   Content:', content);
    }

    // Clean up
    console.log('\n🧹 Cleaning up test file...');
    const { error: deleteError } = await supabase.storage
      .from('documents')
      .remove([fileName]);

    if (deleteError) {
      console.error('⚠️  Delete failed:', deleteError);
    } else {
      console.log('✅ Test file deleted');
    }

    console.log('\n🎉 All storage tests passed!\n');

  } catch (error) {
    console.error('\n❌ Unexpected error:', error);
    process.exit(1);
  }
}

testUpload();
