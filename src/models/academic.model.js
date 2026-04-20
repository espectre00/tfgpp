const { getDb } = require('../database/connection');

async function listTeacherGroups(teacherId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      teaching_assignments.id AS assignment_id,
      academic_groups.id AS group_id,
      academic_groups.level_name,
      academic_groups.section_name,
      academic_subjects.id AS subject_id,
      academic_subjects.name AS subject_name
    FROM teaching_assignments
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    WHERE teaching_assignments.teacher_id = ?
    ORDER BY academic_groups.level_name ASC, academic_groups.section_name ASC, academic_subjects.name ASC
  `,
    [teacherId]
  );
}

async function listTeacherAssignmentsOverview(teacherId) {
  const db = await getDb();
  const totalWeightExpression =
    db.dialect === 'postgres'
      ? 'SELECT ROUND(COALESCE(SUM(weight), 0)::numeric, 2)'
      : 'SELECT ROUND(COALESCE(SUM(weight), 0), 2)';

  return db.all(
    `
    SELECT
      teaching_assignments.id AS assignment_id,
      academic_groups.id AS group_id,
      academic_groups.level_name,
      academic_groups.section_name,
      academic_subjects.id AS subject_id,
      academic_subjects.name AS subject_name,
      (
        SELECT COUNT(*)
        FROM group_students
        WHERE group_students.group_id = teaching_assignments.group_id
      ) AS student_count,
      (
        SELECT COUNT(*)
        FROM evaluation_tasks
        WHERE evaluation_tasks.assignment_id = teaching_assignments.id
      ) AS task_count,
      (
        SELECT COUNT(*)
        FROM evaluation_categories
        WHERE evaluation_categories.assignment_id = teaching_assignments.id
      ) AS category_count,
      (
        ${totalWeightExpression}
        FROM evaluation_categories
        WHERE evaluation_categories.assignment_id = teaching_assignments.id
      ) AS total_weight,
      (
        SELECT COUNT(*)
        FROM attendance_sessions
        WHERE attendance_sessions.assignment_id = teaching_assignments.id
      ) AS attendance_session_count,
      (
        SELECT MAX(attendance_sessions.session_date)
        FROM attendance_sessions
        WHERE attendance_sessions.assignment_id = teaching_assignments.id
      ) AS last_attendance_date,
      (
        SELECT MAX(evaluation_tasks.task_date)
        FROM evaluation_tasks
        WHERE evaluation_tasks.assignment_id = teaching_assignments.id
      ) AS last_task_date
    FROM teaching_assignments
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    WHERE teaching_assignments.teacher_id = ?
    ORDER BY academic_groups.level_name ASC, academic_groups.section_name ASC, academic_subjects.name ASC
  `,
    [teacherId]
  );
}

async function countTeacherUniqueStudents(teacherId) {
  const db = await getDb();
  return db.get(
    `
    SELECT COUNT(DISTINCT group_students.student_id) AS count
    FROM teaching_assignments
    INNER JOIN group_students ON group_students.group_id = teaching_assignments.group_id
    WHERE teaching_assignments.teacher_id = ?
  `,
    [teacherId]
  );
}

async function listRecentTasksForTeacher(teacherId, limit = 6) {
  const db = await getDb();
  return db.all(
    `
    SELECT
      evaluation_tasks.id,
      evaluation_tasks.assignment_id,
      evaluation_tasks.title,
      evaluation_tasks.task_date,
      evaluation_tasks.max_score,
      evaluation_categories.name AS category_name,
      academic_groups.level_name,
      academic_groups.section_name,
      academic_subjects.name AS subject_name
    FROM evaluation_tasks
    INNER JOIN teaching_assignments ON teaching_assignments.id = evaluation_tasks.assignment_id
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    LEFT JOIN evaluation_categories ON evaluation_categories.id = evaluation_tasks.category_id
    WHERE teaching_assignments.teacher_id = ?
    ORDER BY evaluation_tasks.task_date DESC, evaluation_tasks.id DESC
    LIMIT ?
  `,
    [teacherId, limit]
  );
}

async function listRecentAttendanceSessionsForTeacher(teacherId, limit = 6) {
  const db = await getDb();
  return db.all(
    `
    SELECT
      attendance_sessions.id,
      attendance_sessions.assignment_id,
      attendance_sessions.session_date,
      academic_groups.level_name,
      academic_groups.section_name,
      academic_subjects.name AS subject_name,
      SUM(CASE WHEN attendance_records.status = 'present' THEN 1 ELSE 0 END) AS present_count,
      SUM(CASE WHEN attendance_records.status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
      SUM(CASE WHEN attendance_records.status = 'late' THEN 1 ELSE 0 END) AS late_count,
      SUM(CASE WHEN attendance_records.status = 'justified' THEN 1 ELSE 0 END) AS justified_count
    FROM attendance_sessions
    INNER JOIN teaching_assignments ON teaching_assignments.id = attendance_sessions.assignment_id
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    LEFT JOIN attendance_records ON attendance_records.session_id = attendance_sessions.id
    WHERE teaching_assignments.teacher_id = ?
    GROUP BY
      attendance_sessions.id,
      attendance_sessions.assignment_id,
      attendance_sessions.session_date,
      academic_groups.level_name,
      academic_groups.section_name,
      academic_subjects.name
    ORDER BY attendance_sessions.session_date DESC, attendance_sessions.id DESC
    LIMIT ?
  `,
    [teacherId, limit]
  );
}

async function listTeacherAssignmentsByGroup(teacherId, groupId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      teaching_assignments.id AS assignment_id,
      academic_groups.id AS group_id,
      academic_groups.level_name,
      academic_groups.section_name,
      academic_subjects.id AS subject_id,
      academic_subjects.name AS subject_name
    FROM teaching_assignments
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    WHERE teaching_assignments.teacher_id = ? AND teaching_assignments.group_id = ?
    ORDER BY academic_subjects.name ASC
  `,
    [teacherId, groupId]
  );
}

