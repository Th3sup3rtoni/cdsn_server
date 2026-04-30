import path from 'path';
import dotenv from 'dotenv';

/**
 * Загружает env-файл для указанного сервиса из папки /env.
 * Например, loadEnv('projects') загрузит env/projects.env.
 * Если файл не найден — выводит предупреждение и работает с process.env как есть.
 * @param serviceName - имя сервиса (projects, library, spice и т.д.)
 */
export function loadEnv(serviceName: string): void {
  const envPath = path.resolve(__dirname, '../../../env', `${serviceName}.env`);
  const result = dotenv.config({ path: envPath });
  if (result.error) {
    console.warn(`[env] Could not load ${envPath}, using process env`);
  }
}
