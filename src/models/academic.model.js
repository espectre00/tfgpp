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
    VALUES (?, ?, ?)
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
    INSERT INTO evaluation_tasks (assignment_id, category_id, title, description, task_date, max_score, observations)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `,
    [assignmentId, data.categoryId, data.title, data.description, data.taskDate, data.maxScore, data.observations]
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
      title = ?,
      description = ?,
      task_date = ?,
      max_score = ?,
      observations = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE assignment_id = ? AND id = ?
  `,
    [data.categoryId, data.title, data.description, data.taskDate, data.maxScore, data.observations, assignmentId, taskId]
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

module.exports = {
  listTeacherGroups,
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
};