async function findTeachingAssignmentForTeacher(assignmentId, teacherId) {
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
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    INNER JOIN users ON users.id = teaching_assignments.teacher_id
    WHERE teaching_assignments.id = ? AND teaching_assignments.teacher_id = ?
    LIMIT 1
  `,
    [assignmentId, teacherId]
  );
}

async function listStudentsByGroup(groupId) {
  const db = await getDb();

  return db.all(
    `
    SELECT students.id, students.first_name, students.last_name
    FROM group_students
    INNER JOIN students ON students.id = group_students.student_id
    WHERE group_students.group_id = ?
    ORDER BY students.last_name ASC, students.first_name ASC, students.id ASC
  `,
    [groupId]
  );
}

async function listCategoriesByAssignment(assignmentId) {
  const db = await getDb();

  return db.all(
    `
    SELECT id, assignment_id, name, weight, created_at, updated_at
    FROM evaluation_categories
    WHERE assignment_id = ?
    ORDER BY name ASC, id ASC
  `,
    [assignmentId]
  );
}

async function findCategoryById(assignmentId, categoryId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, assignment_id, name, weight, created_at, updated_at
    FROM evaluation_categories
    WHERE assignment_id = ? AND id = ?
    LIMIT 1
  `,
    [assignmentId, categoryId]
  );
}

async function createCategory(assignmentId, data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO evaluation_categories (assignment_id, name, weight)
    VALUES (?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [assignmentId, data.name, data.weight]
  );

  return findCategoryById(assignmentId, result.lastID);
}

async function updateCategory(assignmentId, categoryId, data) {
  const db = await getDb();
  await db.run(
    `
    UPDATE evaluation_categories
    SET name = ?, weight = ?, updated_at = CURRENT_TIMESTAMP
    WHERE assignment_id = ? AND id = ?
  `,
    [data.name, data.weight, assignmentId, categoryId]
  );

  return findCategoryById(assignmentId, categoryId);
}

async function deleteCategory(assignmentId, categoryId) {
  const db = await getDb();
  return db.run('DELETE FROM evaluation_categories WHERE assignment_id = ? AND id = ?', [assignmentId, categoryId]);
}

