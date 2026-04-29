const { getDb } = require('../database/connection');

let studentColumnsPromise;

async function getStudentColumnSet() {
  if (!studentColumnsPromise) {
    studentColumnsPromise = (async () => {
      const db = await getDb();
      const rows = await db.all(
        `
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'students'
      `
      );

      return new Set(rows.map((row) => String(row.column_name)));
    })();
  }

  return studentColumnsPromise;
}

function buildStudentSelectList(studentColumns) {
  const optionalColumns = [
    'birth_date',
    'document_id',
    'contact_phone',
    'contact_email',
    'notes',
    'is_archived',
    'archived_at',
    'archived_by',
  ];

  return [
    'id',
    'first_name',
    'last_name',
    ...optionalColumns.map((columnName) =>
      studentColumns.has(columnName) ? columnName : `NULL AS ${columnName}`
    ),
    'created_at',
    'updated_at',
  ].join(', ');
}

async function buildStudentInsertDefinition(data) {
  const studentColumns = await getStudentColumnSet();
  const columns = ['first_name', 'last_name'];
  const params = [data.firstName, data.lastName];

  if (studentColumns.has('birth_date')) {
    columns.push('birth_date');
    params.push(data.birthDate || null);
  }

  if (studentColumns.has('document_id')) {
    columns.push('document_id');
    params.push(data.documentId || null);
  }

  if (studentColumns.has('contact_phone')) {
    columns.push('contact_phone');
    params.push(data.contactPhone || null);
  }

  if (studentColumns.has('contact_email')) {
    columns.push('contact_email');
    params.push(data.contactEmail || null);
  }

  if (studentColumns.has('notes')) {
    columns.push('notes');
    params.push(data.notes || null);
  }

  return {
    columns,
    params,
  };
}

async function buildStudentUpdateDefinition(data) {
  const studentColumns = await getStudentColumnSet();
  const clauses = ['first_name = ?', 'last_name = ?'];
  const params = [data.firstName, data.lastName];

  if (studentColumns.has('birth_date')) {
    clauses.push('birth_date = ?');
    params.push(data.birthDate || null);
  }

  if (studentColumns.has('document_id')) {
    clauses.push('document_id = ?');
    params.push(data.documentId || null);
  }

  if (studentColumns.has('contact_phone')) {
    clauses.push('contact_phone = ?');
    params.push(data.contactPhone || null);
  }

  if (studentColumns.has('contact_email')) {
    clauses.push('contact_email = ?');
    params.push(data.contactEmail || null);
  }

  if (studentColumns.has('notes')) {
    clauses.push('notes = ?');
    params.push(data.notes || null);
  }

  return {
    clauses,
    params,
  };
}

async function listAcademicYears(filters = {}) {
  const db = await getDb();
  const clauses = [];
  const params = [];

  if (filters.search) {
    clauses.push('LOWER(name) LIKE LOWER(?)');
    params.push(`%${filters.search}%`);
  }

  if (filters.status) {
    clauses.push('status = ?');
    params.push(filters.status);
  }

  const whereClause = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  return db.all(
    `
    SELECT
      academic_years.id,
      academic_years.name,
      academic_years.start_date,
      academic_years.end_date,
      academic_years.status,
      academic_years.based_on_year_id,
      academic_years.published_at,
      academic_years.created_by,
      academic_years.created_at,
      academic_years.updated_at,
      users.full_name AS created_by_name
    FROM academic_years
    LEFT JOIN users ON users.id = academic_years.created_by
    ${whereClause}
    ORDER BY academic_years.start_date DESC, academic_years.id DESC
  `,
    params
  );
}

async function getAcademicYearStats() {
  const db = await getDb();

  return db.get(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft_count,
      SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published_count,
      SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) AS closed_count
    FROM academic_years
  `);
}

async function findAcademicYearById(academicYearId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, name, start_date, end_date, status, based_on_year_id, published_at, created_by, created_at, updated_at
    FROM academic_years
    WHERE id = ?
    LIMIT 1
  `,
    [academicYearId]
  );
}

async function createAcademicYear(data, transactionDb = null) {
  const db = transactionDb || await getDb();

  const result = await db.run(
    `
    INSERT INTO academic_years (name, start_date, end_date, status, based_on_year_id, created_by)
    VALUES (?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.name, data.startDate, data.endDate, data.status, data.basedOnYearId, data.createdBy]
  );

  return db.get(
    `
    SELECT id, name, start_date, end_date, status, based_on_year_id, published_at, created_by, created_at, updated_at
    FROM academic_years
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function updateAcademicYear(academicYearId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_years
    SET name = ?,
        start_date = ?,
        end_date = ?,
        based_on_year_id = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.name, data.startDate, data.endDate, data.basedOnYearId, academicYearId]
  );

  return findAcademicYearById(academicYearId);
}

async function deleteAcademicYear(academicYearId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_years
    WHERE id = ?
  `,
    [academicYearId]
  );
}

async function listAcademicStagesByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT id, academic_year_id, code, name, stage_order, created_at, updated_at
    FROM academic_stages
    WHERE academic_year_id = ?
    ORDER BY stage_order ASC, name ASC, id ASC
  `,
    [academicYearId]
  );
}

async function findAcademicStageById(stageId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, code, name, stage_order, created_at, updated_at
    FROM academic_stages
    WHERE id = ?
    LIMIT 1
  `,
    [stageId]
  );
}

async function createAcademicStage(data, transactionDb = null) {
  const db = transactionDb || await getDb();

  const result = await db.run(
    `
    INSERT INTO academic_stages (academic_year_id, code, name, stage_order)
    VALUES (?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.academicYearId, data.code, data.name, data.stageOrder]
  );

  return db.get(
    `
    SELECT id, academic_year_id, code, name, stage_order, created_at, updated_at
    FROM academic_stages
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function updateAcademicStage(stageId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_stages
    SET code = ?,
        name = ?,
        stage_order = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.code, data.name, data.stageOrder, stageId]
  );

  return findAcademicStageById(stageId);
}

async function deleteAcademicStage(stageId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_stages
    WHERE id = ?
  `,
    [stageId]
  );
}

async function listAcademicLevelsByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_levels.id,
      academic_levels.academic_year_id,
      academic_levels.stage_id,
      academic_levels.code,
      academic_levels.name,
      academic_levels.level_order,
      academic_levels.created_at,
      academic_levels.updated_at,
      academic_stages.name AS stage_name,
      academic_stages.code AS stage_code
    FROM academic_levels
    INNER JOIN academic_stages ON academic_stages.id = academic_levels.stage_id
    WHERE academic_levels.academic_year_id = ?
    ORDER BY academic_stages.stage_order ASC, academic_levels.level_order ASC, academic_levels.name ASC, academic_levels.id ASC
  `,
    [academicYearId]
  );
}

async function findAcademicLevelById(levelId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, stage_id, code, name, level_order, created_at, updated_at
    FROM academic_levels
    WHERE id = ?
    LIMIT 1
  `,
    [levelId]
  );
}

async function createAcademicLevel(data, transactionDb = null) {
  const db = transactionDb || await getDb();

  const result = await db.run(
    `
    INSERT INTO academic_levels (academic_year_id, stage_id, code, name, level_order)
    VALUES (?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.academicYearId, data.stageId, data.code, data.name, data.levelOrder]
  );

  return db.get(
    `
    SELECT id, academic_year_id, stage_id, code, name, level_order, created_at, updated_at
    FROM academic_levels
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function updateAcademicLevel(levelId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_levels
    SET stage_id = ?,
        code = ?,
        name = ?,
        level_order = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.stageId, data.code, data.name, data.levelOrder, levelId]
  );

  return findAcademicLevelById(levelId);
}

