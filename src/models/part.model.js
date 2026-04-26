const { getDb } = require('../database/connection');

function buildPartVisibility(filters, currentUser) {
  const clauses = [];
  const params = [];

  if (filters.status) {
    clauses.push('parts.status = ?');
    params.push(filters.status);
  }

  if (filters.partType) {
    clauses.push('parts.part_type = ?');
    params.push(filters.partType);
  }

  if (filters.search) {
    const searchTerm = `%${filters.search}%`;
    clauses.push(`
      (
        LOWER(parts.title) LIKE LOWER(?) OR
        LOWER(parts.description) LIKE LOWER(?) OR
        LOWER(parts.measures_taken) LIKE LOWER(?) OR
        LOWER(students.first_name) LIKE LOWER(?) OR
        LOWER(students.last_name) LIKE LOWER(?) OR
        LOWER(created_by_user.full_name) LIKE LOWER(?) OR
        LOWER(COALESCE(academic_groups.level_name, '')) LIKE LOWER(?) OR
        LOWER(COALESCE(academic_groups.section_name, '')) LIKE LOWER(?) OR
        LOWER(COALESCE(academic_subjects.name, '')) LIKE LOWER(?)
      )
    `);
    params.push(
      searchTerm,
      searchTerm,
      searchTerm,
      searchTerm,
      searchTerm,
      searchTerm,
      searchTerm,
      searchTerm,
      searchTerm
    );
  }

  if (currentUser && currentUser.role === 'profesor') {
    clauses.push('parts.created_by = ?');
    params.push(currentUser.id);
  }

  return {
    whereClause: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

function getPartSelectSql() {
  return `
    SELECT
      parts.id,
      parts.student_id,
      parts.assignment_id,
      parts.created_by,
      parts.incident_date,
      parts.part_type,
      parts.title,
      parts.description,
      parts.measures_taken,
      parts.status,
      parts.status_changed_at,
      parts.status_changed_by,
      parts.created_at,
      parts.updated_at,
      students.first_name AS student_first_name,
      students.last_name AS student_last_name,
      created_by_user.full_name AS created_by_name,
      created_by_user.username AS created_by_username,
      status_changed_by_user.full_name AS status_changed_by_name,
      status_changed_by_user.username AS status_changed_by_username,
      teaching_assignments.teacher_id AS assignment_teacher_id,
      assignment_teacher.full_name AS assignment_teacher_name,
      assignment_teacher.username AS assignment_teacher_username,
      academic_groups.id AS assignment_group_id,
      academic_groups.level_name AS assignment_group_level_name,
      academic_groups.section_name AS assignment_group_section_name,
      academic_subjects.id AS assignment_subject_id,
      academic_subjects.name AS assignment_subject_name
    FROM parts
    INNER JOIN students ON students.id = parts.student_id
    INNER JOIN users AS created_by_user ON created_by_user.id = parts.created_by
    LEFT JOIN users AS status_changed_by_user ON status_changed_by_user.id = parts.status_changed_by
    LEFT JOIN teaching_assignments ON teaching_assignments.id = parts.assignment_id
    LEFT JOIN users AS assignment_teacher ON assignment_teacher.id = teaching_assignments.teacher_id
    LEFT JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    LEFT JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
  `;
}

function serializePayload(payloadJson) {
  if (!payloadJson) {
    return null;
  }

  return typeof payloadJson === 'string' ? payloadJson : JSON.stringify(payloadJson);
}

async function findPartByIdWithDb(db, partId) {
  return db.get(
    `
    ${getPartSelectSql()}
    WHERE parts.id = ?
    LIMIT 1
  `,
    [partId]
  );
}

async function createPartHistoryEntryWithDb(db, data) {
  const result = await db.run(
    `
    INSERT INTO part_history (
      part_id,
      action_key,
      actor_user_id,
      from_status,
      to_status,
      payload_json
    )
    VALUES (?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [
      data.partId,
      data.actionKey,
      data.actorUserId || null,
      data.fromStatus || null,
      data.toStatus || null,
      serializePayload(data.payloadJson),
    ]
  );

  return db.get(
    `
    SELECT id, part_id, action_key, actor_user_id, from_status, to_status, payload_json, created_at
    FROM part_history
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function listParts(filters, currentUser) {
  const db = await getDb();
  const { whereClause, params } = buildPartVisibility(filters, currentUser);

  return db.all(
    `
    ${getPartSelectSql()}
    ${whereClause}
    ORDER BY
      CASE parts.status
        WHEN 'pendiente' THEN 0
        WHEN 'revisado' THEN 1
        ELSE 2
      END,
      parts.incident_date DESC,
      parts.created_at DESC,
      parts.id DESC
  `,
    params
  );
}

async function getPartStats(filters, currentUser) {
  const db = await getDb();
  const { whereClause, params } = buildPartVisibility(filters, currentUser);

  return db.get(
    `
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN parts.status = 'pendiente' THEN 1 ELSE 0 END) AS pending_count,
      SUM(CASE WHEN parts.status = 'revisado' THEN 1 ELSE 0 END) AS reviewed_count,
      SUM(CASE WHEN parts.status = 'cerrado' THEN 1 ELSE 0 END) AS closed_count
    FROM parts
    INNER JOIN students ON students.id = parts.student_id
    INNER JOIN users AS created_by_user ON created_by_user.id = parts.created_by
    LEFT JOIN teaching_assignments ON teaching_assignments.id = parts.assignment_id
    LEFT JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    LEFT JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    ${whereClause}
  `,
    params
  );
}

async function findPartById(partId) {
  const db = await getDb();
  return findPartByIdWithDb(db, partId);
}

async function createPart(data) {
  const db = await getDb();

  return db.transaction(async (transactionDb) => {
    const result = await transactionDb.run(
      `
      INSERT INTO parts (
        student_id,
        assignment_id,
        created_by,
        incident_date,
        part_type,
        title,
        description,
        measures_taken,
        status,
        status_changed_at,
        status_changed_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', ?, ?)${transactionDb.dialect === 'postgres' ? ' RETURNING id' : ''}
    `,
      [
        data.studentId,
        data.assignmentId || null,
        data.createdBy,
        data.incidentDate,
        data.partType,
        data.title,
        data.description,
        data.measuresTaken,
        data.createdAtStatus || null,
        data.createdBy,
      ]
    );

    if (data.historyEntry) {
      await createPartHistoryEntryWithDb(transactionDb, {
        partId: result.lastID,
        ...data.historyEntry,
      });
    }

    return findPartByIdWithDb(transactionDb, result.lastID);
  });
}

async function updatePart(partId, data, historyEntry = null) {
  const db = await getDb();

  return db.transaction(async (transactionDb) => {
    await transactionDb.run(
      `
      UPDATE parts
      SET
        student_id = ?,
        assignment_id = ?,
        incident_date = ?,
        part_type = ?,
        title = ?,
        description = ?,
        measures_taken = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
      [
        data.studentId,
        data.assignmentId || null,
        data.incidentDate,
        data.partType,
        data.title,
        data.description,
        data.measuresTaken,
        partId,
      ]
    );

    if (historyEntry) {
      await createPartHistoryEntryWithDb(transactionDb, {
        partId,
        ...historyEntry,
      });
    }

    return findPartByIdWithDb(transactionDb, partId);
  });
}

async function updatePartStatus(partId, status, actorUserId, currentPart, historyEntry = null) {
  const db = await getDb();

  return db.transaction(async (transactionDb) => {
    await transactionDb.run(
      `
      UPDATE parts
      SET
        status = ?,
        status_changed_at = CURRENT_TIMESTAMP,
        status_changed_by = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
      [status, actorUserId, partId]
    );

    if (historyEntry) {
      await createPartHistoryEntryWithDb(transactionDb, {
        partId,
        ...historyEntry,
      });
    }

    return findPartByIdWithDb(transactionDb, partId);
  });
}

async function listPartHistory(partId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      part_history.id,
      part_history.part_id,
      part_history.action_key,
      part_history.actor_user_id,
      part_history.from_status,
      part_history.to_status,
      part_history.payload_json,
      part_history.created_at,
      actor_user.full_name AS actor_name,
      actor_user.username AS actor_username
    FROM part_history
    LEFT JOIN users AS actor_user ON actor_user.id = part_history.actor_user_id
    WHERE part_history.part_id = ?
    ORDER BY part_history.created_at DESC, part_history.id DESC
  `,
    [partId]
  );
}

async function listAssignmentOptions(currentUser) {
  const db = await getDb();
  const params = [];
  const roleClause =
    currentUser && currentUser.role === 'profesor'
      ? 'AND teaching_assignments.teacher_id = ?'
      : '';

  if (currentUser && currentUser.role === 'profesor') {
    params.push(currentUser.id);
  }

  return db.all(
    `
    SELECT
      teaching_assignments.id,
      teaching_assignments.teacher_id,
      teaching_assignments.group_id,
      teaching_assignments.subject_id,
      academic_groups.level_name,
      academic_groups.section_name,
      academic_subjects.name AS subject_name,
      users.full_name AS teacher_name,
      users.username AS teacher_username
    FROM teaching_assignments
    LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
      ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    INNER JOIN users ON users.id = teaching_assignments.teacher_id
    WHERE
      (
        teaching_assignments.source_config_assignment_id IS NULL
        OR source_academic_teacher_assignments.id IS NOT NULL
      )
      ${roleClause}
    ORDER BY users.full_name ASC, academic_groups.level_name ASC, academic_groups.section_name ASC, academic_subjects.name ASC
  `,
    params
  );
}

async function findAssignmentOptionById(assignmentId) {
  const db = await getDb();

  return db.get(
    `
    SELECT
      teaching_assignments.id,
      teaching_assignments.teacher_id,
      teaching_assignments.group_id,
      teaching_assignments.subject_id,
      academic_groups.level_name,
      academic_groups.section_name,
      academic_subjects.name AS subject_name,
      users.full_name AS teacher_name,
      users.username AS teacher_username
    FROM teaching_assignments
    LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
      ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    INNER JOIN users ON users.id = teaching_assignments.teacher_id
    WHERE teaching_assignments.id = ?
      AND (
        teaching_assignments.source_config_assignment_id IS NULL
        OR source_academic_teacher_assignments.id IS NOT NULL
      )
    LIMIT 1
  `,
    [assignmentId]
  );
}

async function studentBelongsToAssignment(assignmentId, studentId) {
  const db = await getDb();

  const row = await db.get(
    `
    SELECT group_students.student_id
    FROM teaching_assignments
    INNER JOIN group_students ON group_students.group_id = teaching_assignments.group_id
    WHERE teaching_assignments.id = ?
      AND group_students.student_id = ?
    LIMIT 1
  `,
    [assignmentId, studentId]
  );

  return Boolean(row);
}

async function countPendingPartsForAttentionRoles() {
  const db = await getDb();
  const row = await db.get(
    `
    SELECT COUNT(*) AS total
    FROM parts
    WHERE status = 'pendiente'
  `
  );

  return Number(row && row.total) || 0;
}

async function listPendingParts(limit = 3) {
  const db = await getDb();

  return db.all(
    `
    ${getPartSelectSql()}
    WHERE parts.status = 'pendiente'
    ORDER BY parts.created_at DESC, parts.id DESC
    LIMIT ?
  `,
    [limit]
  );
}

module.exports = {
  listParts,
  getPartStats,
  findPartById,
  createPart,
  updatePart,
  updatePartStatus,
  listPartHistory,
  listAssignmentOptions,
  findAssignmentOptionById,
  studentBelongsToAssignment,
  countPendingPartsForAttentionRoles,
  listPendingParts,
};
