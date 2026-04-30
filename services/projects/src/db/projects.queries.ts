import { Pool } from 'pg';

/** Возвращает все проекты, отсортированные по дате создания (новые первые). */
export async function getAllProjects(pool: Pool) {
  const res = await pool.query('SELECT * FROM projects ORDER BY created_at DESC');
  return res.rows;
}

/**
 * Возвращает проект по UUID. Если не найден — null.
 * @param id - UUID проекта
 */
export async function getProjectById(pool: Pool, id: string) {
  const res = await pool.query('SELECT * FROM projects WHERE id = $1', [id]);
  return res.rows[0] || null;
}

/**
 * Создаёт новый проект. decimal_number — уникальный децимальный номер изделия (ГОСТ).
 * При дублировании decimal_number pg выбросит ошибку 23505 (unique_violation).
 * @param name - наименование проекта
 * @param decimal_number - децимальный номер (уникальный)
 */
export async function createProject(pool: Pool, name: string, decimal_number: string) {
  const res = await pool.query(
    'INSERT INTO projects (name, decimal_number) VALUES ($1, $2) RETURNING *',
    [name, decimal_number]
  );
  return res.rows[0];
}

/**
 * Обновляет имя и децимальный номер проекта. Возвращает null, если id не найден.
 * @param id - UUID проекта
 */
export async function updateProject(pool: Pool, id: string, name: string, decimal_number: string) {
  const res = await pool.query(
    'UPDATE projects SET name=$1, decimal_number=$2, updated_at=NOW() WHERE id=$3 RETURNING *',
    [name, decimal_number, id]
  );
  return res.rows[0] || null;
}

/**
 * Удаляет проект по UUID. Возвращает { id } удалённой записи или null.
 * @param id - UUID проекта
 */
export async function deleteProject(pool: Pool, id: string) {
  const res = await pool.query('DELETE FROM projects WHERE id=$1 RETURNING id', [id]);
  return res.rows[0] || null;
}
