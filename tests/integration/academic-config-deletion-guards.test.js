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
  findEditableEnrollmentContext,
  cleanupEditableEnrollmentContext,
  wait,
} = require('../helpers/integration-helpers');

let server;
let baseUrl;
let pool;
let tempAdmin;
let deletionGuardContext;
let classroomGuardSessionId = null;
let classroomGuardClassroomId = null;
let enrollmentContext = null;
let createdDeletionGuardTeacherAssignmentId = null;
let createdDeletionGuardTimeSlotId = null;
let createdDeletionGuardClassroomId = null;
let createdDeletionGuardSessionId = null;

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Deletion Guards Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });

  const baseContextResult = await pool.query(
    `
      SELECT
        academic_timetable_sessions.academic_year_id AS "courseId",
        academic_timetable_sessions.group_subject_id AS "groupSubjectId",
        academic_timetable_sessions.teacher_assignment_id AS "teacherAssignmentId",
        academic_timetable_sessions.time_slot_id AS "timeSlotId"
      FROM academic_timetable_sessions
      WHERE academic_timetable_sessions.teacher_assignment_id IS NOT NULL
      ORDER BY academic_timetable_sessions.id ASC
      LIMIT 1
    `
  );

  if (!baseContextResult.rows[0]) {
    enrollmentContext = await findEditableEnrollmentContext(pool);

    const groupSubjectResult = await pool.query(
      `
        SELECT id AS "groupSubjectId"
        FROM academic_group_subjects
        WHERE academic_year_id = $1
          AND group_id = $2
        ORDER BY id ASC
        LIMIT 1
      `,
      [enrollmentContext.courseId, enrollmentContext.groupId]
    );

    if (!groupSubjectResult.rows[0]) {
      throw new Error('No se pudo preparar un grupo-asignatura temporal para el test de borrado protegido en Config. academica.');
    }

    const teacherAssignmentResult = await pool.query(
      `
        INSERT INTO academic_teacher_assignments (academic_year_id, group_subject_id, teacher_id, assignment_role)
        VALUES ($1, $2, $3, 'main')
        RETURNING id
      `,
      [enrollmentContext.courseId, groupSubjectResult.rows[0].groupSubjectId, tempAdmin.id]
    );
    createdDeletionGuardTeacherAssignmentId = teacherAssignmentResult.rows[0].id;

    const timeSlotResult = await pool.query(
      `
        INSERT INTO academic_time_slots (academic_year_id, label, slot_order, start_time, end_time, is_break)
        VALUES ($1, $2, $3, $4, $5, false)
        RETURNING id
      `,
      [enrollmentContext.courseId, `Franja ${adminUsername}`, 1, '08:00', '09:00']
    );
    createdDeletionGuardTimeSlotId = timeSlotResult.rows[0].id;

    const classroomResult = await pool.query(
      `
        INSERT INTO academic_classrooms (code, name, kind, capacity, is_active)
        VALUES ($1, $2, 'general', 30, true)
        RETURNING id
      `,
      [`AULA_${adminUsername}`.slice(0, 40), `Aula ${adminUsername}`]
    );
    createdDeletionGuardClassroomId = classroomResult.rows[0].id;

    const sessionResult = await pool.query(
      `
        INSERT INTO academic_timetable_sessions (
          academic_year_id,
          group_subject_id,
          teacher_assignment_id,
          day_of_week,
          time_slot_id,
          classroom_id,
          session_type,
          created_by
        )
        VALUES ($1, $2, $3, 1, $4, $5, 'lectiva', $6)
        RETURNING id
      `,
      [
        enrollmentContext.courseId,
        groupSubjectResult.rows[0].groupSubjectId,
        createdDeletionGuardTeacherAssignmentId,
        createdDeletionGuardTimeSlotId,
        createdDeletionGuardClassroomId,
        tempAdmin.id,
      ]
    );
    createdDeletionGuardSessionId = sessionResult.rows[0].id;

    deletionGuardContext = {
      courseId: enrollmentContext.courseId,
      groupSubjectId: groupSubjectResult.rows[0].groupSubjectId,
      teacherAssignmentId: createdDeletionGuardTeacherAssignmentId,
      timeSlotId: createdDeletionGuardTimeSlotId,
      classroomId: createdDeletionGuardClassroomId,
    };
  } else {
    deletionGuardContext = baseContextResult.rows[0];
  }

  const classroomSessionResult = await pool.query(
    `
      SELECT
        academic_timetable_sessions.id AS "sessionId",
        academic_timetable_sessions.classroom_id AS "classroomId"
      FROM academic_timetable_sessions
      WHERE academic_timetable_sessions.academic_year_id = $1
        AND academic_timetable_sessions.classroom_id IS NOT NULL
      ORDER BY academic_timetable_sessions.id ASC
      LIMIT 1
    `,
    [deletionGuardContext.courseId]
  );

  if (classroomSessionResult.rows[0]) {
    deletionGuardContext.classroomId = classroomSessionResult.rows[0].classroomId;
  } else {
    const classroomResult = await pool.query(
      `
        SELECT id
        FROM academic_classrooms
        WHERE is_active = true
        ORDER BY id ASC
        LIMIT 1
      `
    );

    if (!classroomResult.rows[0]) {
      throw new Error('No hay aulas disponibles para preparar el test de borrado protegido en Config. academica.');
    }

    const sessionToUpdateResult = await pool.query(
      `
        SELECT id
        FROM academic_timetable_sessions
        WHERE academic_year_id = $1
        ORDER BY id ASC
        LIMIT 1
      `,
      [deletionGuardContext.courseId]
    );

    if (!sessionToUpdateResult.rows[0]) {
      throw new Error('No hay sesiones de horario para preparar el bloqueo de borrado de aula en Config. academica.');
    }

    classroomGuardSessionId = sessionToUpdateResult.rows[0].id;
    classroomGuardClassroomId = classroomResult.rows[0].id;
    deletionGuardContext.classroomId = classroomGuardClassroomId;

    await pool.query(
      'UPDATE academic_timetable_sessions SET classroom_id = $1, updated_at = now() WHERE id = $2',
      [classroomGuardClassroomId, classroomGuardSessionId]
    );
  }

});

