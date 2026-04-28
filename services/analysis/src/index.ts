import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../../env/analysis.env') });

import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Pool } from 'pg';
import { analysisRoutes } from './routes/analysis.routes';

const app = Fastify({ logger: true });
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.register(cors, { origin: true });
app.register(async (instance) => { await analysisRoutes(instance, pool); });
const healthResponse = () => ({ name: 'analysis', status: 'running', timestamp: new Date().toISOString() });
app.get('/', async () => healthResponse());
app.get('/health', async () => healthResponse());

const port = Number(process.env.PORT) || 3006;
app.listen({ port, host: '0.0.0.0' }, (err) => {
  if (err) { app.log.error(err); process.exit(1); }
});