async function listTasksByAssignment(assignmentId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      evaluation_tasks.id,
      evaluation_tasks.assignment_id,
      evaluation_tasks.category_id,
      evaluation_tasks.task_type,
      evaluation_tasks.title,
      evaluation_tasks.description,
      evaluation_tasks.task_date,
      evaluation_tasks.max_score,
      evaluation_tasks.observations,
      evaluation_tasks.created_at,
      evaluation_tasks.updated_at,
      evaluation_categories.name AS category_name,
      evaluation_categories.weight AS category_weight
    FROM evaluation_tasks
    INNER JOIN evaluation_categories ON evaluation_categories.id = evaluation_tasks.category_id
    WHERE evaluation_tasks.assignment_id = ?
    ORDER BY evaluation_tasks.task_date ASC, evaluation_tasks.id ASC
  `,
    [assignmentId]
  );
}

async function findTaskById(assignmentId, taskId) {
  const db = await getDb();

  return db.get(
    `
    SELECT
      evaluation_tasks.id,
      evaluation_tasks.assignment_id,
      evaluation_tasks.category_id,
      evaluation_tasks.task_type,
      evaluation_tasks.title,
      evaluation_tasks.description,
      evaluation_tasks.task_date,
      evaluation_tasks.max_score,
      evaluation_tasks.observations,
      evaluation_tasks.created_at,
      evaluation_tasks.updated_at,
      evaluation_categories.name AS category_name,
      evaluation_categories.weight AS category_weight
    FROM evaluation_tasks
    INNER JOIN evaluation_categories ON evaluation_categories.id = evaluation_tasks.category_id
    WHERE evaluation_tasks.assignment_id = ? AND evaluation_tasks.id = ?
    LIMIT 1
  `,
    [assignmentId, taskId]
  );
}

async function createTask(assignmentId, data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO evaluation_tasks (assignment_id, category_id, task_type, title, description, task_date, max_score, observations)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [assignmentId, data.categoryId, data.taskType, data.title, data.description, data.taskDate, data.maxScore, data.observations]
  );

  return findTaskById(assignmentId, result.lastID);
}

async function updateTask(assignmentId, taskId, data) {
  const db = await getDb();
  await db.run(
    `
    UPDATE evaluation_tasks
    SET
      category_id = ?,
      task_type = ?,
      title = ?,
      description = ?,
      task_date = ?,
      max_score = ?,
      observations = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE assignment_id = ? AND id = ?
  `,
    [data.categoryId, data.taskType, data.title, data.description, data.taskDate, data.maxScore, data.observations, assignmentId, taskId]
  );

  return findTaskById(assignmentId, taskId);
}

async function deleteTask(assignmentId, taskId) {
  const db = await getDb();
  return db.run('DELETE FROM evaluation_tasks WHERE assignment_id = ? AND id = ?', [assignmentId, taskId]);
}

async function listGradesByAssignment(assignmentId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      student_grades.id,
      student_grades.task_id,
      student_grades.student_id,
      student_grades.score,
      student_grades.created_at,
      student_grades.updated_at
    FROM student_grades
    INNER JOIN evaluation_tasks ON evaluation_tasks.id = student_grades.task_id
    WHERE evaluation_tasks.assignment_id = ?
  `,
    [assignmentId]
  );
}

async function upsertGrade(taskId, studentId, score) {
  const db = await getDb();
  return db.run(
    `
    INSERT INTO student_grades (task_id, student_id, score)
    VALUES (?, ?, ?)
    ON CONFLICT(task_id, student_id)
    DO UPDATE SET score = excluded.score, updated_at = CURRENT_TIMESTAMP
  `,
    [taskId, studentId, score]
  );
}

async function deleteGrade(taskId, studentId) {
  const db = await getDb();
  return db.run('DELETE FROM student_grades WHERE task_id = ? AND student_id = ?', [taskId, studentId]);
}

