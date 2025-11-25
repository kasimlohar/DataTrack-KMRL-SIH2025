import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

async function createTestUser() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });

  try {
    console.log('Creating test user...');

    const result = await pool.query(`
      INSERT INTO "user" (id, email, name, role, department, is_active, created_at)
      VALUES (
        gen_random_uuid(),
        'test@kmrl.com',
        'Test User',
        'STAFF',
        'OPERATIONS',
        TRUE,
        NOW()
      )
      ON CONFLICT (email) DO UPDATE
      SET name = EXCLUDED.name
      RETURNING id, email, name, role, department;
    `);

    console.log('✅ Test user created/updated:');
    console.log(result.rows[0]);
    console.log('\nUser ID:', result.rows[0].id);

    await pool.end();
    return result.rows[0].id;
  } catch (error) {
    console.error('❌ Error:', error);
    await pool.end();
    throw error;
  }
}

createTestUser();
