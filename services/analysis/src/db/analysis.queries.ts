import { Pool } from 'pg';

export async function saveRun(pool: Pool, data: {
  schematic_id?: string; analysis_type: string; input_params: any; result: any; status: string;
}) {
  const res = await pool.query(
    `INSERT INTO analysis_runs (schematic_id, analysis_type, input_params, result, status)
     VALUES ($1,$2,$3,$4,$5) RETURNING *`,
    [data.schematic_id || null, data.analysis_type, JSON.stringify(data.input_params),
     JSON.stringify(data.result), data.status]
  );
  return res.rows[0];
}

export async function getRuns(pool: Pool, schematic_id?: string) {
  if (schematic_id) {
    const res = await pool.query('SELECT * FROM analysis_runs WHERE schematic_id=$1 ORDER BY created_at DESC', [schematic_id]);
    return res.rows;
  }
  const res = await pool.query('SELECT * FROM analysis_runs ORDER BY created_at DESC LIMIT 100');
  return res.rows;
}

export async function getRunById(pool: Pool, id: string) {
  const res = await pool.query('SELECT * FROM analysis_runs WHERE id=$1', [id]);
  return res.rows[0] || null;
}

export async function deleteRunById(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM analysis_runs WHERE id=$1 RETURNING id', [id]);
  return res.rowCount > 0;
}
