import { Pool } from 'pg';

export async function listFiles(pool: Pool, entity_type: string, entity_id: string) {
  const res = await pool.query(
    'SELECT * FROM files WHERE entity_type=$1 AND entity_id=$2 ORDER BY created_at DESC',
    [entity_type, entity_id]
  );
  return res.rows;
}

export async function getFileById(pool: Pool, id: string) {
  const res = await pool.query('SELECT * FROM files WHERE id=$1', [id]);
  return res.rows[0] || null;
}

export async function saveFile(pool: Pool, data: {
  entity_type: string; entity_id: string; original_name: string;
  stored_path: string; mime_type: string; size_bytes: number;
}) {
  const res = await pool.query(
    `INSERT INTO files (entity_type, entity_id, original_name, stored_path, mime_type, size_bytes)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [data.entity_type, data.entity_id, data.original_name, data.stored_path, data.mime_type, data.size_bytes]
  );
  return res.rows[0];
}

export async function deleteFile(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM files WHERE id=$1 RETURNING *', [id]);
  return res.rows[0] || null;
}