test.after(async () => {
  if (classroomGuardSessionId) {
    await pool.query(
      'UPDATE academic_timetable_sessions SET classroom_id = NULL, updated_at = now() WHERE id = $1',
      [classroomGuardSessionId]
    );
  }

  if (createdDeletionGuardSessionId) {
    await pool.query('DELETE FROM academic_timetable_sessions WHERE id = $1', [createdDeletionGuardSessionId]);
  }

  if (createdDeletionGuardTeacherAssignmentId) {
    await pool.query('DELETE FROM academic_teacher_assignments WHERE id = $1', [createdDeletionGuardTeacherAssignmentId]);
  }

  if (createdDeletionGuardTimeSlotId) {
    await pool.query('DELETE FROM academic_time_slots WHERE id = $1', [createdDeletionGuardTimeSlotId]);
  }

  if (createdDeletionGuardClassroomId) {
    await pool.query('DELETE FROM academic_classrooms WHERE id = $1', [createdDeletionGuardClassroomId]);
  }

  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  await cleanupEditableEnrollmentContext(pool, enrollmentContext);

  await shutdownTestEnvironment(server);
});

test('bloquea borrar recursos de config. academica cuando siguen en uso', async () => {
  const admin = new SessionClient(baseUrl);
  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const courseId = deletionGuardContext.courseId;
  const groupSubjectId = deletionGuardContext.groupSubjectId;
  const teacherAssignmentId = deletionGuardContext.teacherAssignmentId;
  const timeSlotId = deletionGuardContext.timeSlotId;
  const classroomId = deletionGuardContext.classroomId;

  const groupSubjectDeleteResponse = await admin.form(
    `/admin/config-academica/docencia/grupo-asignaturas/${groupSubjectId}/eliminar?section=group-subjects`,
    { academicYearId: courseId }
  );
  assert.equal(groupSubjectDeleteResponse.status, 302);
  assert.equal(groupSubjectDeleteResponse.headers.get('location'), `/admin/config-academica/docencia?courseId=${courseId}&section=group-subjects`);

  const groupSubjectExists = await pool.query('SELECT COUNT(*)::int AS total FROM academic_group_subjects WHERE id = $1', [groupSubjectId]);
  assert.equal(groupSubjectExists.rows[0].total, 1);

  const groupSubjectPage = await admin.request(`/admin/config-academica/docencia?courseId=${courseId}&section=group-subjects`);
  assert.equal(groupSubjectPage.status, 200);
  assert.match(await groupSubjectPage.text(), /no puedes eliminar la combinación grupo-asignatura porque sigue en uso/i);

  const teacherAssignmentDeleteResponse = await admin.form(
    `/admin/config-academica/docencia/asignaciones/${teacherAssignmentId}/eliminar?section=assignments`,
    { academicYearId: courseId }
  );
  assert.equal(teacherAssignmentDeleteResponse.status, 302);
  assert.equal(teacherAssignmentDeleteResponse.headers.get('location'), `/admin/config-academica/docencia?courseId=${courseId}&section=assignments`);

  const teacherAssignmentExists = await pool.query('SELECT COUNT(*)::int AS total FROM academic_teacher_assignments WHERE id = $1', [teacherAssignmentId]);
  assert.equal(teacherAssignmentExists.rows[0].total, 1);

  const teacherAssignmentsPage = await admin.request(`/admin/config-academica/docencia?courseId=${courseId}&section=assignments`);
  assert.equal(teacherAssignmentsPage.status, 200);
  assert.match(await teacherAssignmentsPage.text(), /no puedes eliminar la asignación docente porque sigue usada/i);

  const timeSlotDeleteResponse = await admin.form(
    `/admin/config-academica/horarios/franjas/${timeSlotId}/eliminar?section=slots`,
    { academicYearId: courseId }
  );
  assert.equal(timeSlotDeleteResponse.status, 302);
  assert.equal(timeSlotDeleteResponse.headers.get('location'), `/admin/config-academica/horarios?courseId=${courseId}&section=slots`);

  const timeSlotExists = await pool.query('SELECT COUNT(*)::int AS total FROM academic_time_slots WHERE id = $1', [timeSlotId]);
  assert.equal(timeSlotExists.rows[0].total, 1);

  const timeSlotsPage = await admin.request(`/admin/config-academica/horarios?courseId=${courseId}&section=slots`);
  assert.equal(timeSlotsPage.status, 200);
  assert.match(await timeSlotsPage.text(), /no puedes eliminar una franja que ya está usada/i);

  const classroomDeleteResponse = await admin.form(
    `/admin/config-academica/horarios/aulas/${classroomId}/eliminar?section=classrooms`,
    { academicYearId: courseId }
  );
  assert.equal(classroomDeleteResponse.status, 302);
  assert.equal(classroomDeleteResponse.headers.get('location'), `/admin/config-academica/horarios?courseId=${courseId}&section=classrooms`);

  const classroomExists = await pool.query('SELECT COUNT(*)::int AS total FROM academic_classrooms WHERE id = $1', [classroomId]);
  assert.equal(classroomExists.rows[0].total, 1);

  const classroomsPage = await admin.request(`/admin/config-academica/horarios?courseId=${courseId}&section=classrooms`);
  assert.equal(classroomsPage.status, 200);
  assert.match(await classroomsPage.text(), /no puedes eliminar un aula que ya está usada/i);
});
