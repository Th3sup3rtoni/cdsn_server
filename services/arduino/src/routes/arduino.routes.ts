import { FastifyInstance } from 'fastify';
import { Pool } from 'pg';
import * as q from '../db/arduino.queries';

export async function arduinoRoutes(app: FastifyInstance, pool: Pool) {
  app.get('/devices', async () => q.getDevices(pool));

  app.post('/devices', async (req, reply) => {
    const { label, endpoint_url } = req.body as { label: string; endpoint_url: string };
    if (!label || !endpoint_url) {
      return reply.status(400).send({ error: 'label and endpoint_url are required' });
    }
    const row = await q.createDevice(pool, label, endpoint_url);
    return reply.status(201).send(row);
  });

  app.delete('/devices/:id', async (req, reply) => {
    const { id } = req.params as { id: string };
    const row = await q.deleteDevice(pool, id);
    if (!row) return reply.status(404).send({ error: 'Device not found' });
    return reply.status(204).send();
  });

  app.post('/devices/:id/poll', async (req, reply) => {
    const { id } = req.params as { id: string };
    const device = await q.getDeviceById(pool, id);
    if (!device) return reply.status(404).send({ error: 'Device not found' });

    let data: any;
    try {
      const res = await fetch(device.endpoint_url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) throw new Error(`Device returned ${res.status}`);
      data = await res.json();
    } catch (e: any) {
      return reply.status(502).send({ error: `Could not reach device: ${e.message}` });
    }

    await q.updateDeviceLastSeen(pool, id);

    // Expect device to return: { readings: [{sensor_type, value, unit}] }
    // or flat: { temperature: 25, humidity: 60 }
    let readings: { sensor_type: string; value: number; unit: string }[] = [];

    if (Array.isArray(data.readings)) {
      readings = data.readings;
    } else if (typeof data === 'object') {
      readings = Object.entries(data)
        .filter(([, v]) => typeof v === 'number')
        .map(([k, v]) => ({ sensor_type: k, value: v as number, unit: '' }));
    }

    if (readings.length > 0) {
      await q.saveReadings(pool, id, readings);
    }

    return { device_id: id, readings_saved: readings.length, data };
  });

  app.get('/readings', async (req) => {
    const { device_id, limit } = req.query as { device_id: string; limit?: string };
    return q.getReadings(pool, device_id, Number(limit) || 100);
  });

  app.post('/readings', async (req, reply) => {
    // Push endpoint: device sends readings directly
    const { device_id, readings } = req.body as {
      device_id: string;
      readings: { sensor_type: string; value: number; unit: string }[];
    };
    if (!device_id || !Array.isArray(readings)) {
      return reply.status(400).send({ error: 'device_id and readings array required' });
    }
    await q.saveReadings(pool, device_id, readings);
    await q.updateDeviceLastSeen(pool, device_id);
    return { saved: readings.length };
  });
}
