import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../../env/files.env') });

import Fastify from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import { Pool } from 'pg';
import { fileRoutes } from './routes/files.routes';

const app = Fastify({ logger: true });
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const maxFileSizeMb = Number(process.env.MAX_FILE_SIZE_MB) || 50;

app.register(cors, { origin: true });
app.register(multipart, { limits: { fileSize: maxFileSizeMb * 1024 * 1024 } });

app.register(async (instance) => { await fileRoutes(instance, pool); });
const healthResponse = () => ({ name: 'files', status: 'running', timestamp: new Date().toISOString() });
app.get('/', async () => healthResponse());
app.get('/health', async () => healthResponse());

const port = Number(process.env.PORT) || 3004;
app.listen({ port, host: '0.0.0.0' }, (err) => {
  if (err) { app.log.error(err); process.exit(1); }
});
