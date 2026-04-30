import { Pool } from 'pg';

/**
 * SQL-запросы сервиса spice.
 * Структура БД:
 *   spice_models        — SPICE-модель компонента (SHOCKLEY / EBERS_MOLL / MOSFET_L1)
 *   spice_measurements  — загруженные измерения { v, i }[] в JSONB
 *   spice_parameters    — фитированные/ручные параметры модели
 *   spice_fit_jobs      — журнал запусков фитинга с результатом и статусом
 */

/** Возвращает все SPICE-модели, опционально отфильтрованные по component_id. */
export async function getModels(pool: Pool, component_id?: string) {
  if (component_id) {
    const res = await pool.query('SELECT * FROM spice_models WHERE component_id=$1 ORDER BY created_at DESC', [component_id]);
    return res.rows;
  }
  const res = await pool.query('SELECT * FROM spice_models ORDER BY created_at DESC');
  return res.rows;
}

/** Возвращает модель с параметрами и заголовками измерений (без самих точек). */
export async function getModelById(pool: Pool, id: string) {
  const model = await pool.query('SELECT * FROM spice_models WHERE id=$1', [id]);
  if (!model.rows[0]) return null;
  const params = await pool.query('SELECT * FROM spice_parameters WHERE model_id=$1', [id]);
  const measurements = await pool.query('SELECT id, label FROM spice_measurements WHERE model_id=$1', [id]);
  return { ...model.rows[0], parameters: params.rows, measurements: measurements.rows };
}

/** Создаёт новую SPICE-модель для компонента. model_type: SHOCKLEY | EBERS_MOLL | MOSFET_L1. */
export async function createModel(pool: Pool, component_id: string, model_type: string) {
  const res = await pool.query(
    'INSERT INTO spice_models (component_id, model_type) VALUES ($1,$2) RETURNING *',
    [component_id, model_type]
  );
  return res.rows[0];
}

export async function deleteModel(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM spice_models WHERE id=$1 RETURNING id', [id]);
  return res.rows[0] || null;
}

/** Возвращает все наборы измерений для модели (включая JSONB-данные точек). */
export async function getMeasurements(pool: Pool, model_id: string) {
  const res = await pool.query('SELECT * FROM spice_measurements WHERE model_id=$1', [model_id]);
  return res.rows;
}

export async function addMeasurement(pool: Pool, model_id: string, label: string, data: any) {
  const res = await pool.query(
    'INSERT INTO spice_measurements (model_id, label, data) VALUES ($1,$2,$3) RETURNING *',
    [model_id, label, JSON.stringify(data)]
  );
  return res.rows[0];
}

export async function deleteMeasurement(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM spice_measurements WHERE id=$1 RETURNING id', [id]);
  return res.rows[0] || null;
}

// Parameters
export async function getParameters(pool: Pool, model_id: string) {
  const res = await pool.query('SELECT * FROM spice_parameters WHERE model_id=$1', [model_id]);
  return res.rows;
}

export async function upsertParameters(pool: Pool, model_id: string, params: { name: string; value: number; unit: string; source: string }[]) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM spice_parameters WHERE model_id=$1 AND source!=$2', [model_id, 'manual']);
    for (const p of params) {
      await client.query(
        'INSERT INTO spice_parameters (model_id, name, value, unit, source) VALUES ($1,$2,$3,$4,$5)',
        [model_id, p.name, p.value, p.unit, p.source]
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

export async function updateParameter(pool: Pool, id: string, value: number) {
  const res = await pool.query(
    'UPDATE spice_parameters SET value=$1, source=$2 WHERE id=$3 RETURNING *',
    [value, 'manual', id]
  );
  return res.rows[0] || null;
}

// Fit jobs
export async function createFitJob(pool: Pool, model_id: string, algorithm: string) {
  const res = await pool.query(
    'INSERT INTO spice_fit_jobs (model_id, algorithm, started_at) VALUES ($1,$2,NOW()) RETURNING *',
    [model_id, algorithm]
  );
  return res.rows[0];
}

export async function updateFitJob(pool: Pool, id: string, status: string, result: any, error?: string) {
  const res = await pool.query(
    'UPDATE spice_fit_jobs SET status=$1, result=$2, error=$3, finished_at=NOW() WHERE id=$4 RETURNING *',
    [status, result ? JSON.stringify(result) : null, error || null, id]
  );
  return res.rows[0];
}

export async function getFitJob(pool: Pool, id: string) {
  const res = await pool.query('SELECT * FROM spice_fit_jobs WHERE id=$1', [id]);
  return res.rows[0] || null;
}
