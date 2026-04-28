import { Pool } from 'pg';

export async function getAllProjects(pool: Pool) {
  const res = await pool.query('SELECT * FROM projects ORDER BY created_at DESC');
  return res.rows;
}

export async function getProjectById(pool: Pool, id: string) {
  const res = await pool.query('SELECT * FROM projects WHERE id = $1', [id]);
  return res.rows[0] || null;
}

export async function createProject(pool: Pool, name: string, decimal_number: string) {
  const res = await pool.query(
    'INSERT INTO projects (name, decimal_number) VALUES ($1, $2) RETURNING *',
    [name, decimal_number]
  );
  return res.rows[0];
}

export async function updateProject(pool: Pool, id: string, name: string, decimal_number: string) {
  const res = await pool.query(
    'UPDATE projects SET name=$1, decimal_number=$2, updated_at=NOW() WHERE id=$3 RETURNING *',
    [name, decimal_number, id]
  );
  return res.rows[0] || null;
}

export async function deleteProject(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM projects WHERE id=$1 RETURNING id', [id]);
  return res.rows[0] || null;
}
