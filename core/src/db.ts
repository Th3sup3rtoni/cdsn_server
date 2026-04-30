import { Pool } from 'pg';

/** Синглтон-инстанс пула соединений PostgreSQL. */
let pool: Pool | null = null;

/**
 * Создаёт пул соединений с PostgreSQL (singleton).
 * Читает DATABASE_URL из переменных окружения.
 * Повторный вызов возвращает уже существующий пул.
 */
export function createPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 10,
    });
  }
  return pool;
}

/**
 * Возвращает текущий пул соединений.
 * Если пул ещё не создан — инициализирует его через createPool().
 */
export function getPool(): Pool {
  if (!pool) return createPool();
  return pool;
}
