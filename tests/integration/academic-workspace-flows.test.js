const test = require('node:test');
const assert = require('node:assert/strict');

require('../../src/config/env');

const {
  SessionClient,
  startTestServer,
  shutdownTestEnvironment,
  loginAs,
  createTempIdentity,
  createTempUser,
  deleteUser,
  wait,
} = require('../helpers/integration-helpers');

let server;
let baseUrl;
let pool;
let ownerTeacher;
let otherTeacher;
let academicGroup;
let academicSubject;
let assignment;
let students = [];

async function insertAcademicGroup(marker) {
  const result = await pool.query(
    `
      INSERT INTO academic_groups (level_name, section_name)
      VALUES ($1, $2)
      RETURNING id, level_name, section_name
    `,
    [`TEST ${marker}`, 'A']
  );

  return result.rows[0];
}

async function insertAcademicSubject(marker) {
  const result = await pool.query(
    `
      INSERT INTO academic_subjects (name)
      VALUES ($1)
      RETURNING id, name
    `,
    [`Materia Test ${marker}`]
  );

  return result.rows[0];
}

async function insertTeachingAssignment(teacherId, groupId, subjectId) {
  const result = await pool.query(
    `
      INSERT INTO teaching_assignments (teacher_id, group_id, subject_id)
      VALUES ($1, $2, $3)
      RETURNING id, teacher_id, group_id, subject_id
    `,
    [teacherId, groupId, subjectId]
  );

  return result.rows[0];
}