async function listAttendanceSessionsByAssignment(assignmentId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      attendance_sessions.id,
      attendance_sessions.assignment_id,
      attendance_sessions.session_date,
      attendance_sessions.created_by,
      attendance_sessions.created_at,
      attendance_sessions.updated_at,
      SUM(CASE WHEN attendance_records.status = 'present' THEN 1 ELSE 0 END) AS present_count,
      SUM(CASE WHEN attendance_records.status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
      SUM(CASE WHEN attendance_records.status = 'late' THEN 1 ELSE 0 END) AS late_count,
      SUM(CASE WHEN attendance_records.status = 'justified' THEN 1 ELSE 0 END) AS justified_count,
      COUNT(attendance_records.id) AS total_records
    FROM attendance_sessions
    LEFT JOIN attendance_records ON attendance_records.session_id = attendance_sessions.id
    WHERE attendance_sessions.assignment_id = ?
    GROUP BY
      attendance_sessions.id,
      attendance_sessions.assignment_id,
      attendance_sessions.session_date,
      attendance_sessions.created_by,
      attendance_sessions.created_at,
      attendance_sessions.updated_at
    ORDER BY attendance_sessions.session_date DESC, attendance_sessions.id DESC
  `,
    [assignmentId]
  );
}

async function findAttendanceSessionById(assignmentId, sessionId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, assignment_id, session_date, created_by, created_at, updated_at
    FROM attendance_sessions
    WHERE assignment_id = ? AND id = ?
    LIMIT 1
  `,
    [assignmentId, sessionId]
  );
}

async function listAttendanceRecordsBySession(sessionId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      attendance_records.id,
      attendance_records.session_id,
      attendance_records.student_id,
      attendance_records.status,
      attendance_records.note,
      attendance_records.created_at,
      attendance_records.updated_at,
      students.first_name,
      students.last_name
    FROM attendance_records
    INNER JOIN students ON students.id = attendance_records.student_id
    WHERE attendance_records.session_id = ?
    ORDER BY students.last_name ASC, students.first_name ASC, students.id ASC
  `,
    [sessionId]
  );
}

async function listAttendanceRecordsByAssignment(assignmentId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      attendance_records.id,
      attendance_records.session_id,
      attendance_records.student_id,
      attendance_records.status,
      attendance_records.note,
      attendance_sessions.session_date
    FROM attendance_records
    INNER JOIN attendance_sessions ON attendance_sessions.id = attendance_records.session_id
    WHERE attendance_sessions.assignment_id = ?
    ORDER BY attendance_sessions.session_date DESC, attendance_records.id DESC
  `,
    [assignmentId]
  );
}

async function createAttendanceSession(assignmentId, data) {
  const db = await getDb();

  const sessionId = await db.transaction(async (transactionDb) => {
    const sessionResult = await transactionDb.run(
      `
      INSERT INTO attendance_sessions (assignment_id, session_date, created_by)
      VALUES (?, ?, ?)${transactionDb.dialect === 'postgres' ? ' RETURNING id' : ''}
    `,
      [assignmentId, data.sessionDate, data.createdBy]
    );

    const nextSessionId = sessionResult.lastID;

    for (const record of data.records) {
      await transactionDb.run(
        `
        INSERT INTO attendance_records (session_id, student_id, status, note)
        VALUES (?, ?, ?, ?)
      `,
        [nextSessionId, record.studentId, record.status, record.note || '']
      );
    }

    return nextSessionId;
  });

  return findAttendanceSessionById(assignmentId, sessionId);
}

async function listTeacherAcademicConfigAssignments(teacherId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_teacher_assignments.id AS config_teacher_assignment_id,
      academic_teacher_assignments.academic_year_id,
      academic_teacher_assignments.assignment_role,
      academic_years.name AS academic_year_name,
      academic_years.status AS academic_year_status,
      academic_years.start_date AS academic_year_start_date,
      academic_years.end_date AS academic_year_end_date,
      academic_group_subjects.id AS config_group_subject_id,
      academic_group_subjects.group_id AS config_group_id,
      academic_group_subjects.subject_id AS config_subject_id,
      academic_group_subjects.weekly_hours_target,
      academic_config_groups.name AS group_name,
      academic_levels.name AS level_name,
      academic_catalog_subjects.name AS subject_name,
      academic_catalog_subjects.code AS subject_code
    FROM academic_teacher_assignments
    INNER JOIN academic_group_subjects ON academic_group_subjects.id = academic_teacher_assignments.group_subject_id
    INNER JOIN academic_config_groups ON academic_config_groups.id = academic_group_subjects.group_id
    INNER JOIN academic_levels ON academic_levels.id = academic_config_groups.level_id
    INNER JOIN academic_catalog_subjects ON academic_catalog_subjects.id = academic_group_subjects.subject_id
    INNER JOIN academic_years ON academic_years.id = academic_teacher_assignments.academic_year_id
    WHERE academic_teacher_assignments.teacher_id = ?
      AND academic_years.status IN ('draft', 'in_review', 'published')
    ORDER BY
      CASE academic_years.status
        WHEN 'published' THEN 1
        WHEN 'in_review' THEN 2
        WHEN 'draft' THEN 3
        ELSE 99
      END ASC,
      academic_years.start_date DESC,
      academic_years.id DESC,
      academic_levels.level_order ASC,
      academic_config_groups.name ASC,
      academic_catalog_subjects.name ASC,
      academic_teacher_assignments.id ASC
  `,
    [teacherId]
  );
}

async function listActiveAcademicConfigEnrollmentsByYear(academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_student_enrollments.group_id,
      academic_student_enrollments.student_id
    FROM academic_student_enrollments
    WHERE academic_student_enrollments.academic_year_id = ?
      AND academic_student_enrollments.enrollment_status = 'active'
    ORDER BY academic_student_enrollments.group_id ASC, academic_student_enrollments.student_id ASC
  `,
    [academicYearId]
  );
}

