const { getDb } = require('../database/connection');

function buildListQuery(filters) {
  const clauses = [];
  const params = [];

  if (filters.status) {
    clauses.push('incidents.status = ?');
    params.push(filters.status);
  }

  if (filters.priority) {
    clauses.push('incidents.priority = ?');
    params.push(filters.priority);
  }

  if (filters.search) {
    const searchTerm = `%${filters.search}%`;
    clauses.push(`
      (
        LOWER(incidents.title) LIKE LOWER(?) OR
        LOWER(incidents.description) LIKE LOWER(?) OR
        LOWER(incidents.location) LIKE LOWER(?) OR
        LOWER(users.full_name) LIKE LOWER(?)
      )
    `);
    params.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  return {
    whereClause: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

async function getIncidentStats() {
  const db = await getDb();

  return db.get(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'abierta' THEN 1 ELSE 0 END) AS openCount,
      SUM(CASE WHEN status = 'en_proceso' THEN 1 ELSE 0 END) AS inProgressCount,
      SUM(CASE WHEN status = 'resuelta' THEN 1 ELSE 0 END) AS resolvedCount
    FROM incidents
  `);
}

async function listIncidents(filters) {
  const db = await getDb();
  const { whereClause, params } = buildListQuery(filters);

  return db.all(
    `
    SELECT
      incidents.id,
      incidents.title,
      incidents.description,
      incidents.location,
      incidents.priority,
      incidents.status,
      incidents.created_at,
      incidents.updated_at,
      incidents.created_by,
      users.full_name AS created_by_name
    FROM incidents
    INNER JOIN users ON users.id = incidents.created_by
    ${whereClause}
    ORDER BY
      CASE incidents.status
        WHEN 'abierta' THEN 0
        WHEN 'en_proceso' THEN 1
        ELSE 2
      END,
      CASE incidents.priority
        WHEN 'alta' THEN 0
        WHEN 'media' THEN 1
        ELSE 2
      END,
      incidents.created_at DESC,
      incidents.id DESC
  `,
    params
  );
}

async function findIncidentById(id) {
  const db = await getDb();

  return db.get(
    `
    SELECT
      incidents.id,
      incidents.title,
      incidents.description,
      incidents.location,
      incidents.priority,
      incidents.status,
      incidents.created_at,
      incidents.updated_at,
      incidents.created_by,
      users.full_name AS created_by_name,
      users.username AS created_by_username
    FROM incidents
    INNER JOIN users ON users.id = incidents.created_by
    WHERE incidents.id = ?
    LIMIT 1
  `,
    [id]
  );
}

async function createIncident(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO incidents (title, description, location, priority, status, created_by)
    VALUES (?, ?, ?, ?, 'abierta', ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.title, data.description, data.location, data.priority, data.createdBy]
  );

  return findIncidentById(result.lastID);
}

async function updateIncident(id, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE incidents
    SET
      title = ?,
      description = ?,
      location = ?,
      priority = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [data.title, data.description, data.location, data.priority, id]
  );

  return findIncidentById(id);
}

async function updateIncidentStatus(id, status) {
  const db = await getDb();

  await db.run(
    `
    UPDATE incidents
    SET
      status = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [status, id]
  );

  return findIncidentById(id);
}

module.exports = {
  getIncidentStats,
  listIncidents,
  findIncidentById,
  createIncident,
  updateIncident,
  updateIncidentStatus,
};