async function insertStudent(firstName, lastName) {
  const result = await pool.query(
    `
      INSERT INTO students (first_name, last_name)
      VALUES ($1, $2)
      RETURNING id, first_name, last_name
    `,
    [firstName, lastName]
  );

  return result.rows[0];
}

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const ownerUsername = createTempIdentity('profesor');
  ownerTeacher = await createTempUser(pool, {
    fullName: 'Profesor Workspace Tests',
    username: ownerUsername,
    email: `${ownerUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const otherUsername = createTempIdentity('profesor');
  otherTeacher = await createTempUser(pool, {
    fullName: 'Profesor Ajeno Workspace Tests',
    username: otherUsername,
    email: `${otherUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const marker = createTempIdentity('academico');
  academicGroup = await insertAcademicGroup(marker);
  academicSubject = await insertAcademicSubject(marker);
  assignment = await insertTeachingAssignment(ownerTeacher.id, academicGroup.id, academicSubject.id);

  const firstStudent = await insertStudent('Alba', `Prueba ${marker}`);
  const secondStudent = await insertStudent('Bruno', `Prueba ${marker}`);
  students = [firstStudent, secondStudent];

  await pool.query('INSERT INTO group_students (group_id, student_id) VALUES ($1, $2), ($1, $3)', [
    academicGroup.id,
    firstStudent.id,
    secondStudent.id,
  ]);
});

test.after(async () => {
  if (assignment) {
    await pool.query('DELETE FROM teaching_assignments WHERE id = $1', [assignment.id]);
  }

  if (academicSubject) {
    await pool.query('DELETE FROM academic_subjects WHERE id = $1', [academicSubject.id]);
  }

  if (academicGroup) {
    await pool.query('DELETE FROM academic_groups WHERE id = $1', [academicGroup.id]);
  }

  for (const student of students) {
    await pool.query('DELETE FROM students WHERE id = $1', [student.id]);
  }

  if (ownerTeacher) {
    await deleteUser(pool, ownerTeacher.id);
  }

  if (otherTeacher) {
    await deleteUser(pool, otherTeacher.id);
  }

  await shutdownTestEnvironment(server);
});

test('permite un flujo docente completo de tareas, nota rapida y asistencia', async () => {
  const owner = new SessionClient(baseUrl);
  const ownerLoginResponse = await loginAs(owner, ownerTeacher.username, 'Profesor1234!');
  assert.equal(ownerLoginResponse.status, 302);
  assert.equal(ownerLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const settingsResponse = await owner.request(`/academico/clases/${assignment.id}/configuracion`);
  assert.equal(settingsResponse.status, 200);
  const settingsHtml = await settingsResponse.text();
  assert.match(settingsHtml, /Modelo de evaluacion/);

  const categoriesResult = await pool.query(
    'SELECT id, name FROM evaluation_categories WHERE assignment_id = $1 ORDER BY id ASC',
    [assignment.id]
  );
  assert.ok(categoriesResult.rows.length >= 3);
  const examCategory = categoriesResult.rows.find((row) => row.name === 'Examenes') || categoriesResult.rows[0];
  assert.ok(examCategory);

  const updateCategoryResponse = await owner.form(`/academico/clases/${assignment.id}/categorias/${examCategory.id}`, {
    name: examCategory.name,
    weight: '100',
  });
  assert.equal(updateCategoryResponse.status, 302);
  assert.equal(updateCategoryResponse.headers.get('location'), `/academico/clases/${assignment.id}/configuracion`);

  const marker = createTempIdentity('actividad');
  const createTaskResponse = await owner.form(`/academico/clases/${assignment.id}/tareas`, {
    taskType: examCategory.id,
    title: `Control tema 1 ${marker}`,
    description: `Prueba escrita del tema inicial ${marker}`,
    taskDate: '2026-05-15',
    categoryId: examCategory.id,
    maxScore: '10',
    criteriaText: 'Identifica topologias\nConfigura switching basico',
    observations: 'Traer boligrafo azul',
  });
  assert.equal(createTaskResponse.status, 302);
  assert.equal(createTaskResponse.headers.get('location'), `/academico/clases/${assignment.id}/tareas`);

  const taskResult = await pool.query(
    'SELECT id, title, category_id, max_score, observations FROM evaluation_tasks WHERE assignment_id = $1 AND title = $2 LIMIT 1',
    [assignment.id, `Control tema 1 ${marker}`]
  );
  assert.equal(taskResult.rows.length, 1);
  assert.equal(taskResult.rows[0].category_id, examCategory.id);
  assert.equal(Number(taskResult.rows[0].max_score), 10);
  assert.match(taskResult.rows[0].observations, /\[\[CRITERIOS\]\]/);
  assert.match(taskResult.rows[0].observations, /Identifica topologias/);
  assert.match(taskResult.rows[0].observations, /\[\[OBSERVACIONES\]\]/);

  const tasksResponse = await owner.request(`/academico/clases/${assignment.id}/tareas`);
  assert.equal(tasksResponse.status, 200);
  const tasksHtml = await tasksResponse.text();
  assert.match(tasksHtml, new RegExp(`Control tema 1 ${marker}`));
  assert.match(tasksHtml, /Identifica topologias/);
  assert.match(tasksHtml, /Observaciones:/);

  const editTaskResponse = await owner.request(`/academico/clases/${assignment.id}/tareas/${taskResult.rows[0].id}/editar`);
  assert.equal(editTaskResponse.status, 200);
  const editTaskHtml = await editTaskResponse.text();
  assert.match(editTaskHtml, /Criterios evaluados/);
  assert.match(editTaskHtml, /Configura switching basico/);

  const singleGradeResponse = await owner.request(`/academico/clases/${assignment.id}/calificaciones/celda`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      studentId: students[0].id,
      taskId: taskResult.rows[0].id,
      score: '7.5',
    }),
  });
  assert.equal(singleGradeResponse.status, 200);
  const singleGradeBody = await singleGradeResponse.json();
  assert.equal(singleGradeBody.ok, true);
  assert.equal(singleGradeBody.displayAverage, '7.50');

  const gradeResult = await pool.query(
    'SELECT score FROM student_grades WHERE task_id = $1 AND student_id = $2 LIMIT 1',
    [taskResult.rows[0].id, students[0].id]
  );
  assert.equal(gradeResult.rows.length, 1);
  assert.equal(Number(gradeResult.rows[0].score), 7.5);

  const createAttendanceResponse = await owner.form(`/academico/clases/${assignment.id}/asistencia`, {
    sessionDate: '2026-05-16',
    [`status_${students[0].id}`]: 'present',
    [`note_${students[0].id}`]: 'Sin incidencias',
    [`status_${students[1].id}`]: 'late',
    [`note_${students[1].id}`]: 'Llego cinco minutos tarde',
  });
  assert.equal(createAttendanceResponse.status, 302);
  assert.equal(createAttendanceResponse.headers.get('location'), `/academico/clases/${assignment.id}/asistencia`);

  const attendanceSessionResult = await pool.query(
    'SELECT id, session_date FROM attendance_sessions WHERE assignment_id = $1 AND session_date = $2 LIMIT 1',
    [assignment.id, '2026-05-16']
  );
  assert.equal(attendanceSessionResult.rows.length, 1);

  const attendanceRecordsResult = await pool.query(
    `
      SELECT student_id, status, note
      FROM attendance_records
      WHERE session_id = $1
      ORDER BY student_id ASC
    `,
    [attendanceSessionResult.rows[0].id]
  );
  assert.equal(attendanceRecordsResult.rows.length, 2);
  assert.equal(attendanceRecordsResult.rows[0].status, 'present');
  assert.equal(attendanceRecordsResult.rows[1].status, 'late');

  const attendancePageResponse = await owner.request(`/academico/clases/${assignment.id}/asistencia`);
  assert.equal(attendancePageResponse.status, 200);
  const attendanceHtml = await attendancePageResponse.text();
  assert.match(attendanceHtml, /Historial de sesiones/);
  assert.match(attendanceHtml, /1 sesión/);
  assert.match(attendanceHtml, /Retrasos/);
  assert.match(attendanceHtml, /Exportar CSV/);

  const attendanceExportResponse = await owner.request(`/academico/clases/${assignment.id}/asistencia/exportar`);
  assert.equal(attendanceExportResponse.status, 200);
  assert.match(attendanceExportResponse.headers.get('content-type') || '', /text\/csv/i);
  assert.match(attendanceExportResponse.headers.get('content-disposition') || '', /asistencia-clase-/i);
  const attendanceCsv = (await attendanceExportResponse.text()).replace(/^\uFEFF/, '');
  assert.match(
    attendanceCsv,
    /Alumno,Grupo,Asignatura,Sesiones registradas,Presentes,Ausentes,Retrasos,Justificadas,Asistencia/
  );
  assert.match(attendanceCsv, /Alba Prueba/);
  assert.match(attendanceCsv, /Bruno Prueba/);
  assert.match(attendanceCsv, /50\.00%|100\.00%/);
});

test('bloquea el acceso de otro profesor a una clase ajena', async () => {
  const other = new SessionClient(baseUrl);
  const otherLoginResponse = await loginAs(other, otherTeacher.username, 'Profesor1234!');
  assert.equal(otherLoginResponse.status, 302);
  assert.equal(otherLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const forbiddenResponse = await other.request(`/academico/clases/${assignment.id}/resumen`);
  assert.equal(forbiddenResponse.status, 404);
  assert.match(await forbiddenResponse.text(), /Clase academica no encontrada/);
});
