import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';
import * as q from '../db/projects.queries';

export async function projectRoutes(app: FastifyInstance, pool: Pool) {
  app.get('/projects', async (req, reply) => {
    const rows = await q.getAllProjects(pool);
    return rows;
  });

  app.get('/projects/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const row = await q.getProjectById(pool, id);
    if (!row) return reply.status(404).send({ error: 'Project not found' });
    return row;
  });

  app.post('/projects', async (req, reply) => {
    const { name, decimal_number } = req.body as { name: string; decimal_number: string };
    if (!name || !decimal_number) {
      return reply.status(400).send({ error: 'name and decimal_number are required' });
    }
    try {
      const row = await q.createProject(pool, name, decimal_number);
      return reply.status(201).send(row);
    } catch (e: any) {
      if (e.code === '23505') return reply.status(409).send({ error: 'decimal_number already exists' });
      throw e;
    }
  });

  app.put('/projects/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { name, decimal_number } = req.body as { name: string; decimal_number: string };
    if (!name || !decimal_number) {
      return reply.status(400).send({ error: 'name and decimal_number are required' });
    }
    try {
      const row = await q.updateProject(pool, id, name, decimal_number);
      if (!row) return reply.status(404).send({ error: 'Project not found' });
      return row;
    } catch (e: any) {
      if (e.code === '23505') return reply.status(409).send({ error: 'decimal_number already exists' });
      throw e;
    }
  });

  app.delete('/projects/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const row = await q.deleteProject(pool, id);
    if (!row) return reply.status(404).send({ error: 'Project not found' });
    return reply.status(204).send();
  });
}
