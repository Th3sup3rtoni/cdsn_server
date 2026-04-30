/** Публичное API пакета @cdsn/core — shared утилиты для всех микросервисов. */
export { createPool, getPool } from './db';
export { loadEnv } from './env';
export { AppError, NotFoundError, ValidationError, ConflictError, errorHandler } from './errors';
