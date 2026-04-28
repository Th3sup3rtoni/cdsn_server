import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../env/gateway.env') });

import Fastify from 'fastify';
import cors from '@fastify/cors';
import httpProxy from '@fastify/http-proxy';

const app = Fastify({ logger: true });

const PROJECTS_URL  = process.env.PROJECTS_URL  || 'http://localhost:3001';
const LIBRARY_URL   = process.env.LIBRARY_URL   || 'http://localhost:3002';
const SPICE_URL     = process.env.SPICE_URL     || 'http://localhost:3003';
const FILES_URL     = process.env.FILES_URL     || 'http://localhost:3004';
const SCHEMATIC_URL = process.env.SCHEMATIC_URL || 'http://localhost:3005';
const ANALYSIS_URL  = process.env.ANALYSIS_URL  || 'http://localhost:3006';
const ARDUINO_URL   = process.env.ARDUINO_URL   || 'http://localhost:3007';
const CORS_ORIGIN   = process.env.CORS_ORIGIN   || 'http://localhost:5173';

app.register(cors, { origin: CORS_ORIGIN, methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'] });

const proxies: { prefix: string; upstream: string }[] = [
  { prefix: '/api/projects',  upstream: PROJECTS_URL  },
  { prefix: '/api/library',   upstream: LIBRARY_URL   },
  { prefix: '/api/spice',     upstream: SPICE_URL     },
  { prefix: '/api/files',     upstream: FILES_URL     },
  { prefix: '/api/schematic', upstream: SCHEMATIC_URL },
  { prefix: '/api/analysis',  upstream: ANALYSIS_URL  },
  { prefix: '/api/arduino',   upstream: ARDUINO_URL   },
];

for (const { prefix, upstream } of proxies) {
  app.register(httpProxy, {
    upstream,
    prefix,
    rewritePrefix: prefix.replace('/api', ''),
    http2: false,
  });
}

app.get('/health', async () => ({
  status: 'ok',
  service: 'gateway',
  upstreams: proxies.map((p) => ({ prefix: p.prefix, upstream: p.upstream })),
}));

const port = Number(process.env.PORT) || 3000;
app.listen({ port, host: '0.0.0.0' }, (err) => {
  if (err) { app.log.error(err); process.exit(1); }
});
