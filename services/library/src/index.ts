/**
 * Точка входа сервиса library (порт 3002).
 * Хранит библиотеку электронных компонентов (BJT, MOSFET, Zener и др.)
 * с возможностью привязки к проекту и хранения произвольных спецификаций.
 */
import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../../env/library.env') });

import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Pool } from 'pg';
import { libraryRoutes } from './routes/library.routes';

const app = Fastify({ logger: true });
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.register(cors, { origin: true });
app.register(async (instance) => { await libraryRoutes(instance, pool); });
const healthResponse = () => ({ name: 'library', status: 'running', timestamp: new Date().toISOString() });
app.get('/', async () => healthResponse());
app.get('/health', async () => healthResponse());

const port = Number(process.env.PORT) || 3002;
app.listen({ port, host: '0.0.0.0' }, (err) => {
  if (err) { app.log.error(err); process.exit(1); }
});
