import { Pool } from 'pg';

let pool: Pool | null = null;

export function createPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
    });
  }
  return pool;
}

export function getPool(): Pool {
  if (!pool) return createPool();
  return pool;
}
