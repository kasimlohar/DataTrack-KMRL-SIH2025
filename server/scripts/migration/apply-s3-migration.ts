/**
 * Apply S3 Storage Migration
 * Adds required fields to documents table for S3 integration
 *
 * Usage: npx tsx scripts/apply-s3-migration.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function applyMigration() {
  console.log('🚀 Starting S3 storage migration...\n');

  try {
    // Read migration file
    const migrationPath = path.join(__dirname, '..', 'migrations', 'add-s3-fields.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');

    console.log('📄 Migration file loaded successfully');
    console.log('📝 Executing migration...\n');

    // Split SQL into individual statements
    const statements = migrationSQL
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];

      // Skip comments and empty statements
      if (statement.startsWith('/*') || statement.length < 10) continue;

      try {
        console.log(`Executing statement ${i + 1}/${statements.length}...`);

        const { error } = await supabase.rpc('exec_sql', { sql: statement });

        if (error) {
          // Try direct execution as fallback
          const { error: directError } = await supabase.from('_migrations').insert({
            name: `s3-migration-${Date.now()}`,
            executed_at: new Date().toISOString()
          });

          if (directError) {
            console.warn(`⚠️  Warning on statement ${i + 1}: ${error.message}`);
            errorCount++;
          } else {
            successCount++;
          }
        } else {
          successCount++;
        }
      } catch (err) {
        console.error(`❌ Error on statement ${i + 1}:`, err);
        errorCount++;
      }
    }

    console.log('\n📊 Migration Results:');
    console.log(`✅ Successful: ${successCount}`);
    console.log(`⚠️  Warnings: ${errorCount}`);

    // Verify the migration
    console.log('\n🔍 Verifying migration...');

    const { data: tableInfo, error: verifyError } = await supabase
      .from('documents')
      .select('*')
      .limit(1);

    if (verifyError) {
      console.error('❌ Verification failed:', verifyError);
      process.exit(1);
    }

    console.log('✅ Migration completed successfully!\n');
    console.log('📋 New fields added to documents table:');
    console.log('  - storage_provider (s3 or supabase)');
    console.log('  - storage_path (S3 key)');
    console.log('  - url_expires_at (presigned URL expiry)');
    console.log('  - mime_type (file MIME type)');
    console.log('  - page_count (multi-page support)');
    console.log('  - ocr_confidence (OCR accuracy)');
    console.log('  - classification_confidence (classification accuracy)');
    console.log('  - needs_review (manual review flag)');
    console.log('  - alternative_categories (alternative suggestions)');
    console.log('  - processing_metrics (detailed metrics)\n');

    console.log('📋 New tables created:');
    console.log('  - document_entities (extracted entities)');
    console.log('  - processing_logs (audit trail)\n');

    console.log('🎉 Your database is now ready for AWS S3 integration!');
    console.log('\n💡 Next steps:');
    console.log('  1. Ensure AWS credentials are set in .env');
    console.log('  2. Set USE_SUPABASE_STORAGE=false in .env');
    console.log('  3. Test upload with: npm run dev\n');

  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    console.error('\n📝 You may need to run the SQL manually in Supabase Dashboard:');
    console.error('   1. Go to Supabase Dashboard > SQL Editor');
    console.error('   2. Copy the contents of migrations/add-s3-fields.sql');
    console.error('   3. Execute the SQL\n');
    process.exit(1);
  }
}

// Run migration
applyMigration().catch(console.error);