async function listTeacherAcademicConfigScheduleByYear(teacherId, academicYearId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      academic_timetable_sessions.id AS config_session_id,
      academic_timetable_sessions.day_of_week,
      academic_time_slots.start_time,
      academic_time_slots.end_time,
      academic_config_groups.name AS group_name,
      academic_levels.name AS level_name,
      academic_catalog_subjects.name AS subject_name,
      academic_classrooms.code AS classroom_code,
      academic_classrooms.name AS classroom_name
    FROM academic_timetable_sessions
    INNER JOIN academic_teacher_assignments ON academic_teacher_assignments.id = academic_timetable_sessions.teacher_assignment_id
    INNER JOIN academic_group_subjects ON academic_group_subjects.id = academic_timetable_sessions.group_subject_id
    INNER JOIN academic_config_groups ON academic_config_groups.id = academic_group_subjects.group_id
    INNER JOIN academic_levels ON academic_levels.id = academic_config_groups.level_id
    INNER JOIN academic_catalog_subjects ON academic_catalog_subjects.id = academic_group_subjects.subject_id
    INNER JOIN academic_time_slots ON academic_time_slots.id = academic_timetable_sessions.time_slot_id
    LEFT JOIN academic_classrooms ON academic_classrooms.id = academic_timetable_sessions.classroom_id
    WHERE academic_timetable_sessions.academic_year_id = ?
      AND academic_teacher_assignments.teacher_id = ?
    ORDER BY academic_timetable_sessions.day_of_week ASC, academic_time_slots.start_time ASC, academic_timetable_sessions.id ASC
  `,
    [academicYearId, teacherId]
  );
}

async function findAcademicGroupByLevelAndSection(levelName, sectionName) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, level_name, section_name, created_at, updated_at
    FROM academic_groups
    WHERE level_name = ? AND section_name = ?
    LIMIT 1
  `,
    [levelName, sectionName]
  );
}

async function createAcademicGroup(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_groups (level_name, section_name)
    VALUES (?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.levelName, data.sectionName]
  );

  return db.get(
    `
    SELECT id, level_name, section_name, created_at, updated_at
    FROM academic_groups
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function ensureAcademicGroup(data) {
  const existing = await findAcademicGroupByLevelAndSection(data.levelName, data.sectionName);

  if (existing) {
    return existing;
  }

  try {
    return await createAcademicGroup(data);
  } catch (error) {
    const message = String(error && error.message ? error.message : '').toLowerCase();
    if (message.includes('academic_groups_level_name_section_name_key')) {
      return findAcademicGroupByLevelAndSection(data.levelName, data.sectionName);
    }

    throw error;
  }
}

async function findAcademicSubjectByName(name) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, name, created_at, updated_at
    FROM academic_subjects
    WHERE LOWER(name) = LOWER(?)
    LIMIT 1
  `,
    [name]
  );
}