async function deleteAcademicLevel(levelId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_levels
    WHERE id = ?
  `,
    [levelId]
  );
}

async function listAcademicConfigGroupsByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_config_groups.id,
      academic_config_groups.academic_year_id,
      academic_config_groups.level_id,
      academic_config_groups.name,
      academic_config_groups.capacity,
      academic_config_groups.shift,
      academic_config_groups.is_active,
      academic_config_groups.created_at,
      academic_config_groups.updated_at,
      academic_levels.name AS level_name,
      academic_levels.code AS level_code,
      academic_stages.name AS stage_name,
      academic_stages.code AS stage_code
    FROM academic_config_groups
    INNER JOIN academic_levels ON academic_levels.id = academic_config_groups.level_id
    INNER JOIN academic_stages ON academic_stages.id = academic_levels.stage_id
    WHERE academic_config_groups.academic_year_id = ?
    ORDER BY academic_stages.stage_order ASC, academic_levels.level_order ASC, academic_config_groups.name ASC, academic_config_groups.id ASC
  `,
    [academicYearId]
  );
}

async function createAcademicConfigGroup(data, transactionDb = null) {
  const db = transactionDb || await getDb();

  const result = await db.run(
    `
    INSERT INTO academic_config_groups (academic_year_id, level_id, name, capacity, shift, is_active)
    VALUES (?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.academicYearId, data.levelId, data.name, data.capacity, data.shift, data.isActive]
  );

  return db.get(
    `
    SELECT id, academic_year_id, level_id, name, capacity, shift, is_active, created_at, updated_at
    FROM academic_config_groups
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function updateAcademicConfigGroup(groupId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_config_groups
    SET level_id = ?,
        name = ?,
        capacity = ?,
        shift = ?,
        is_active = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.levelId, data.name, data.capacity, data.shift, data.isActive, groupId]
  );

  return findAcademicGroupById(groupId);
}

async function deleteAcademicConfigGroup(groupId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_config_groups
    WHERE id = ?
  `,
    [groupId]
  );
}

async function listAcademicCatalogSubjects(filters = {}) {
  const db = await getDb();
  const clauses = [];
  const params = [];

  if (filters.search) {
    clauses.push('(LOWER(code) LIKE LOWER(?) OR LOWER(name) LIKE LOWER(?))');
    params.push(`%${filters.search}%`, `%${filters.search}%`);
  }

  if (filters.active !== null && typeof filters.active !== 'undefined') {
    clauses.push('is_active = ?');
    params.push(Boolean(filters.active));
  }

  const whereClause = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  return db.all(
    `
    SELECT id, code, name, kind, weekly_hours_ref, is_active, created_at, updated_at
    FROM academic_catalog_subjects
    ${whereClause}
    ORDER BY is_active DESC, name ASC, id ASC
  `,
    params
  );
}

async function getAcademicCatalogSubjectStats() {
  const db = await getDb();

  return db.get(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN is_active THEN 1 ELSE 0 END) AS active_count,
      SUM(CASE WHEN kind = 'optativa' THEN 1 ELSE 0 END) AS optative_count
    FROM academic_catalog_subjects
  `);
}

async function findAcademicCatalogSubjectById(subjectId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, code, name, kind, weekly_hours_ref, is_active, created_at, updated_at
    FROM academic_catalog_subjects
    WHERE id = ?
    LIMIT 1
  `,
    [subjectId]
  );
}

async function createAcademicCatalogSubject(data, transactionDb = null) {
  const db = transactionDb || await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_catalog_subjects (code, name, kind, weekly_hours_ref, is_active)
    VALUES (?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.code, data.name, data.kind, data.weeklyHoursRef, data.isActive]
  );

  return db.get(
    `
    SELECT id, code, name, kind, weekly_hours_ref, is_active, created_at, updated_at
    FROM academic_catalog_subjects
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function updateAcademicCatalogSubject(subjectId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_catalog_subjects
    SET code = ?,
        name = ?,
        kind = ?,
        weekly_hours_ref = ?,
        is_active = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.code, data.name, data.kind, data.weeklyHoursRef, data.isActive, subjectId]
  );

  return findAcademicCatalogSubjectById(subjectId);
}

async function deleteAcademicCatalogSubject(subjectId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_catalog_subjects
    WHERE id = ?
  `,
    [subjectId]
  );
}

async function listAcademicSubjectOfferingsByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_subject_offerings.id,
      academic_subject_offerings.academic_year_id,
      academic_subject_offerings.level_id,
      academic_subject_offerings.subject_id,
      academic_subject_offerings.is_optative,
      academic_subject_offerings.weekly_hours_target,
      academic_subject_offerings.created_at,
      academic_subject_offerings.updated_at,
      academic_levels.name AS level_name,
      academic_stages.name AS stage_name,
      academic_catalog_subjects.code AS subject_code,
      academic_catalog_subjects.name AS subject_name,
      academic_catalog_subjects.kind AS subject_kind
    FROM academic_subject_offerings
    INNER JOIN academic_levels ON academic_levels.id = academic_subject_offerings.level_id
    INNER JOIN academic_stages ON academic_stages.id = academic_levels.stage_id
    INNER JOIN academic_catalog_subjects ON academic_catalog_subjects.id = academic_subject_offerings.subject_id
    WHERE academic_subject_offerings.academic_year_id = ?
    ORDER BY academic_stages.stage_order ASC, academic_levels.level_order ASC, academic_catalog_subjects.name ASC, academic_subject_offerings.id ASC
  `,
    [academicYearId]
  );
}

async function createAcademicSubjectOffering(data, transactionDb = null) {
  const db = transactionDb || await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_subject_offerings (academic_year_id, level_id, subject_id, is_optative, weekly_hours_target)
    VALUES (?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.academicYearId, data.levelId, data.subjectId, data.isOptative, data.weeklyHoursTarget]
  );

  return db.get(
    `
    SELECT id, academic_year_id, level_id, subject_id, is_optative, weekly_hours_target, created_at, updated_at
    FROM academic_subject_offerings
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function findAcademicSubjectOfferingById(offeringId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, level_id, subject_id, is_optative, weekly_hours_target, created_at, updated_at
    FROM academic_subject_offerings
    WHERE id = ?
    LIMIT 1
  `,
    [offeringId]
  );
}

async function updateAcademicSubjectOffering(offeringId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_subject_offerings
    SET level_id = ?,
        subject_id = ?,
        is_optative = ?,
        weekly_hours_target = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.levelId, data.subjectId, data.isOptative, data.weeklyHoursTarget, offeringId]
  );

  return findAcademicSubjectOfferingById(offeringId);
}

async function deleteAcademicSubjectOffering(offeringId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_subject_offerings
    WHERE id = ?
  `,
    [offeringId]
  );
}

async function findAcademicSubjectOfferingByYearLevelSubject(academicYearId, levelId, subjectId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, level_id, subject_id, is_optative, weekly_hours_target, created_at, updated_at
    FROM academic_subject_offerings
    WHERE academic_year_id = ?
      AND level_id = ?
      AND subject_id = ?
    LIMIT 1
  `,
    [academicYearId, levelId, subjectId]
  );
}

