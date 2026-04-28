import { Pool } from 'pg';

export async function getDevices(pool: Pool) {
  const res = await pool.query('SELECT * FROM arduino_devices ORDER BY label');
  return res.rows;
}

export async function getDeviceById(pool: Pool, id: string) {
  const res = await pool.query('SELECT * FROM arduino_devices WHERE id=$1', [id]);
  return res.rows[0] || null;
}

export async function createDevice(pool: Pool, label: string, endpoint_url: string) {
  const res = await pool.query(
    'INSERT INTO arduino_devices (label, endpoint_url) VALUES ($1,$2) RETURNING *',
    [label, endpoint_url]
  );
  return res.rows[0];
}

export async function deleteDevice(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM arduino_devices WHERE id=$1 RETURNING id', [id]);
  return res.rows[0] || null;
}

export async function updateDeviceLastSeen(pool: Pool, id: string) {
  await pool.query('UPDATE arduino_devices SET last_seen=NOW() WHERE id=$1', [id]);
}

export async function saveReadings(pool: Pool, device_id: string, readings: { sensor_type: string; value: number; unit: string }[]) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const r of readings) {
      await client.query(
        'INSERT INTO sensor_readings (device_id, sensor_type, value, unit) VALUES ($1,$2,$3,$4)',
        [device_id, r.sensor_type, r.value, r.unit || '']
      );
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function getReadings(pool: Pool, device_id: string, limit: number) {
  const res = await pool.query(
    'SELECT * FROM sensor_readings WHERE device_id=$1 ORDER BY recorded_at DESC LIMIT $2',
    [device_id, limit]
  );
  return res.rows;
}
