import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../../env/schematic.env') });

import Fastify from 'fastify';
import cors from '@fastify/cors';
import { Pool } from 'pg';
import { schematicRoutes } from './routes/schematic.routes';

const app = Fastify({ logger: true });
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

app.register(cors, { origin: true });
app.register(async (instance) => { await schematicRoutes(instance, pool); });
const healthResponse = () => ({ name: 'schematic', status: 'running', timestamp: new Date().toISOString() });
app.get('/', async () => healthResponse());
app.get('/health', async () => healthResponse());

const port = Number(process.env.PORT) || 3005;
app.listen({ port, host: '0.0.0.0' }, (err) => {
  if (err) { app.log.error(err); process.exit(1); }
});