async function listTeachers() {
  const db = await getDb();

  return db.all(
    `
    SELECT id, full_name, username, role, is_active
    FROM users
    WHERE role IN ('admin', 'profesor')
    ORDER BY full_name ASC, username ASC, id ASC
  `
  );
}

async function findTeacherById(teacherId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, full_name, username, role, is_active
    FROM users
    WHERE id = ?
      AND role IN ('admin', 'profesor')
    LIMIT 1
  `,
    [teacherId]
  );
}

async function listStudents(filters = {}) {
  const db = await getDb();
  const studentColumns = await getStudentColumnSet();
  const clauses = [];
  const params = [];

  if (studentColumns.has('is_archived')) {
    if (filters.archiveVisibility === 'operativas') {
      clauses.push('COALESCE(is_archived, false) = false');
    } else if (filters.archiveVisibility === 'archivadas') {
      clauses.push('COALESCE(is_archived, false) = true');
    }
  }

  const whereClause = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  return db.all(
    `
    SELECT ${buildStudentSelectList(studentColumns)}
    FROM students
    ${whereClause}
    ORDER BY last_name ASC, first_name ASC, id ASC
  `,
    params
  );
}

async function findStudentById(studentId) {
  const db = await getDb();
  const studentColumns = await getStudentColumnSet();

  return db.get(
    `
    SELECT ${buildStudentSelectList(studentColumns)}
    FROM students
    WHERE id = ?
    LIMIT 1
  `,
    [studentId]
  );
}

async function findStudentByDocumentId(documentId) {
  const db = await getDb();
  const studentColumns = await getStudentColumnSet();

  if (!studentColumns.has('document_id')) {
    return null;
  }

  return db.get(
    `
    SELECT ${buildStudentSelectList(studentColumns)}
    FROM students
    WHERE document_id = ?
    LIMIT 1
  `,
    [documentId]
  );
}

async function createStudent(data) {
  const db = await getDb();
  const { columns, params } = await buildStudentInsertDefinition(data);
  const placeholders = columns.map(() => '?').join(', ');
  const result = await db.run(
    `
    INSERT INTO students (${columns.join(', ')})
    VALUES (${placeholders})${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    params
  );

  return findStudentById(result.lastID);
}

async function updateStudent(studentId, data) {
  const db = await getDb();
  const { clauses, params } = await buildStudentUpdateDefinition(data);

  await db.run(
    `
    UPDATE students
    SET ${clauses.join(', ')},
        updated_at = now()
    WHERE id = ?
  `,
    [...params, studentId]
  );

  return findStudentById(studentId);
}

async function archiveStudent(studentId, archivedByUserId = null) {
  const db = await getDb();

  await db.run(
    `
    UPDATE students
    SET is_archived = true,
        archived_at = now(),
        archived_by = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [archivedByUserId, studentId]
  );

  return findStudentById(studentId);
}

async function reactivateStudent(studentId) {
  const db = await getDb();

  await db.run(
    `
    UPDATE students
    SET is_archived = false,
        archived_at = null,
        archived_by = null,
        updated_at = now()
    WHERE id = ?
  `,
    [studentId]
  );

  return findStudentById(studentId);
}

async function listAcademicGroupSubjectsByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_group_subjects.id,
      academic_group_subjects.academic_year_id,
      academic_group_subjects.group_id,
      academic_group_subjects.subject_id,
      academic_group_subjects.weekly_hours_target,
      academic_group_subjects.is_optative,
      academic_group_subjects.created_at,
      academic_group_subjects.updated_at,
      academic_config_groups.name AS group_name,
      academic_levels.name AS level_name,
      academic_stages.name AS stage_name,
      academic_catalog_subjects.code AS subject_code,
      academic_catalog_subjects.name AS subject_name,
      academic_catalog_subjects.kind AS subject_kind
    FROM academic_group_subjects
    INNER JOIN academic_config_groups ON academic_config_groups.id = academic_group_subjects.group_id
    INNER JOIN academic_levels ON academic_levels.id = academic_config_groups.level_id
    INNER JOIN academic_stages ON academic_stages.id = academic_levels.stage_id
    INNER JOIN academic_catalog_subjects ON academic_catalog_subjects.id = academic_group_subjects.subject_id
    WHERE academic_group_subjects.academic_year_id = ?
    ORDER BY
      academic_stages.stage_order ASC,
      academic_levels.level_order ASC,
      academic_config_groups.name ASC,
      academic_catalog_subjects.name ASC,
      academic_group_subjects.id ASC
  `,
    [academicYearId]
  );
}

async function findAcademicGroupById(groupId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, level_id, name, capacity, shift, is_active, created_at, updated_at
    FROM academic_config_groups
    WHERE id = ?
    LIMIT 1
  `,
    [groupId]
  );
}

async function findAcademicGroupSubjectById(groupSubjectId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, group_id, subject_id, weekly_hours_target, is_optative, created_at, updated_at
    FROM academic_group_subjects
    WHERE id = ?
    LIMIT 1
  `,
    [groupSubjectId]
  );
}

async function findAcademicGroupSubjectByYearGroupSubject(academicYearId, groupId, subjectId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, group_id, subject_id, weekly_hours_target, is_optative, created_at, updated_at
    FROM academic_group_subjects
    WHERE academic_year_id = ?
      AND group_id = ?
      AND subject_id = ?
    LIMIT 1
  `,
    [academicYearId, groupId, subjectId]
  );
}

async function createAcademicGroupSubject(data, transactionDb = null) {
  const db = transactionDb || await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_group_subjects (academic_year_id, group_id, subject_id, weekly_hours_target, is_optative)
    VALUES (?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.academicYearId, data.groupId, data.subjectId, data.weeklyHoursTarget, data.isOptative]
  );

  return db.get(
    `
    SELECT id, academic_year_id, group_id, subject_id, weekly_hours_target, is_optative, created_at, updated_at
    FROM academic_group_subjects
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function updateAcademicGroupSubject(groupSubjectId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_group_subjects
    SET group_id = ?,
        subject_id = ?,
        weekly_hours_target = ?,
        is_optative = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.groupId, data.subjectId, data.weeklyHoursTarget, data.isOptative, groupSubjectId]
  );

  return findAcademicGroupSubjectById(groupSubjectId);
}

async function deleteAcademicGroupSubject(groupSubjectId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_group_subjects
    WHERE id = ?
  `,
    [groupSubjectId]
  );
}

async function listAcademicTeacherAssignmentsByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_teacher_assignments.id,
      academic_teacher_assignments.academic_year_id,
      academic_teacher_assignments.group_subject_id,
      academic_teacher_assignments.teacher_id,
      academic_teacher_assignments.assignment_role,
      academic_teacher_assignments.created_at,
      academic_teacher_assignments.updated_at,
      users.full_name AS teacher_name,
      users.username AS teacher_username,
      academic_config_groups.id AS group_id,
      academic_config_groups.name AS group_name,
      academic_levels.name AS level_name,
      academic_stages.name AS stage_name,
      academic_catalog_subjects.id AS subject_id,
      academic_catalog_subjects.name AS subject_name,
      academic_catalog_subjects.code AS subject_code
    FROM academic_teacher_assignments
    INNER JOIN users ON users.id = academic_teacher_assignments.teacher_id
    INNER JOIN academic_group_subjects ON academic_group_subjects.id = academic_teacher_assignments.group_subject_id
    INNER JOIN academic_config_groups ON academic_config_groups.id = academic_group_subjects.group_id
    INNER JOIN academic_levels ON academic_levels.id = academic_config_groups.level_id
    INNER JOIN academic_stages ON academic_stages.id = academic_levels.stage_id
    INNER JOIN academic_catalog_subjects ON academic_catalog_subjects.id = academic_group_subjects.subject_id
    WHERE academic_teacher_assignments.academic_year_id = ?
    ORDER BY
      academic_stages.stage_order ASC,
      academic_levels.level_order ASC,
      academic_config_groups.name ASC,
      academic_catalog_subjects.name ASC,
      CASE WHEN academic_teacher_assignments.assignment_role = 'main' THEN 0 ELSE 1 END ASC,
      users.full_name ASC,
      academic_teacher_assignments.id ASC
  `,
    [academicYearId]
  );
}

