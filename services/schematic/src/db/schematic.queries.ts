import { Pool } from 'pg';

export async function getSchematics(pool: Pool, project_id?: string) {
  if (project_id) {
    const res = await pool.query('SELECT * FROM schematics WHERE project_id=$1 ORDER BY created_at DESC', [project_id]);
    return res.rows;
  }
  const res = await pool.query('SELECT * FROM schematics ORDER BY created_at DESC');
  return res.rows;
}

export async function getSchematicById(pool: Pool, id: string) {
  const s = await pool.query('SELECT * FROM schematics WHERE id=$1', [id]);
  if (!s.rows[0]) return null;
  const nodes = await pool.query('SELECT * FROM schematic_nodes WHERE schematic_id=$1', [id]);
  const conns = await pool.query('SELECT * FROM schematic_connections WHERE schematic_id=$1', [id]);
  return { ...s.rows[0], nodes: nodes.rows, connections: conns.rows };
}

export async function createSchematic(pool: Pool, project_id: string, name: string) {
  const res = await pool.query(
    'INSERT INTO schematics (project_id, name) VALUES ($1,$2) RETURNING *',
    [project_id, name || 'Untitled']
  );
  return res.rows[0];
}

export async function updateSchematicMeta(pool: Pool, id: string, name: string) {
  const res = await pool.query(
    'UPDATE schematics SET name=$1, updated_at=NOW() WHERE id=$2 RETURNING *',
    [name, id]
  );
  return res.rows[0] || null;
}

export async function deleteSchematic(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM schematics WHERE id=$1 RETURNING id', [id]);
  return res.rows[0] || null;
}

export async function bulkReplaceNodes(pool: Pool, schematic_id: string, nodes: any[]) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM schematic_nodes WHERE schematic_id=$1', [schematic_id]);
    const inserted: any[] = [];
    for (const n of nodes) {
      const res = await client.query(
        'INSERT INTO schematic_nodes (schematic_id, component_id, x, y, label, node_type) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
        [schematic_id, n.component_id || null, n.x || 0, n.y || 0, n.label || null, n.node_type || 'component']
      );
      inserted.push(res.rows[0]);
    }
    await client.query('COMMIT');
    return inserted;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function bulkReplaceConnections(pool: Pool, schematic_id: string, connections: any[]) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM schematic_connections WHERE schematic_id=$1', [schematic_id]);
    const inserted: any[] = [];
    for (const c of connections) {
      const res = await client.query(
        'INSERT INTO schematic_connections (schematic_id, from_node, to_node, label) VALUES ($1,$2,$3,$4) RETURNING *',
        [schematic_id, c.from_node, c.to_node, c.label || null]
      );
      inserted.push(res.rows[0]);
    }
    await client.query('COMMIT');
    return inserted;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

export async function addNode(pool: Pool, schematic_id: string, node: any) {
  const res = await pool.query(
    'INSERT INTO schematic_nodes (schematic_id, component_id, x, y, label, node_type) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
    [schematic_id, node.component_id || null, node.x || 0, node.y || 0, node.label || null, node.node_type || 'component']
  );
  return res.rows[0];
}

export async function deleteNode(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM schematic_nodes WHERE id=$1 RETURNING id', [id]);
  return res.rows[0] || null;
}

export async function addConnection(pool: Pool, schematic_id: string, from_node: string, to_node: string, label?: string) {
  const res = await pool.query(
    'INSERT INTO schematic_connections (schematic_id, from_node, to_node, label) VALUES ($1,$2,$3,$4) RETURNING *',
    [schematic_id, from_node, to_node, label || null]
  );
  return res.rows[0];
}

export async function deleteConnection(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM schematic_connections WHERE id=$1 RETURNING id', [id]);
  return res.rows[0] || null;
}
