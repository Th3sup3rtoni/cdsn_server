/** Базовый класс для всех бизнес-ошибок приложения. Несёт HTTP-статус. */
export class AppError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = 'AppError';
  }
}

/** 404 — запрашиваемый ресурс не найден в БД. */
export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, `${resource} not found`);
  }
}

/** 400 — невалидные входные данные от клиента. */
export class ValidationError extends AppError {
  constructor(message: string) {
    super(400, message);
  }
}

/** 409 — конфликт уникальности (например, дублирующий decimal_number проекта). */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(409, message);
  }
}

/**
 * Нормализует любое пойманное исключение в { statusCode, message }.
 * AppError отдаёт свой код, остальные ошибки → 500.
 */
export function errorHandler(error: unknown): { statusCode: number; message: string } {
  if (error instanceof AppError) {
    return { statusCode: error.statusCode, message: error.message };
  }
  const msg = error instanceof Error ? error.message : 'Internal server error';
  return { statusCode: 500, message: msg };
}