async function createAcademicTeacherAssignment(data, transactionDb = null) {
  const db = transactionDb || await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_teacher_assignments (academic_year_id, group_subject_id, teacher_id, assignment_role)
    VALUES (?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.academicYearId, data.groupSubjectId, data.teacherId, data.assignmentRole]
  );

  return db.get(
    `
    SELECT id, academic_year_id, group_subject_id, teacher_id, assignment_role, created_at, updated_at
    FROM academic_teacher_assignments
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function updateAcademicTeacherAssignment(teacherAssignmentId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_teacher_assignments
    SET group_subject_id = ?,
        teacher_id = ?,
        assignment_role = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.groupSubjectId, data.teacherId, data.assignmentRole, teacherAssignmentId]
  );

  return findAcademicTeacherAssignmentById(teacherAssignmentId);
}

async function deleteAcademicTeacherAssignment(teacherAssignmentId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_teacher_assignments
    WHERE id = ?
  `,
    [teacherAssignmentId]
  );
}

async function findAcademicTeacherAssignmentByYearGroupSubjectTeacher(academicYearId, groupSubjectId, teacherId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, group_subject_id, teacher_id, assignment_role, created_at, updated_at
    FROM academic_teacher_assignments
    WHERE academic_year_id = ?
      AND group_subject_id = ?
      AND teacher_id = ?
    LIMIT 1
  `,
    [academicYearId, groupSubjectId, teacherId]
  );
}

async function findMainTeacherAssignmentByGroupSubject(groupSubjectId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, group_subject_id, teacher_id, assignment_role, created_at, updated_at
    FROM academic_teacher_assignments
    WHERE group_subject_id = ?
      AND assignment_role = 'main'
    LIMIT 1
  `,
    [groupSubjectId]
  );
}

async function listAcademicTutorshipsByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_group_tutorships.id,
      academic_group_tutorships.academic_year_id,
      academic_group_tutorships.group_id,
      academic_group_tutorships.teacher_id,
      academic_group_tutorships.from_date,
      academic_group_tutorships.to_date,
      academic_group_tutorships.is_active,
      academic_group_tutorships.created_at,
      academic_group_tutorships.updated_at,
      users.full_name AS teacher_name,
      users.username AS teacher_username,
      academic_config_groups.name AS group_name,
      academic_levels.name AS level_name,
      academic_stages.name AS stage_name
    FROM academic_group_tutorships
    INNER JOIN users ON users.id = academic_group_tutorships.teacher_id
    INNER JOIN academic_config_groups ON academic_config_groups.id = academic_group_tutorships.group_id
    INNER JOIN academic_levels ON academic_levels.id = academic_config_groups.level_id
    INNER JOIN academic_stages ON academic_stages.id = academic_levels.stage_id
    WHERE academic_group_tutorships.academic_year_id = ?
    ORDER BY
      academic_group_tutorships.is_active DESC,
      academic_stages.stage_order ASC,
      academic_levels.level_order ASC,
      academic_config_groups.name ASC,
      users.full_name ASC,
      academic_group_tutorships.id ASC
  `,
    [academicYearId]
  );
}

async function createAcademicTutorship(data, transactionDb = null) {
  const db = transactionDb || await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_group_tutorships (academic_year_id, group_id, teacher_id, from_date, to_date, is_active)
    VALUES (?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.academicYearId, data.groupId, data.teacherId, data.fromDate, data.toDate, data.isActive]
  );

  return db.get(
    `
    SELECT id, academic_year_id, group_id, teacher_id, from_date, to_date, is_active, created_at, updated_at
    FROM academic_group_tutorships
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function findAcademicTutorshipById(tutorshipId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, group_id, teacher_id, from_date, to_date, is_active, created_at, updated_at
    FROM academic_group_tutorships
    WHERE id = ?
    LIMIT 1
  `,
    [tutorshipId]
  );
}

async function updateAcademicTutorship(tutorshipId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_group_tutorships
    SET group_id = ?,
        teacher_id = ?,
        from_date = ?,
        to_date = ?,
        is_active = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.groupId, data.teacherId, data.fromDate, data.toDate, data.isActive, tutorshipId]
  );

  return findAcademicTutorshipById(tutorshipId);
}

async function deleteAcademicTutorship(tutorshipId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_group_tutorships
    WHERE id = ?
  `,
    [tutorshipId]
  );
}

