import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkSchema() {
  console.log('\nChecking document table schema...\n');

  const { data, error } = await supabase
    .from('document')
    .select('*')
    .limit(1);

  if (error) {
    console.error('Error:', error);
    return;
  }

  if (data && data.length > 0) {
    console.log('Sample document columns:');
    console.log(Object.keys(data[0]));
  } else {
    console.log('No documents found, checking raw SQL...');

    // Check table definition
    const { data: columns } = await supabase
      .rpc('get_table_columns', { table_name: 'document' })
      .catch(() => ({ data: null }));

    console.log('Columns:', columns);
  }
}

checkSchema();
