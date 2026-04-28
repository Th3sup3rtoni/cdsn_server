import path from 'path';
import dotenv from 'dotenv';

export function loadEnv(serviceName: string): void {
  const envPath = path.resolve(__dirname, '../../../env', `${serviceName}.env`);
  const result = dotenv.config({ path: envPath });
  if (result.error) {
    console.warn(`[env] Could not load ${envPath}, using process env`);
  }
}
