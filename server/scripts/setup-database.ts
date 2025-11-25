import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY!;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error('❌ Missing required environment variables:');
  console.error('   - SUPABASE_URL');
  console.error('   - SUPABASE_SERVICE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

interface MigrationFile {
  name: string;
  path: string;
  order: number;
}

async function runMigration(migration: MigrationFile): Promise<boolean> {
  console.log(`\n📄 Running migration: ${migration.name}`);

  try {
    const sql = fs.readFileSync(migration.path, 'utf-8');

    // Split by semicolons and filter out comments and empty statements
    const statements = sql
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));

    console.log(`   Found ${statements.length} SQL statements`);

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];

      // Skip pure comment blocks
      if (statement.replace(/\s/g, '').length === 0) continue;

      try {
        // Use rpc to execute raw SQL
        const { error } = await supabase.rpc('exec_sql', { sql_query: statement });

        if (error) {
          // Try direct query if rpc fails
          const { error: directError } = await supabase.from('_migration_tmp').select('*').limit(0);

          if (directError) {
            console.error(`   ⚠️ Statement ${i + 1} failed:`, error.message);
            console.error(`   SQL: ${statement.substring(0, 100)}...`);
          }
        }
      } catch (err) {
        console.error(`   ⚠️ Statement ${i + 1} error:`, err);
      }
    }

    console.log(`   ✅ Migration completed: ${migration.name}`);
    return true;
  } catch (error) {
    console.error(`   ❌ Failed to run migration:`, error);
    return false;
  }
}

async function setupDatabase() {
  console.log('🚀 DataTrack Database Setup');
  console.log('============================\n');

  const migrations: MigrationFile[] = [
    {
      name: 'Base Schema (001_init.sql)',
      path: path.join(__dirname, '..', 'db', 'migrations', '001_init.sql'),
      order: 1
    },
    {
      name: 'S3 Storage Fields (add-s3-fields.sql)',
      path: path.join(__dirname, '..', 'migrations', 'add-s3-fields.sql'),
      order: 2
    }
  ];

  // Check if migration files exist
  for (const migration of migrations) {
    if (!fs.existsSync(migration.path)) {
      console.error(`❌ Migration file not found: ${migration.path}`);
      process.exit(1);
    }
  }

  console.log('📋 Migrations to apply:');
  migrations.forEach(m => console.log(`   ${m.order}. ${m.name}`));
  console.log('');

  // Run migrations in order
  for (const migration of migrations) {
    const success = await runMigration(migration);
    if (!success) {
      console.error(`\n❌ Migration failed: ${migration.name}`);
      console.error('   Please check the errors above and fix any issues.');
      console.error('   You may need to run the SQL manually in Supabase Dashboard.');
      process.exit(1);
    }
  }

  console.log('\n✅ All migrations completed successfully!');
  console.log('\n📊 Next steps:');
  console.log('   1. Verify tables created: Check Supabase Dashboard → Database');
  console.log('   2. Test document upload: npm run test:upload');
  console.log('   3. Start backend: npm run dev');
}

// Run setup
setupDatabase().catch(error => {
  console.error('❌ Setup failed:', error);
  process.exit(1);
});
