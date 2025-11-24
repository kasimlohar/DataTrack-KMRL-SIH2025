import { pool } from '../src/config/postgres';

async function insertTestUser() {
  try {
    const sql = `
      INSERT INTO "user" (id, email, name, role, department)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;

    const values = [
      '00000000-0000-0000-0000-000000000001',
      'test@kmrl.com',
      'Test User',
      'ADMIN',
      'OPERATIONS'
    ]; const result = await pool.query(sql, values);

    console.log('✅ Test user created successfully');
    console.log('User details:', result.rows[0]);

  } catch (error: any) {
    console.error('❌ Error creating test user:', error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

insertTestUser();
