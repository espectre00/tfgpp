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

  if (filters.assignedTo) {
    if (filters.assignedTo === '__unassigned__') {
      clauses.push('incidents.assigned_to IS NULL');
    } else {
      clauses.push('incidents.assigned_to = ?');
      params.push(filters.assignedTo);
    }
  }

  if (filters.search) {
    const searchTerm = `%${filters.search}%`;
    clauses.push(`
      (
        LOWER(incidents.title) LIKE LOWER(?) OR
        LOWER(incidents.description) LIKE LOWER(?) OR
        LOWER(incidents.location) LIKE LOWER(?) OR
        LOWER(created_by_user.full_name) LIKE LOWER(?) OR
        LOWER(COALESCE(assigned_to_user.full_name, '')) LIKE LOWER(?)
      )
    `);
    params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
  }

  return {
    whereClause: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

function getIncidentSelectSql() {
  return `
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
      incidents.assigned_to,
      incidents.assigned_at,
      created_by_user.full_name AS created_by_name,
      created_by_user.username AS created_by_username,
      assigned_to_user.full_name AS assigned_to_name,
      assigned_to_user.username AS assigned_to_username
    FROM incidents
    INNER JOIN users AS created_by_user ON created_by_user.id = incidents.created_by
    LEFT JOIN users AS assigned_to_user ON assigned_to_user.id = incidents.assigned_to
  `;
}

function serializePayload(payloadJson) {
  if (!payloadJson) {
    return null;
  }

  return typeof payloadJson === 'string' ? payloadJson : JSON.stringify(payloadJson);
}

async function findIncidentByIdWithDb(db, id) {
  return db.get(
    `
    ${getIncidentSelectSql()}
    WHERE incidents.id = ?
    LIMIT 1
  `,
    [id]
  );
}

async function createIncidentHistoryEntryWithDb(db, data) {
  const result = await db.run(
    `
    INSERT INTO incident_history (
      incident_id,
      action_key,
      actor_user_id,
      from_status,
      to_status,
      from_assigned_to,
      to_assigned_to,
      payload_json
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [
      data.incidentId,
      data.actionKey,
      data.actorUserId || null,
      data.fromStatus || null,
      data.toStatus || null,
      data.fromAssignedTo || null,
      data.toAssignedTo || null,
      serializePayload(data.payloadJson),
    ]
  );

  return db.get(
    `
    SELECT id, incident_id, action_key, actor_user_id, from_status, to_status, from_assigned_to, to_assigned_to, payload_json, created_at
    FROM incident_history
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function getIncidentStats() {
  const db = await getDb();

  return db.get(`
    SELECT
      COUNT(*) AS "total",
      SUM(CASE WHEN status = 'abierta' THEN 1 ELSE 0 END) AS "openCount",
      SUM(CASE WHEN status = 'en_proceso' THEN 1 ELSE 0 END) AS "inProgressCount",
      SUM(CASE WHEN status = 'resuelta' THEN 1 ELSE 0 END) AS "resolvedCount"
    FROM incidents
  `);
}

async function listIncidents(filters) {
  const db = await getDb();
  const { whereClause, params } = buildListQuery(filters);

  return db.all(
    `
    ${getIncidentSelectSql()}
    ${whereClause}
    ORDER BY
      CASE incidents.status
        WHEN 'abierta' THEN 0
        WHEN 'en_proceso' THEN 1
        ELSE 2
      END,
      CASE incidents.priority
        WHEN 'urgente' THEN 0
        WHEN 'alta' THEN 1
        WHEN 'media' THEN 2
        ELSE 3
      END,
      incidents.created_at DESC,
      incidents.id DESC
  `,
    params
  );
}

async function findIncidentById(id) {
  const db = await getDb();
  return findIncidentByIdWithDb(db, id);
}

async function createIncident(data) {
  const db = await getDb();

  return db.transaction(async (transactionDb) => {
    const result = await transactionDb.run(
      `
      INSERT INTO incidents (title, description, location, priority, status, created_by, assigned_to, assigned_at)
      VALUES (?, ?, ?, ?, 'abierta', ?, ?, ?)${transactionDb.dialect === 'postgres' ? ' RETURNING id' : ''}
    `,
      [
        data.title,
        data.description,
        data.location,
        data.priority,
        data.createdBy,
        data.assignedTo || null,
        data.assignedTo ? new Date().toISOString() : null,
      ]
    );

    if (data.historyEntry) {
      await createIncidentHistoryEntryWithDb(transactionDb, {
        incidentId: result.lastID,
        ...data.historyEntry,
      });
    }

    return findIncidentByIdWithDb(transactionDb, result.lastID);
  });
}

async function updateIncident(id, data, historyEntry = null) {
  const db = await getDb();

  return db.transaction(async (transactionDb) => {
    await transactionDb.run(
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

    if (historyEntry) {
      await createIncidentHistoryEntryWithDb(transactionDb, {
        incidentId: id,
        ...historyEntry,
      });
    }

    return findIncidentByIdWithDb(transactionDb, id);
  });
}

async function updateIncidentStatus(id, status, historyEntry = null) {
  const db = await getDb();

  return db.transaction(async (transactionDb) => {
    await transactionDb.run(
      `
      UPDATE incidents
      SET
        status = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
      [status, id]
    );

    if (historyEntry) {
      await createIncidentHistoryEntryWithDb(transactionDb, {
        incidentId: id,
        ...historyEntry,
      });
    }

    return findIncidentByIdWithDb(transactionDb, id);
  });
}

async function updateIncidentAssignment(id, assignedTo, historyEntry = null) {
  const db = await getDb();

  return db.transaction(async (transactionDb) => {
    await transactionDb.run(
      `
      UPDATE incidents
      SET
        assigned_to = ?,
        assigned_at = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
      [assignedTo || null, assignedTo ? new Date().toISOString() : null, id]
    );

    if (historyEntry) {
      await createIncidentHistoryEntryWithDb(transactionDb, {
        incidentId: id,
        ...historyEntry,
      });
    }

    return findIncidentByIdWithDb(transactionDb, id);
  });
}

async function listIncidentHistory(incidentId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      incident_history.id,
      incident_history.incident_id,
      incident_history.action_key,
      incident_history.actor_user_id,
      incident_history.from_status,
      incident_history.to_status,
      incident_history.from_assigned_to,
      incident_history.to_assigned_to,
      incident_history.payload_json,
      incident_history.created_at,
      actor_user.full_name AS actor_name,
      actor_user.username AS actor_username,
      from_assignee.full_name AS from_assigned_to_name,
      from_assignee.username AS from_assigned_to_username,
      to_assignee.full_name AS to_assigned_to_name,
      to_assignee.username AS to_assigned_to_username
    FROM incident_history
    LEFT JOIN users AS actor_user ON actor_user.id = incident_history.actor_user_id
    LEFT JOIN users AS from_assignee ON from_assignee.id = incident_history.from_assigned_to
    LEFT JOIN users AS to_assignee ON to_assignee.id = incident_history.to_assigned_to
    WHERE incident_history.incident_id = ?
    ORDER BY incident_history.created_at DESC, incident_history.id DESC
  `,
    [incidentId]
  );
}

module.exports = {
  getIncidentStats,
  listIncidents,
  findIncidentById,
  listIncidentHistory,
  createIncidentHistoryEntryWithDb,
  createIncident,
  updateIncident,
  updateIncidentStatus,
  updateIncidentAssignment,
};
