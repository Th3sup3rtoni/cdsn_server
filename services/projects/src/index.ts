/**
 * Точка входа сервиса projects (порт 3001).
 * Управляет проектами цифровых двойников: CRUD по таблице projects.
 * Подключается к PostgreSQL через DATABASE_URL из projects.env.
 */
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../../env/projects.env') });

import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Pool } from 'pg';
import { projectRoutes } from './routes/projects.routes';

const app = Fastify({ logger: true });
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.register(cors, { origin: true });

app.register(async (instance) => {
  await projectRoutes(instance, pool);
});

const healthResponse = () => ({ name: 'projects', status: 'running', timestamp: new Date().toISOString() });
app.get('/', async () => healthResponse());
app.get('/health', async () => healthResponse());

const port = Number(process.env.PORT) || 3001;
app.listen({ port, host: '0.0.0.0' }, (err) => {
  if (err) { app.log.error(err); process.exit(1); }
});
