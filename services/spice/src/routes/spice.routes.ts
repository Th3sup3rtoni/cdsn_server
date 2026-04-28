import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';
import * as q from '../db/spice.queries.js';
import { fitModel, Algorithm } from '../fitting/fitter.js';

export async function spiceRoutes(app: FastifyInstance, pool: Pool) {
  // Models
  app.get('/models', async (req) => {
    const { component_id } = req.query as { component_id?: string };
    return q.getModels(pool, component_id);
  });

  app.post('/models', async (req, reply) => {
    const { component_id, model_type } = req.body as { component_id: string; model_type: string };
    if (!component_id || !model_type) {
      return reply.status(400).send({ error: 'component_id and model_type are required' });
    }
    const row = await q.createModel(pool, component_id, model_type);
    return reply.status(201).send(row);
  });

  app.get('/models/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const row = await q.getModelById(pool, id);
    if (!row) return reply.status(404).send({ error: 'Model not found' });
    return row;
  });

  app.delete('/models/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const row = await q.deleteModel(pool, id);
    if (!row) return reply.status(404).send({ error: 'Model not found' });
    return reply.status(204).send();
  });

  // Measurements
  app.get('/models/:id/measurements', async (req) => {
    const { id } = req.params as { id: string };
    return q.getMeasurements(pool, id);
  });

  app.post('/models/:id/measurements', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { label, points } = req.body as { label: string; points: { v: number; i: number }[] };
    if (!points || !Array.isArray(points)) {
      return reply.status(400).send({ error: 'points array is required' });
    }
    const row = await q.addMeasurement(pool, id, label || '', { points });
    return reply.status(201).send(row);
  });

  app.delete('/models/:id/measurements/:mid', async (req, reply) => {
    const { mid } = req.params as { id: string; mid: string };
    const row = await q.deleteMeasurement(pool, mid);
    if (!row) return reply.status(404).send({ error: 'Measurement not found' });
    return reply.status(204).send();
  });

  // Fitting
  app.post('/models/:id/fit', async (req, reply) => {
    const { id } = req.params as { id: string };
    const { algorithm } = req.body as { algorithm: Algorithm };

    if (!['nelder-mead', 'lm', 'de'].includes(algorithm)) {
      return reply.status(400).send({ error: 'algorithm must be nelder-mead, lm, or de' });
    }

    const model = await q.getModelById(pool, id);
    if (!model) return reply.status(404).send({ error: 'Model not found' });

    const measurements = await q.getMeasurements(pool, id);
    if (measurements.length === 0) {
      return reply.status(400).send({ error: 'No measurements uploaded yet' });
    }

    const allPoints = measurements.flatMap((m: any) => m.data?.points || []);
    if (allPoints.length === 0) {
      return reply.status(400).send({ error: 'Measurement data has no points' });
    }

    const job = await q.createFitJob(pool, id, algorithm);

    try {
      const result = fitModel(model.model_type, allPoints, algorithm);
      await q.upsertParameters(pool, id, result.params.map((p) => ({ ...p, source: algorithm })));
      const updatedJob = await q.updateFitJob(pool, job.id, 'completed', result);
      return updatedJob;
    } catch (e: any) {
      const updatedJob = await q.updateFitJob(pool, job.id, 'failed', null, e.message);
      return reply.status(500).send(updatedJob);
    }
  });

  app.get('/models/:id/fit/:jobId', async (req, reply) => {
    const { jobId } = req.params as { id: string; jobId: string };
    const job = await q.getFitJob(pool, jobId);
    if (!job) return reply.status(404).send({ error: 'Job not found' });
    return job;
  });

  // Parameters
  app.get('/models/:id/parameters', async (req) => {
    const { id } = req.params as { id: string };
    return q.getParameters(pool, id);
  });

  app.put('/models/:id/parameters/:pid', async (req, reply) => {
    const { pid } = req.params as { id: string; pid: string };
    const { value } = req.body as { value: number };
    if (value === undefined) return reply.status(400).send({ error: 'value is required' });
    const row = await q.updateParameter(pool, pid, value);
    if (!row) return reply.status(404).send({ error: 'Parameter not found' });
    return row;
  });
}
