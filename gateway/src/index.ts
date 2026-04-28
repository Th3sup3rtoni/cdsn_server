import path from 'path';
import dotenv from 'dotenv';
dotenv.config({ path: path.resolve(__dirname, '../../env/gateway.env') });

import http from 'node:http';
import Fastify, { FastifyRequest, FastifyReply } from 'fastify';
import cors from '@fastify/cors';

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

const routes: { prefix: string; upstream: string }[] = [
  { prefix: '/api/projects',  upstream: PROJECTS_URL  },
  { prefix: '/api/library',   upstream: LIBRARY_URL   },
  { prefix: '/api/spice',     upstream: SPICE_URL     },
  { prefix: '/api/files',     upstream: FILES_URL     },
  { prefix: '/api/schematic', upstream: SCHEMATIC_URL },
  { prefix: '/api/analysis',  upstream: ANALYSIS_URL  },
  { prefix: '/api/arduino',   upstream: ARDUINO_URL   },
];

function proxyRequest(upstream: string, prefix: string) {
  return async (req: FastifyRequest, reply: FastifyReply) => {
    const targetPath = (req.url as string).replace(prefix, prefix.replace('/api', ''));
    const upstreamUrl = new URL(targetPath, upstream);

    const options: http.RequestOptions = {
      hostname: upstreamUrl.hostname,
      port: upstreamUrl.port || 80,
      path: upstreamUrl.pathname + upstreamUrl.search,
      method: req.method,
      headers: { ...req.headers, host: upstreamUrl.host },
    };

    await new Promise<void>((resolve) => {
      const proxyReq = http.request(options, (proxyRes) => {
        reply.code(proxyRes.statusCode ?? 502);
        for (const [k, v] of Object.entries(proxyRes.headers)) {
          if (v !== undefined) reply.header(k, v as string);
        }
        reply.send(proxyRes);
        resolve();
      });

      proxyReq.on('error', (err) => {
        app.log.error(err);
        reply.code(502).send({ error: 'Bad Gateway', message: err.message });
        resolve();
      });

      const rawBody = (req.raw as any)._readableState ? req.raw : null;
      if (rawBody) {
        rawBody.pipe(proxyReq);
        rawBody.on('end', () => {});
      } else {
        proxyReq.end();
      }
    });
  };
}

for (const { prefix, upstream } of routes) {
  app.all(`${prefix}/*`, proxyRequest(upstream, prefix));
  app.all(prefix, proxyRequest(upstream, prefix));
}

app.get('/health', async () => ({
  status: 'ok',
  service: 'gateway',
  upstreams: routes.map((r) => ({ prefix: r.prefix, upstream: r.upstream })),
}));

const port = Number(process.env.PORT) || 3000;
app.listen({ port, host: '0.0.0.0' }, (err) => {
  if (err) { app.log.error(err); process.exit(1); }
});
