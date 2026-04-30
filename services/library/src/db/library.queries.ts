import { Pool } from 'pg';

/**
 * Возвращает компоненты из библиотеки с опциональной фильтрацией.
 * @param filters.type - тип компонента (BJT, MOSFET, ZENER и т.д.)
 * @param filters.project_id - UUID проекта для фильтрации по проекту
 */
export async function getComponents(pool: Pool, filters: { type?: string; project_id?: string }) {
  let query = 'SELECT * FROM components WHERE 1=1';
  const params: any[] = [];
  if (filters.type) {
    params.push(filters.type);
    query += ` AND type = $${params.length}`;
  }
  if (filters.project_id) {
    params.push(filters.project_id);
    query += ` AND project_id = $${params.length}`;
  }
  query += ' ORDER BY created_at DESC';
  const res = await pool.query(query, params);
  return res.rows;
}

/**
 * Возвращает компонент по UUID вместе с его спецификациями (component_specs).
 * Если не найден — null.
 */
export async function getComponentById(pool: Pool, id: string) {
  const comp = await pool.query('SELECT * FROM components WHERE id = $1', [id]);
  if (!comp.rows[0]) return null;
  const specs = await pool.query('SELECT * FROM component_specs WHERE component_id = $1', [id]);
  return { ...comp.rows[0], specs: specs.rows };
}

/** Создаёт новый компонент в библиотеке. project_id опционален — компонент может быть глобальным. */
export async function createComponent(pool: Pool, data: {
  type: string; subtype?: string; name: string;
  manufacturer?: string; datasheet_url?: string; project_id?: string;
}) {
  const res = await pool.query(
    `INSERT INTO components (type, subtype, name, manufacturer, datasheet_url, project_id)
     VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
    [data.type, data.subtype || null, data.name, data.manufacturer || null,
     data.datasheet_url || null, data.project_id || null]
  );
  return res.rows[0];
}

/** Обновляет поля компонента. Возвращает null, если id не найден. */
export async function updateComponent(pool: Pool, id: string, data: {
  type: string; subtype?: string; name: string;
  manufacturer?: string; datasheet_url?: string; project_id?: string;
}) {
  const res = await pool.query(
    `UPDATE components SET type=$1, subtype=$2, name=$3, manufacturer=$4,
     datasheet_url=$5, project_id=$6, updated_at=NOW() WHERE id=$7 RETURNING *`,
    [data.type, data.subtype || null, data.name, data.manufacturer || null,
     data.datasheet_url || null, data.project_id || null, id]
  );
  return res.rows[0] || null;
}

/** Удаляет компонент и каскадно его спецификации (ON DELETE CASCADE в БД). */
export async function deleteComponent(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM components WHERE id=$1 RETURNING id', [id]);
  return res.rows[0] || null;
}

/** Возвращает все спецификации (параметры) компонента в виде пар ключ-значение с единицей. */
export async function getSpecs(pool: Pool, component_id: string) {
  const res = await pool.query('SELECT * FROM component_specs WHERE component_id=$1', [component_id]);
  return res.rows;
}

/**
 * Добавляет спецификацию к компоненту.
 * @param key - имя параметра (например, "Vce_max")
 * @param value - значение (строка, чтобы хранить "100" или "see datasheet")
 * @param unit - единица измерения (В, А, Ом и т.д.)
 */
export async function addSpec(pool: Pool, component_id: string, key: string, value: string, unit?: string) {
  const res = await pool.query(
    'INSERT INTO component_specs (component_id, key, value, unit) VALUES ($1,$2,$3,$4) RETURNING *',
    [component_id, key, value, unit || null]
  );
  return res.rows[0];
}

/** Обновляет существующую спецификацию по её UUID. */
export async function updateSpec(pool: Pool, id: string, key: string, value: string, unit?: string) {
  const res = await pool.query(
    'UPDATE component_specs SET key=$1, value=$2, unit=$3 WHERE id=$4 RETURNING *',
    [key, value, unit || null, id]
  );
  return res.rows[0] || null;
}

/** Удаляет спецификацию по её UUID. */
export async function deleteSpec(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM component_specs WHERE id=$1 RETURNING id', [id]);
  return res.rows[0] || null;
}
