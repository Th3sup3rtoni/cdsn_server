import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';
import * as q from '../db/library.queries';

/**
 * Регистрирует маршруты библиотеки электронных компонентов.
 * GET    /components              — список (фильтры: ?type=BJT&project_id=...)
 * GET    /components/:id         — компонент + его спецификации
 * POST   /components             — создать { type, name, ... }
 * PUT    /components/:id         — обновить компонент
 * DELETE /components/:id         — удалить компонент
 * GET    /components/:id/specs   — спецификации компонента
 * POST   /components/:id/specs   — добавить спецификацию { key, value, unit }
 * PUT    /components/:id/specs/:specId  — обновить спецификацию
 * DELETE /components/:id/specs/:specId  — удалить спецификацию
 * GET    /types                  — список допустимых типов компонентов
 */
export async function libraryRoutes(app: FastifyInstance, pool: Pool) {
  app.get('/components', async (req) => {
    const { type, project_id } = req.query as { type?: string; project_id?: string };
    return q.getComponents(pool, { type, project_id });
  });

  app.get('/components/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const row = await q.getComponentById(pool, id);
    if (!row) return reply.status(404).send({ error: 'Component not found' });
    return row;
  });

  app.post('/components', async (req, reply) => {
    const body = req.body as any;
    if (!body.type || !body.name) {
      return reply.status(400).send({ error: 'type and name are required' });
    }
    const row = await q.createComponent(pool, body);
    return reply.status(201).send(row);
  });

  app.put('/components/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = req.body as any;
    if (!body.type || !body.name) {
      return reply.status(400).send({ error: 'type and name are required' });
    }
    const row = await q.updateComponent(pool, id, body);
    if (!row) return reply.status(404).send({ error: 'Component not found' });
    return row;
  });

  app.delete('/components/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const row = await q.deleteComponent(pool, id);
    if (!row) return reply.status(404).send({ error: 'Component not found' });
    return reply.status(204).send();
  });

  // Specs
  app.get('/components/:id/specs', async (req, reply) => {
    const { id } = req.params as { id: string };
    return q.getSpecs(pool, id);
  });

  app.post('/components/:id/specs', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { key, value, unit } = req.body as { key: string; value: string; unit?: string };
    if (!key || !value) return reply.status(400).send({ error: 'key and value are required' });
    const row = await q.addSpec(pool, id, key, value, unit);
    return reply.status(201).send(row);
  });

  app.put('/components/:id/specs/:specId', async (req, reply) => {
    const { specId } = req.params as { id: string; specId: string };
    const { key, value, unit } = req.body as { key: string; value: string; unit?: string };
    if (!key || !value) return reply.status(400).send({ error: 'key and value are required' });
    const row = await q.updateSpec(pool, specId, key, value, unit);
    if (!row) return reply.status(404).send({ error: 'Spec not found' });
    return row;
  });

  app.delete('/components/:id/specs/:specId', async (req, reply) => {
    const { specId } = req.params as { id: string; specId: string };
    const row = await q.deleteSpec(pool, specId);
    if (!row) return reply.status(404).send({ error: 'Spec not found' });
    return reply.status(204).send();
  });

  app.get('/types', async () => {
    return ['BJT', 'MOSFET', 'ZENER', 'DIODE', 'RESISTOR', 'CAPACITOR', 'INDUCTOR', 'OTHER'];
  });
}
