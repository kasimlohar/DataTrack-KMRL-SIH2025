require('dotenv').config();
const { createServerSupabaseClient } = require('../lib/supabase/client');

async function main() {
  try {
    console.log('Testing Supabase connection...');

    const supabase = createServerSupabaseClient();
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