async function createAcademicSubject(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO academic_subjects (name)
    VALUES (?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.name]
  );

  return db.get(
    `
    SELECT id, name, created_at, updated_at
    FROM academic_subjects
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function ensureAcademicSubject(data) {
  const existing = await findAcademicSubjectByName(data.name);

  if (existing) {
    return existing;
  }

  try {
    return await createAcademicSubject(data);
  } catch (error) {
    const message = String(error && error.message ? error.message : '').toLowerCase();
    if (message.includes('academic_subjects_name_key')) {
      return findAcademicSubjectByName(data.name);
    }

    throw error;
  }
}

async function findTeachingAssignmentByTeacherGroupSubject(teacherId, groupId, subjectId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, teacher_id, group_id, subject_id, created_at, updated_at
    FROM teaching_assignments
    WHERE teacher_id = ? AND group_id = ? AND subject_id = ?
    LIMIT 1
  `,
    [teacherId, groupId, subjectId]
  );
}

async function createTeachingAssignment(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO teaching_assignments (teacher_id, group_id, subject_id)
    VALUES (?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.teacherId, data.groupId, data.subjectId]
  );

  return db.get(
    `
    SELECT id, teacher_id, group_id, subject_id, created_at, updated_at
    FROM teaching_assignments
    WHERE id = ?
    LIMIT 1
  `,
    [result.lastID]
  );
}

async function ensureTeachingAssignment(data) {
  const existing = await findTeachingAssignmentByTeacherGroupSubject(data.teacherId, data.groupId, data.subjectId);

  if (existing) {
    return existing;
  }

  try {
    return await createTeachingAssignment(data);
  } catch (error) {
    const message = String(error && error.message ? error.message : '').toLowerCase();
    if (message.includes('teaching_assignments_teacher_id_group_id_subject_id_key')) {
      return findTeachingAssignmentByTeacherGroupSubject(data.teacherId, data.groupId, data.subjectId);
    }

    throw error;
  }
}

async function replaceGroupStudents(groupId, studentIds = []) {
  const db = await getDb();

  await db.transaction(async (tx) => {
    await tx.run(
      `
      DELETE FROM group_students
      WHERE group_id = ?
    `,
      [groupId]
    );

    const uniqueStudentIds = [...new Set(studentIds.map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0))];

    for (const studentId of uniqueStudentIds) {
      await tx.run(
        `
        INSERT INTO group_students (group_id, student_id)
        VALUES (?, ?)
        ON CONFLICT(group_id, student_id) DO NOTHING
      `,
        [groupId, studentId]
      );
    }
  });
}

async function updateAttendanceSession(assignmentId, sessionId, data) {
  const db = await getDb();

  await db.transaction(async (transactionDb) => {
    await transactionDb.run(
      `
      UPDATE attendance_sessions
      SET session_date = ?, updated_at = CURRENT_TIMESTAMP
      WHERE assignment_id = ? AND id = ?
    `,
      [data.sessionDate, assignmentId, sessionId]
    );

    await transactionDb.run('DELETE FROM attendance_records WHERE session_id = ?', [sessionId]);

    for (const record of data.records) {
      await transactionDb.run(
        `
        INSERT INTO attendance_records (session_id, student_id, status, note)
        VALUES (?, ?, ?, ?)
      `,
        [sessionId, record.studentId, record.status, record.note || '']
      );
    }
  });

  return findAttendanceSessionById(assignmentId, sessionId);
}

module.exports = {
  findAcademicGroupByLevelAndSection,
  createAcademicGroup,
  ensureAcademicGroup,
  findAcademicSubjectByName,
  createAcademicSubject,
  ensureAcademicSubject,
  findTeachingAssignmentByTeacherGroupSubject,
  createTeachingAssignment,
  ensureTeachingAssignment,
  replaceGroupStudents,
  listTeacherGroups,
  listTeacherAssignmentsOverview,
  countTeacherUniqueStudents,
  listRecentTasksForTeacher,
  listRecentAttendanceSessionsForTeacher,
  listTeacherAssignmentsByGroup,
  findTeachingAssignmentForTeacher,
  listTeacherAcademicConfigAssignments,
  listActiveAcademicConfigEnrollmentsByYear,
  listTeacherAcademicConfigScheduleByYear,
  listStudentsByGroup,
  listCategoriesByAssignment,
  findCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
  listTasksByAssignment,
  findTaskById,
  createTask,
  updateTask,
  deleteTask,
  listGradesByAssignment,
  upsertGrade,
  deleteGrade,
  listAttendanceSessionsByAssignment,
  findAttendanceSessionById,
  listAttendanceRecordsBySession,
  listAttendanceRecordsByAssignment,
  createAttendanceSession,
  updateAttendanceSession,
};