async function findActiveTutorshipByYearGroup(academicYearId, groupId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, group_id, teacher_id, from_date, to_date, is_active, created_at, updated_at
    FROM academic_group_tutorships
    WHERE academic_year_id = ?
      AND group_id = ?
      AND is_active = true
    LIMIT 1
  `,
    [academicYearId, groupId]
  );
}

async function listAcademicStudentEnrollmentsByYear(academicYearId, filters = {}) {
  const db = await getDb();
  const studentColumns = await getStudentColumnSet();
  const clauses = ['academic_student_enrollments.academic_year_id = ?'];
  const params = [academicYearId];

  if (filters.search) {
    const searchTerm = `%${filters.search}%`;
    const searchClauses = [
      'LOWER(students.first_name) LIKE LOWER(?)',
      'LOWER(students.last_name) LIKE LOWER(?)',
      "LOWER(COALESCE(students.first_name, '') || ' ' || COALESCE(students.last_name, '')) LIKE LOWER(?)",
      'LOWER(academic_config_groups.name) LIKE LOWER(?)',
      'LOWER(academic_levels.name) LIKE LOWER(?)',
      'LOWER(academic_stages.name) LIKE LOWER(?)',
    ];
    params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);

    if (studentColumns.has('document_id')) {
      searchClauses.push('LOWER(COALESCE(students.document_id, \'\')) LIKE LOWER(?)');
      params.push(searchTerm);
    }

    if (studentColumns.has('contact_email')) {
      searchClauses.push('LOWER(COALESCE(students.contact_email, \'\')) LIKE LOWER(?)');
      params.push(searchTerm);
    }

    clauses.push(`(${searchClauses.join(' OR ')})`);
  }

  if (filters.status) {
    clauses.push('academic_student_enrollments.enrollment_status = ?');
    params.push(filters.status);
  }

  if (filters.groupId) {
    clauses.push('academic_student_enrollments.group_id = ?');
    params.push(filters.groupId);
  }

  if (studentColumns.has('is_archived')) {
    if (filters.archiveVisibility === 'operativas') {
      clauses.push('COALESCE(students.is_archived, false) = false');
    } else if (filters.archiveVisibility === 'archivadas') {
      clauses.push('COALESCE(students.is_archived, false) = true');
    }
  }

  return db.all(
    `
    SELECT
      academic_student_enrollments.id,
      academic_student_enrollments.academic_year_id,
      academic_student_enrollments.student_id,
      academic_student_enrollments.group_id,
      academic_student_enrollments.enrollment_status,
      academic_student_enrollments.start_date,
      academic_student_enrollments.end_date,
      academic_student_enrollments.created_at,
      academic_student_enrollments.updated_at,
      students.first_name,
      students.last_name,
      ${studentColumns.has('document_id') ? 'students.document_id' : 'NULL AS document_id'},
      ${studentColumns.has('contact_phone') ? 'students.contact_phone' : 'NULL AS contact_phone'},
      ${studentColumns.has('contact_email') ? 'students.contact_email' : 'NULL AS contact_email'},
      ${studentColumns.has('is_archived') ? 'students.is_archived' : 'false AS is_archived'},
      ${studentColumns.has('archived_at') ? 'students.archived_at' : 'NULL AS archived_at'},
      ${studentColumns.has('archived_by') ? 'students.archived_by' : 'NULL AS archived_by'},
      academic_config_groups.name AS group_name,
      academic_levels.name AS level_name,
      academic_stages.name AS stage_name
    FROM academic_student_enrollments
    INNER JOIN students ON students.id = academic_student_enrollments.student_id
    INNER JOIN academic_config_groups ON academic_config_groups.id = academic_student_enrollments.group_id
    INNER JOIN academic_levels ON academic_levels.id = academic_config_groups.level_id
    INNER JOIN academic_stages ON academic_stages.id = academic_levels.stage_id
    WHERE ${clauses.join(' AND ')}
    ORDER BY
      CASE WHEN academic_student_enrollments.enrollment_status = 'active' THEN 0 ELSE 1 END ASC,
      students.last_name ASC,
      students.first_name ASC,
      academic_student_enrollments.id ASC
  `,
    params
  );
}

async function createAcademicStudentEnrollment(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_student_enrollments (academic_year_id, student_id, group_id, enrollment_status, start_date, end_date)
    VALUES (?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.academicYearId, data.studentId, data.groupId, data.enrollmentStatus, data.startDate, data.endDate]
  );

  return db.get(
    `
    SELECT id, academic_year_id, student_id, group_id, enrollment_status, start_date, end_date, created_at, updated_at
    FROM academic_student_enrollments
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function updateAcademicStudentEnrollmentStatus(enrollmentId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_student_enrollments
    SET enrollment_status = ?,
        end_date = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.enrollmentStatus, data.endDate, enrollmentId]
  );

  return db.get(
    `
    SELECT id, academic_year_id, student_id, group_id, enrollment_status, start_date, end_date, created_at, updated_at
    FROM academic_student_enrollments
    WHERE id = ?
    LIMIT 1
  `,
    [enrollmentId]
  );
}

async function transferAcademicStudentEnrollment(data) {
  const db = await getDb();

  return db.transaction(async (transactionDb) => {
    await transactionDb.run(
      `
      UPDATE academic_student_enrollments
      SET enrollment_status = 'moved',
          end_date = ?,
          updated_at = now()
      WHERE id = ?
    `,
      [data.previousEndDate, data.fromEnrollmentId]
    );

    const result = await transactionDb.run(
      `
      INSERT INTO academic_student_enrollments (academic_year_id, student_id, group_id, enrollment_status, start_date, end_date)
      VALUES (?, ?, ?, 'active', ?, ?)${transactionDb.dialect === 'postgres' ? ' RETURNING id' : ''}
    `,
      [data.academicYearId, data.studentId, data.toGroupId, data.startDate, null]
    );

    return transactionDb.get(
      `
      SELECT id, academic_year_id, student_id, group_id, enrollment_status, start_date, end_date, created_at, updated_at
      FROM academic_student_enrollments
      WHERE id = ?
      LIMIT 1
    `,
      [result.lastID]
    );
  });
}

async function findActiveEnrollmentByYearStudent(academicYearId, studentId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, student_id, group_id, enrollment_status, start_date, end_date, created_at, updated_at
    FROM academic_student_enrollments
    WHERE academic_year_id = ?
      AND student_id = ?
      AND enrollment_status = 'active'
    LIMIT 1
  `,
    [academicYearId, studentId]
  );
}

async function findEnrollmentByYearStudent(academicYearId, studentId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, student_id, group_id, enrollment_status, start_date, end_date, created_at, updated_at
    FROM academic_student_enrollments
    WHERE academic_year_id = ?
      AND student_id = ?
    ORDER BY
      CASE WHEN enrollment_status = 'active' THEN 0 ELSE 1 END ASC,
      id ASC
    LIMIT 1
  `,
    [academicYearId, studentId]
  );
}

async function listAcademicStudentEnrollmentsByStudent(studentId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_student_enrollments.id,
      academic_student_enrollments.academic_year_id,
      academic_student_enrollments.student_id,
      academic_student_enrollments.group_id,
      academic_student_enrollments.enrollment_status,
      academic_student_enrollments.start_date,
      academic_student_enrollments.end_date,
      academic_student_enrollments.created_at,
      academic_student_enrollments.updated_at,
      academic_years.name AS academic_year_name,
      academic_years.status AS academic_year_status,
      academic_config_groups.name AS group_name,
      academic_levels.name AS level_name,
      academic_stages.name AS stage_name
    FROM academic_student_enrollments
    INNER JOIN academic_years ON academic_years.id = academic_student_enrollments.academic_year_id
    INNER JOIN academic_config_groups ON academic_config_groups.id = academic_student_enrollments.group_id
    INNER JOIN academic_levels ON academic_levels.id = academic_config_groups.level_id
    INNER JOIN academic_stages ON academic_stages.id = academic_levels.stage_id
    WHERE academic_student_enrollments.student_id = ?
    ORDER BY
      academic_years.start_date DESC,
      CASE WHEN academic_student_enrollments.enrollment_status = 'active' THEN 0 ELSE 1 END ASC,
      academic_student_enrollments.start_date DESC,
      academic_student_enrollments.id DESC
  `,
    [studentId]
  );
}

async function listAcademicTimeSlotsByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT id, academic_year_id, label, slot_order, start_time, end_time, is_break, created_at, updated_at
    FROM academic_time_slots
    WHERE academic_year_id = ?
    ORDER BY slot_order ASC, start_time ASC, id ASC
  `,
    [academicYearId]
  );
}

async function findAcademicTimeSlotById(timeSlotId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, label, slot_order, start_time, end_time, is_break, created_at, updated_at
    FROM academic_time_slots
    WHERE id = ?
    LIMIT 1
  `,
    [timeSlotId]
  );
}

async function createAcademicTimeSlot(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_time_slots (academic_year_id, label, slot_order, start_time, end_time, is_break)
    VALUES (?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.academicYearId, data.label, data.slotOrder, data.startTime, data.endTime, data.isBreak]
  );

  return findAcademicTimeSlotById(result.lastID);
}

async function updateAcademicTimeSlot(timeSlotId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_time_slots
    SET label = ?,
        slot_order = ?,
        start_time = ?,
        end_time = ?,
        is_break = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.label, data.slotOrder, data.startTime, data.endTime, data.isBreak, timeSlotId]
  );

  return findAcademicTimeSlotById(timeSlotId);
}

async function deleteAcademicTimeSlot(timeSlotId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_time_slots
    WHERE id = ?
  `,
    [timeSlotId]
  );
}

