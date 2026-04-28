import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';
import * as q from '../db/schematic.queries';

export async function schematicRoutes(app: FastifyInstance, pool: Pool) {
  app.get('/schematics', async (req) => {
    const { project_id } = req.query as { project_id?: string };
    return q.getSchematics(pool, project_id);
  });

  app.post('/schematics', async (req, reply) => {
    const { project_id, name } = req.body as { project_id: string; name?: string };
    if (!project_id) return reply.status(400).send({ error: 'project_id is required' });
    const row = await q.createSchematic(pool, project_id, name || 'Untitled');
    return reply.status(201).send(row);
  });

  app.get('/schematics/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const row = await q.getSchematicById(pool, id);
    if (!row) return reply.status(404).send({ error: 'Schematic not found' });
    return row;
  });

  app.put('/schematics/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { name } = req.body as { name: string };
    const row = await q.updateSchematicMeta(pool, id, name);
    if (!row) return reply.status(404).send({ error: 'Schematic not found' });
    return row;
  });

  app.delete('/schematics/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const row = await q.deleteSchematic(pool, id);
    if (!row) return reply.status(404).send({ error: 'Schematic not found' });
    return reply.status(204).send();
  });

  // Bulk replace nodes
  app.put('/schematics/:id/nodes', async (req, reply) => {
    const { id } = req.params as { id: string };
    const nodes = req.body as any[];
    if (!Array.isArray(nodes)) return reply.status(400).send({ error: 'Body must be an array of nodes' });
    const rows = await q.bulkReplaceNodes(pool, id, nodes);
    return rows;
  });

  // Bulk replace connections
  app.put('/schematics/:id/connections', async (req, reply) => {
    const { id } = req.params as { id: string };
    const connections = req.body as any[];
    if (!Array.isArray(connections)) return reply.status(400).send({ error: 'Body must be an array of connections' });
    const rows = await q.bulkReplaceConnections(pool, id, connections);
    return rows;
  });

  // Single node
  app.post('/schematics/:id/nodes', async (req, reply) => {
    const { id } = req.params as { id: string };
    const node = req.body as any;
    const row = await q.addNode(pool, id, node);
    return reply.status(201).send(row);
  });

  app.delete('/schematics/:id/nodes/:nodeId', async (req, reply) => {
    const { nodeId } = req.params as { id: string; nodeId: string };
    const row = await q.deleteNode(pool, nodeId);
    if (!row) return reply.status(404).send({ error: 'Node not found' });
    return reply.status(204).send();
  });

  // Single connection
  app.post('/schematics/:id/connections', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { from_node, to_node, label } = req.body as { from_node: string; to_node: string; label?: string };
    if (!from_node || !to_node) return reply.status(400).send({ error: 'from_node and to_node are required' });
    const row = await q.addConnection(pool, id, from_node, to_node, label);
    return reply.status(201).send(row);
  });

  app.delete('/schematics/:id/connections/:cid', async (req, reply) => {
    const { cid } = req.params as { id: string; cid: string };
    const row = await q.deleteConnection(pool, cid);
    if (!row) return reply.status(404).send({ error: 'Connection not found' });
    return reply.status(204).send();
  });
}
