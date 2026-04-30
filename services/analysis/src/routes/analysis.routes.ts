import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';
import * as q from '../db/analysis.queries';
import { runDCAnalysis } from '../dc/nodalAnalysis';
import { calculateReliability } from '../dc/reliability';
import { generateOutputCurve } from '../dc/outputCurves';

const SCHEMATIC_URL = process.env.SCHEMATIC_URL || 'http://schematic:3005';
const SPICE_URL = process.env.SPICE_URL || 'http://spice:3003';

async function fetchJson(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.json();
}

export async function analysisRoutes(app: FastifyInstance, pool: Pool) {
  app.post('/dc-operating-point', async (req, reply) => {
    const { schematic_id, supply_voltage } = req.body as { schematic_id: string; supply_voltage: number };
    if (!schematic_id) return reply.status(400).send({ error: 'schematic_id is required' });

    let schematic: any;
    try {
      schematic = await fetchJson(`${SCHEMATIC_URL}/schematics/${schematic_id}`);
    } catch (e: any) {
      return reply.status(502).send({ error: `Failed to fetch schematic: ${e.message}` });
    }

    // Fetch SPICE params for each component in schematic
    const componentIds = [...new Set(
      schematic.nodes
        .filter((n: any) => n.component_id)
        .map((n: any) => n.component_id)
    )];

    const componentParams: any[] = [];
    for (const cid of componentIds) {
      try {
        const models: any[] = await fetchJson(`${SPICE_URL}/models?component_id=${cid}`);
        if (models.length > 0) {
          const params: any[] = await fetchJson(`${SPICE_URL}/models/${models[0].id}/parameters`);
          componentParams.push({ component_id: cid, params });
        }
      } catch {
        // No SPICE model — skip
      }
    }

    const result = runDCAnalysis(
      schematic.nodes,
      schematic.connections,
      componentParams,
      supply_voltage || 5
    );

    const run = await q.saveRun(pool, {
      schematic_id,
      analysis_type: 'dc-operating-point',
      input_params: { supply_voltage },
      result,
      status: 'completed',
    });

    return run;
  });

  app.post('/output-curves', async (req, reply) => {
    const { model_id, sweep } = req.body as {
      model_id: string;
      sweep: { param: string; from: number; to: number; steps: number };
    };
    if (!model_id || !sweep) return reply.status(400).send({ error: 'model_id and sweep are required' });

    let model: any;
    try {
      model = await fetchJson(`${SPICE_URL}/models/${model_id}`);
    } catch (e: any) {
      return reply.status(502).send({ error: `Failed to fetch model: ${e.message}` });
    }

    const params: any[] = await fetchJson(`${SPICE_URL}/models/${model_id}/parameters`);
    const points = generateOutputCurve(model.model_type, params, {
      ...sweep,
      steps: sweep.steps || 100,
    });

    const run = await q.saveRun(pool, {
      analysis_type: 'output-curves',
      input_params: { model_id, sweep },
      result: { modelType: model.model_type, points },
      status: 'completed',
    });

    return run;
  });

  app.post('/reliability', async (req, reply) => {
    const { component_id, temperature_c, stress_ratio } = req.body as {
      component_id?: string; temperature_c: number; stress_ratio: number;
    };

    if (temperature_c === undefined || stress_ratio === undefined) {
      return reply.status(400).send({ error: 'temperature_c and stress_ratio are required' });
    }

    const result = calculateReliability(temperature_c, stress_ratio);

    const run = await q.saveRun(pool, {
      analysis_type: 'reliability',
      input_params: { component_id, temperature_c, stress_ratio },
      result,
      status: 'completed',
    });

    return run;
  });

  app.get('/runs', async (req) => {
    const { schematic_id } = req.query as { schematic_id?: string };
    return q.getRuns(pool, schematic_id);
  });

  app.get('/runs/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const row = await q.getRunById(pool, id);
    if (!row) return reply.status(404).send({ error: 'Run not found' });
    return row;
  });

  app.delete('/runs/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const deleted = await q.deleteRunById(pool, id);
    if (!deleted) return reply.status(404).send({ error: 'Run not found' });
    return reply.status(204).send();
  });
}