async function listAcademicClassrooms(filters = {}) {
  const db = await getDb();
  const clauses = [];
  const params = [];

  if (filters.search) {
    clauses.push('(LOWER(code) LIKE LOWER(?) OR LOWER(name) LIKE LOWER(?))');
    params.push(`%${filters.search}%`, `%${filters.search}%`);
  }

  if (filters.active !== null && typeof filters.active !== 'undefined') {
    clauses.push('is_active = ?');
    params.push(Boolean(filters.active));
  }

  const whereClause = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  return db.all(
    `
    SELECT id, code, name, kind, capacity, is_active, created_at, updated_at
    FROM academic_classrooms
    ${whereClause}
    ORDER BY is_active DESC, kind ASC, code ASC, id ASC
  `,
    params
  );
}

async function findAcademicClassroomById(classroomId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, code, name, kind, capacity, is_active, created_at, updated_at
    FROM academic_classrooms
    WHERE id = ?
    LIMIT 1
  `,
    [classroomId]
  );
}

async function createAcademicClassroom(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_classrooms (code, name, kind, capacity, is_active)
    VALUES (?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.code, data.name, data.kind, data.capacity, data.isActive]
  );

  return findAcademicClassroomById(result.lastID);
}

async function updateAcademicClassroom(classroomId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_classrooms
    SET code = ?,
        name = ?,
        kind = ?,
        capacity = ?,
        is_active = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.code, data.name, data.kind, data.capacity, data.isActive, classroomId]
  );

  return findAcademicClassroomById(classroomId);
}

async function deleteAcademicClassroom(classroomId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_classrooms
    WHERE id = ?
  `,
    [classroomId]
  );
}

async function findAcademicTeacherAssignmentById(teacherAssignmentId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, group_subject_id, teacher_id, assignment_role, created_at, updated_at
    FROM academic_teacher_assignments
    WHERE id = ?
    LIMIT 1
  `,
    [teacherAssignmentId]
  );
}

async function listAcademicTimetableSessionsByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_timetable_sessions.id,
      academic_timetable_sessions.academic_year_id,
      academic_timetable_sessions.group_subject_id,
      academic_timetable_sessions.teacher_assignment_id,
      academic_timetable_sessions.day_of_week,
      academic_timetable_sessions.time_slot_id,
      academic_timetable_sessions.classroom_id,
      academic_timetable_sessions.session_type,
      academic_timetable_sessions.notes,
      academic_timetable_sessions.created_by,
      academic_timetable_sessions.created_at,
      academic_timetable_sessions.updated_at,
      academic_time_slots.label AS time_slot_label,
      academic_time_slots.slot_order AS time_slot_order,
      academic_time_slots.start_time AS time_slot_start_time,
      academic_time_slots.end_time AS time_slot_end_time,
      academic_config_groups.id AS group_id,
      academic_config_groups.name AS group_name,
      academic_levels.name AS level_name,
      academic_levels.level_order,
      academic_stages.name AS stage_name,
      academic_stages.stage_order,
      academic_catalog_subjects.id AS subject_id,
      academic_catalog_subjects.code AS subject_code,
      academic_catalog_subjects.name AS subject_name,
      academic_teacher_assignments.teacher_id,
      academic_teacher_assignments.assignment_role,
      users.full_name AS teacher_name,
      users.username AS teacher_username,
      academic_classrooms.code AS classroom_code,
      academic_classrooms.name AS classroom_name,
      academic_classrooms.kind AS classroom_kind
    FROM academic_timetable_sessions
    INNER JOIN academic_group_subjects ON academic_group_subjects.id = academic_timetable_sessions.group_subject_id
    INNER JOIN academic_config_groups ON academic_config_groups.id = academic_group_subjects.group_id
    INNER JOIN academic_levels ON academic_levels.id = academic_config_groups.level_id
    INNER JOIN academic_stages ON academic_stages.id = academic_levels.stage_id
    INNER JOIN academic_catalog_subjects ON academic_catalog_subjects.id = academic_group_subjects.subject_id
    INNER JOIN academic_time_slots ON academic_time_slots.id = academic_timetable_sessions.time_slot_id
    LEFT JOIN academic_teacher_assignments ON academic_teacher_assignments.id = academic_timetable_sessions.teacher_assignment_id
    LEFT JOIN users ON users.id = academic_teacher_assignments.teacher_id
    LEFT JOIN academic_classrooms ON academic_classrooms.id = academic_timetable_sessions.classroom_id
    WHERE academic_timetable_sessions.academic_year_id = ?
    ORDER BY
      academic_timetable_sessions.day_of_week ASC,
      academic_time_slots.slot_order ASC,
      academic_stages.stage_order ASC,
      academic_levels.level_order ASC,
      academic_config_groups.name ASC,
      academic_catalog_subjects.name ASC,
      academic_timetable_sessions.id ASC
  `,
    [academicYearId]
  );
}

async function findAcademicTimetableSessionById(sessionId) {
  const db = await getDb();

  return db.get(
    `
    SELECT
      id,
      academic_year_id,
      group_subject_id,
      teacher_assignment_id,
      day_of_week,
      time_slot_id,
      classroom_id,
      session_type,
      notes,
      created_by,
      created_at,
      updated_at
    FROM academic_timetable_sessions
    WHERE id = ?
    LIMIT 1
  `,
    [sessionId]
  );
}

async function findAcademicTimetableSessionByYearGroupDayTime(academicYearId, groupId, dayOfWeek, timeSlotId) {
  const db = await getDb();

  return db.get(
    `
    SELECT
      academic_timetable_sessions.id,
      academic_timetable_sessions.academic_year_id,
      academic_timetable_sessions.group_subject_id,
      academic_timetable_sessions.teacher_assignment_id,
      academic_timetable_sessions.day_of_week,
      academic_timetable_sessions.time_slot_id,
      academic_timetable_sessions.classroom_id,
      academic_timetable_sessions.session_type,
      academic_timetable_sessions.notes,
      academic_timetable_sessions.created_by,
      academic_timetable_sessions.created_at,
      academic_timetable_sessions.updated_at
    FROM academic_timetable_sessions
    INNER JOIN academic_group_subjects ON academic_group_subjects.id = academic_timetable_sessions.group_subject_id
    WHERE academic_timetable_sessions.academic_year_id = ?
      AND academic_group_subjects.group_id = ?
      AND academic_timetable_sessions.day_of_week = ?
      AND academic_timetable_sessions.time_slot_id = ?
    ORDER BY academic_timetable_sessions.id ASC
    LIMIT 1
  `,
    [academicYearId, groupId, dayOfWeek, timeSlotId]
  );
}

