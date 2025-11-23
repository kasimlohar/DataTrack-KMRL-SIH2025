require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

async function main() {
  try {
    console.log('Testing Supabase connection...');

    if (!SUPABASE_URL) {
      throw new Error('Missing SUPABASE_URL environment variable');
    }

    if (!SUPABASE_SERVICE_ROLE_KEY) {
      throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY environment variable');
    }

    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    console.log('✅ Supabase client created successfully');

    // Test basic connection with a simple query
    const { data, error, count } = await supabase
      .from('document')
      .select('id, title, created_at', { count: 'exact' })
      .limit(5);

    if (error) {
      console.error('❌ Supabase query error:', error.message);
      console.error('Full error details:', error);
      process.exit(1);
    }

    console.log('✅ Database connection successful');
    console.log(`📊 Total documents in database: ${count ?? 0}`);

    if (data && data.length > 0) {
      console.log('📄 Sample documents:');
      data.forEach((doc, index) => {
        console.log(`  ${index + 1}. ${doc.title} (ID: ${doc.id})`);
      });
    } else {
      console.log('📝 No documents found in database (empty table)');
    }

    console.log('🎉 Database test completed successfully');
    process.exit(0);
  } catch (err) {
    console.error('❌ DB test failed:', err);
    if (err instanceof Error) {
      console.error('Error message:', err.message);
      console.error('Stack trace:', err.stack);
    }
    process.exit(1);
  }
}

main();
