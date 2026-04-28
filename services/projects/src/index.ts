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

app.get('/health', async () => ({ status: 'ok', service: 'projects' }));

const port = Number(process.env.PORT) || 3001;
app.listen({ port, host: '0.0.0.0' }, (err) => {
  if (err) { app.log.error(err); process.exit(1); }
});