async function listAcademicTimetableSessionsByYearGroupDayTime(academicYearId, groupId, dayOfWeek, timeSlotId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_timetable_sessions.id,
      academic_timetable_sessions.academic_year_id,
      academic_timetable_sessions.group_subject_id,
      academic_timetable_sessions.teacher_assignment_id,
      academic_timetable_sessions.day_of_week,
      academic_timetable_sessions.time_slot_id,
      academic_timetable_sessions.classroom_id,
      academic_timetable_sessions.session_type,
      academic_timetable_sessions.notes,
      academic_timetable_sessions.created_by,
      academic_timetable_sessions.created_at,
      academic_timetable_sessions.updated_at
    FROM academic_timetable_sessions
    INNER JOIN academic_group_subjects ON academic_group_subjects.id = academic_timetable_sessions.group_subject_id
    WHERE academic_timetable_sessions.academic_year_id = ?
      AND academic_group_subjects.group_id = ?
      AND academic_timetable_sessions.day_of_week = ?
      AND academic_timetable_sessions.time_slot_id = ?
    ORDER BY academic_timetable_sessions.id ASC
  `,
    [academicYearId, groupId, dayOfWeek, timeSlotId]
  );
}

async function createAcademicTimetableSession(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_timetable_sessions (
      academic_year_id,
      group_subject_id,
      teacher_assignment_id,
      day_of_week,
      time_slot_id,
      classroom_id,
      session_type,
      notes,
      created_by
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [
      data.academicYearId,
      data.groupSubjectId,
      data.teacherAssignmentId,
      data.dayOfWeek,
      data.timeSlotId,
      data.classroomId,
      data.sessionType,
      data.notes,
      data.createdBy,
    ]
  );

  return findAcademicTimetableSessionById(result.lastID);
}

async function updateAcademicTimetableSession(sessionId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_timetable_sessions
    SET
      group_subject_id = ?,
      teacher_assignment_id = ?,
      day_of_week = ?,
      time_slot_id = ?,
      classroom_id = ?,
      session_type = ?,
      notes = ?,
      updated_at = now()
    WHERE id = ?
  `,
    [
      data.groupSubjectId,
      data.teacherAssignmentId,
      data.dayOfWeek,
      data.timeSlotId,
      data.classroomId,
      data.sessionType,
      data.notes,
      sessionId,
    ]
  );

  return findAcademicTimetableSessionById(sessionId);
}

async function deleteAcademicTimetableSession(sessionId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_timetable_sessions
    WHERE id = ?
  `,
    [sessionId]
  );
}

async function listAcademicPlanningConflictsByYear(academicYearId, filters = {}) {
  const db = await getDb();
  const clauses = ['academic_planning_conflicts.academic_year_id = ?'];
  const params = [academicYearId];

  if (filters.status) {
    clauses.push('academic_planning_conflicts.status = ?');
    params.push(filters.status);
  }

  if (filters.severity) {
    clauses.push('academic_planning_conflicts.severity = ?');
    params.push(filters.severity);
  }

  if (filters.conflictType) {
    clauses.push('academic_planning_conflicts.conflict_type = ?');
    params.push(filters.conflictType);
  }

  return db.all(
    `
    SELECT
      academic_planning_conflicts.id,
      academic_planning_conflicts.academic_year_id,
      academic_planning_conflicts.conflict_type,
      academic_planning_conflicts.severity,
      academic_planning_conflicts.status,
      academic_planning_conflicts.day_of_week,
      academic_planning_conflicts.time_slot_id,
      academic_planning_conflicts.teacher_id,
      academic_planning_conflicts.group_id,
      academic_planning_conflicts.classroom_id,
      academic_planning_conflicts.session_id,
      academic_planning_conflicts.details,
      academic_planning_conflicts.detected_at,
      academic_planning_conflicts.resolved_at,
      academic_planning_conflicts.resolved_by,
      academic_planning_conflicts.created_at,
      academic_planning_conflicts.updated_at,
      academic_time_slots.label AS time_slot_label,
      academic_time_slots.slot_order AS time_slot_order,
      users.full_name AS teacher_name,
      users.username AS teacher_username,
      academic_config_groups.name AS group_name,
      academic_levels.name AS level_name,
      academic_stages.name AS stage_name,
      academic_classrooms.code AS classroom_code,
      academic_classrooms.name AS classroom_name,
      academic_timetable_sessions.day_of_week AS session_day_of_week,
      academic_timetable_sessions.time_slot_id AS session_time_slot_id
    FROM academic_planning_conflicts
    LEFT JOIN academic_time_slots ON academic_time_slots.id = academic_planning_conflicts.time_slot_id
    LEFT JOIN users ON users.id = academic_planning_conflicts.teacher_id
    LEFT JOIN academic_config_groups ON academic_config_groups.id = academic_planning_conflicts.group_id
    LEFT JOIN academic_levels ON academic_levels.id = academic_config_groups.level_id
    LEFT JOIN academic_stages ON academic_stages.id = academic_levels.stage_id
    LEFT JOIN academic_classrooms ON academic_classrooms.id = academic_planning_conflicts.classroom_id
    LEFT JOIN academic_timetable_sessions ON academic_timetable_sessions.id = academic_planning_conflicts.session_id
    WHERE ${clauses.join(' AND ')}
    ORDER BY
      CASE WHEN academic_planning_conflicts.status = 'open' THEN 0 ELSE 1 END ASC,
      CASE WHEN academic_planning_conflicts.severity = 'blocking' THEN 0 ELSE 1 END ASC,
      academic_planning_conflicts.detected_at DESC,
      academic_planning_conflicts.id DESC
  `,
    params
  );
}

async function createAcademicPlanningConflict(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_planning_conflicts (
      academic_year_id,
      conflict_type,
      severity,
      status,
      day_of_week,
      time_slot_id,
      teacher_id,
      group_id,
      classroom_id,
      session_id,
      details,
      resolved_at,
      resolved_by
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [
      data.academicYearId,
      data.conflictType,
      data.severity,
      data.status,
      data.dayOfWeek,
      data.timeSlotId,
      data.teacherId,
      data.groupId,
      data.classroomId,
      data.sessionId,
      data.details,
      data.resolvedAt,
      data.resolvedBy,
    ]
  );

  return db.get(
    `
    SELECT id, academic_year_id, conflict_type, severity, status, day_of_week, time_slot_id, teacher_id, group_id, classroom_id, session_id, details, detected_at, resolved_at, resolved_by, created_at, updated_at
    FROM academic_planning_conflicts
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function deleteOpenAcademicPlanningConflictsByYear(academicYearId) {
  const db = await getDb();

  return db.run(
    `
    DELETE FROM academic_planning_conflicts
    WHERE academic_year_id = ?
      AND status = 'open'
  `,
    [academicYearId]
  );
}

async function findAcademicPlanningConflictById(conflictId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, academic_year_id, conflict_type, severity, status, day_of_week, time_slot_id, teacher_id, group_id, classroom_id, session_id, details, detected_at, resolved_at, resolved_by, created_at, updated_at
    FROM academic_planning_conflicts
    WHERE id = ?
    LIMIT 1
  `,
    [conflictId]
  );
}

async function updateAcademicPlanningConflictStatus(conflictId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_planning_conflicts
    SET status = ?,
        resolved_at = ?,
        resolved_by = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.status, data.resolvedAt, data.resolvedBy, conflictId]
  );

  return findAcademicPlanningConflictById(conflictId);
}

async function updateAcademicYearStatus(academicYearId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE academic_years
    SET status = ?,
        published_at = ?,
        updated_at = now()
    WHERE id = ?
  `,
    [data.status, data.publishedAt, academicYearId]
  );

  return findAcademicYearById(academicYearId);
}

async function listAcademicConfigurationCheckpointsByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT id, academic_year_id, checkpoint_key, label, status, details, calculated_at, created_at, updated_at
    FROM academic_configuration_checkpoints
    WHERE academic_year_id = ?
    ORDER BY
      CASE checkpoint_key
        WHEN 'structure' THEN 1
        WHEN 'teaching' THEN 2
        WHEN 'timetable' THEN 3
        WHEN 'conflicts' THEN 4
        ELSE 99
      END,
      id ASC
  `,
    [academicYearId]
  );
}

async function upsertAcademicConfigurationCheckpoint(academicYearId, checkpoint) {
  const db = await getDb();

  const existing = await db.get(
    `
    SELECT id
    FROM academic_configuration_checkpoints
    WHERE academic_year_id = ?
      AND checkpoint_key = ?
    LIMIT 1
  `,
    [academicYearId, checkpoint.checkpointKey]
  );

  if (existing) {
    await db.run(
      `
      UPDATE academic_configuration_checkpoints
      SET label = ?,
          status = ?,
          details = ?,
          calculated_at = now(),
          updated_at = now()
      WHERE id = ?
    `,
      [checkpoint.label, checkpoint.status, checkpoint.details, existing.id]
    );

    return db.get(
      `
      SELECT id, academic_year_id, checkpoint_key, label, status, details, calculated_at, created_at, updated_at
      FROM academic_configuration_checkpoints
      WHERE id = ?
      LIMIT 1
    `,
      [existing.id]
    );
  }

  const result = await db.run(
    `
    INSERT INTO academic_configuration_checkpoints (academic_year_id, checkpoint_key, label, status, details)
    VALUES (?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [academicYearId, checkpoint.checkpointKey, checkpoint.label, checkpoint.status, checkpoint.details]
  );

  return db.get(
    `
    SELECT id, academic_year_id, checkpoint_key, label, status, details, calculated_at, created_at, updated_at
    FROM academic_configuration_checkpoints
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function createAcademicAuditLogEntry(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_audit_log (academic_year_id, action_key, entity_type, entity_id, actor_user_id, payload_json)
    VALUES (?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [
      data.academicYearId || null,
      data.actionKey,
      data.entityType,
      data.entityId || null,
      data.actorUserId || null,
      data.payloadJson || null,
    ]
  );

  return db.get(
    `
    SELECT id, academic_year_id, action_key, entity_type, entity_id, actor_user_id, payload_json, created_at
    FROM academic_audit_log
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function listAcademicAuditLogByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_audit_log.id,
      academic_audit_log.academic_year_id,
      academic_audit_log.action_key,
      academic_audit_log.entity_type,
      academic_audit_log.entity_id,
      academic_audit_log.actor_user_id,
      academic_audit_log.payload_json,
      academic_audit_log.created_at,
      users.full_name AS actor_name,
      users.username AS actor_username
    FROM academic_audit_log
    LEFT JOIN users ON users.id = academic_audit_log.actor_user_id
    WHERE academic_audit_log.academic_year_id = ?
    ORDER BY academic_audit_log.created_at DESC, academic_audit_log.id DESC
  `,
    [academicYearId]
  );
}

async function createAcademicYearStatusHistoryEntry(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_year_status_history (academic_year_id, from_status, to_status, changed_by, reason)
    VALUES (?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.academicYearId, data.fromStatus || null, data.toStatus, data.changedBy || null, data.reason || null]
  );

  return db.get(
    `
    SELECT id, academic_year_id, from_status, to_status, changed_by, reason, changed_at, created_at, updated_at
    FROM academic_year_status_history
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function listAcademicYearStatusHistoryByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_year_status_history.id,
      academic_year_status_history.academic_year_id,
      academic_year_status_history.from_status,
      academic_year_status_history.to_status,
      academic_year_status_history.changed_by,
      academic_year_status_history.reason,
      academic_year_status_history.changed_at,
      academic_year_status_history.created_at,
      academic_year_status_history.updated_at,
      users.full_name AS changed_by_name,
      users.username AS changed_by_username
    FROM academic_year_status_history
    LEFT JOIN users ON users.id = academic_year_status_history.changed_by
    WHERE academic_year_status_history.academic_year_id = ?
    ORDER BY academic_year_status_history.changed_at DESC, academic_year_status_history.id DESC
  `,
    [academicYearId]
  );
}

module.exports = {
  listAcademicYears,
  getAcademicYearStats,
  findAcademicYearById,
  createAcademicYear,
  updateAcademicYear,
  deleteAcademicYear,
  listAcademicStagesByYear,
  findAcademicStageById,
  createAcademicStage,
  updateAcademicStage,
  deleteAcademicStage,
  listAcademicLevelsByYear,
  findAcademicLevelById,
  createAcademicLevel,
  updateAcademicLevel,
  deleteAcademicLevel,
  listAcademicConfigGroupsByYear,
  createAcademicConfigGroup,
  updateAcademicConfigGroup,
  deleteAcademicConfigGroup,
  listAcademicCatalogSubjects,
  getAcademicCatalogSubjectStats,
  findAcademicCatalogSubjectById,
  createAcademicCatalogSubject,
  updateAcademicCatalogSubject,
  deleteAcademicCatalogSubject,
  listAcademicSubjectOfferingsByYear,
  createAcademicSubjectOffering,
  findAcademicSubjectOfferingById,
  findAcademicSubjectOfferingByYearLevelSubject,
  updateAcademicSubjectOffering,
  deleteAcademicSubjectOffering,
  listTeachers,
  findTeacherById,
  listStudents,
  findStudentById,
  findStudentByDocumentId,
  createStudent,
  updateStudent,
  archiveStudent,
  reactivateStudent,
  listAcademicGroupSubjectsByYear,
  findAcademicGroupById,
  findAcademicGroupSubjectById,
  findAcademicGroupSubjectByYearGroupSubject,
  createAcademicGroupSubject,
  updateAcademicGroupSubject,
  deleteAcademicGroupSubject,
  listAcademicTeacherAssignmentsByYear,
  createAcademicTeacherAssignment,
  updateAcademicTeacherAssignment,
  deleteAcademicTeacherAssignment,
  findAcademicTeacherAssignmentByYearGroupSubjectTeacher,
  findMainTeacherAssignmentByGroupSubject,
  listAcademicTutorshipsByYear,
  createAcademicTutorship,
  findAcademicTutorshipById,
  updateAcademicTutorship,
  deleteAcademicTutorship,
  findActiveTutorshipByYearGroup,
  listAcademicStudentEnrollmentsByYear,
  createAcademicStudentEnrollment,
  findActiveEnrollmentByYearStudent,
  findEnrollmentByYearStudent,
  listAcademicStudentEnrollmentsByStudent,
  updateAcademicStudentEnrollmentStatus,
  transferAcademicStudentEnrollment,
  listAcademicTimeSlotsByYear,
  findAcademicTimeSlotById,
  createAcademicTimeSlot,
  updateAcademicTimeSlot,
  deleteAcademicTimeSlot,
  listAcademicClassrooms,
  findAcademicClassroomById,
  createAcademicClassroom,
  updateAcademicClassroom,
  deleteAcademicClassroom,
  findAcademicTeacherAssignmentById,
  listAcademicTimetableSessionsByYear,
  findAcademicTimetableSessionById,
  findAcademicTimetableSessionByYearGroupDayTime,
  listAcademicTimetableSessionsByYearGroupDayTime,
  createAcademicTimetableSession,
  updateAcademicTimetableSession,
  deleteAcademicTimetableSession,
  listAcademicPlanningConflictsByYear,
  createAcademicPlanningConflict,
  deleteOpenAcademicPlanningConflictsByYear,
  findAcademicPlanningConflictById,
  updateAcademicPlanningConflictStatus,
  updateAcademicYearStatus,
  listAcademicConfigurationCheckpointsByYear,
  upsertAcademicConfigurationCheckpoint,
  createAcademicAuditLogEntry,
  listAcademicAuditLogByYear,
  createAcademicYearStatusHistoryEntry,
  listAcademicYearStatusHistoryByYear,
};
