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
  listTeacherGroups,
  listTeacherAssignmentsOverview,
  countTeacherUniqueStudents,
  listRecentTasksForTeacher,
  listRecentAttendanceSessionsForTeacher,
  listTeacherAssignmentsByGroup,
  findTeachingAssignmentForTeacher,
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
