import dotenv from 'dotenv';
import { Pool, PoolConfig } from 'pg';

dotenv.config();

const poolConfig: PoolConfig = {
  // Use Supabase PostgreSQL connection string (via connection pooler)
  connectionString: process.env.DATABASE_URL,
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
  connectionTimeoutMillis: 10000, // Wait up to 10 seconds for connection
  ssl: {
    rejectUnauthorized: false, // Accept self-signed certificates (Supabase uses valid certs)
  },
};

// Create PostgreSQL connection pool
export const pool = new Pool(poolConfig);

// Handle pool errors
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
  process.exit(-1);
});

// Test connection on startup
pool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('❌ PostgreSQL connection failed:', err.message);
  } else {
    console.log('✅ PostgreSQL connected successfully at:', res.rows[0].now);
  }
});

// Export query helper
export const query = (text: string, params?: any[]) => pool.query(text, params);

export default pool;
