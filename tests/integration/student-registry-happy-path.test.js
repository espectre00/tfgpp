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
let tempSecretary;
let enrollmentContext;
const createdStudentIds = new Set();
const createdStudentLastNames = new Set();

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;
  enrollmentContext = await findEditableEnrollmentContext(pool);

  const secretaryUsername = createTempIdentity('secretaria');
  tempSecretary = await createTempUser(pool, {
    fullName: 'Secretaria RegAlumnos Tests',
    username: secretaryUsername,
    email: `${secretaryUsername}@centro.local`,
    password: 'Secretaria1234!',
    role: 'secretaria',
  });
});

test.after(async () => {
  for (const studentId of createdStudentIds) {
    await pool.query('DELETE FROM students WHERE id = $1', [studentId]);
  }

  for (const lastName of createdStudentLastNames) {
    await pool.query('DELETE FROM students WHERE last_name = $1', [lastName]);
  }

  if (tempSecretary) {
    await deleteUser(pool, tempSecretary.id);
  }

  await cleanupEditableEnrollmentContext(pool, enrollmentContext);

  await shutdownTestEnvironment(server);
});

test('permite a secretaria crear, consultar, editar, dar de baja, archivar y reactivar un alumno en reg. alumnos', async () => {
  const secretary = new SessionClient(baseUrl);
  const loginResponse = await loginAs(secretary, tempSecretary.username, 'Secretaria1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const marker = createTempIdentity('alumno');
  let currentLastName = `Prueba ${marker}`;
  createdStudentLastNames.add(currentLastName);

  const invalidInitialStatusResponse = await secretary.form('/reg-alumnos/alumnos', {
    firstName: 'Lucia',
    lastName: currentLastName,
    birthDate: '2010-05-14',
    documentId: `DOC-${marker}`.toUpperCase(),
    contactPhone: '600123123',
    contactEmail: `${marker}@familias.local`,
    notes: `Alta automatizada ${marker}`,
    academicYearId: enrollmentContext.courseId,
    groupId: enrollmentContext.groupId,
    enrollmentStatus: 'withdrawn',
    startDate: '2026-09-10',
  });
  assert.equal(invalidInitialStatusResponse.status, 422);
  assert.match(await invalidInitialStatusResponse.text(), /alta inicial del alumno solo puede registrarse como activa/i);

  const createResponse = await secretary.form('/reg-alumnos/alumnos', {
    firstName: 'Lucia',
    lastName: currentLastName,
    birthDate: '2010-05-14',
    documentId: `DOC-${marker}`.toUpperCase(),
    contactPhone: '600123123',
    contactEmail: `${marker}@familias.local`,
    notes: `Alta automatizada ${marker}`,
    academicYearId: enrollmentContext.courseId,
    groupId: enrollmentContext.groupId,
    enrollmentStatus: 'active',
    startDate: '2026-09-10',
  });
  assert.equal(createResponse.status, 302);
  assert.equal(createResponse.headers.get('location'), `/reg-alumnos?courseId=${enrollmentContext.courseId}`);

  const createdResult = await pool.query(
    `
      SELECT
        students.id,
        students.first_name,
        students.last_name,
        students.is_archived,
        academic_student_enrollments.group_id,
        academic_student_enrollments.academic_year_id,
        academic_student_enrollments.enrollment_status
      FROM students
      INNER JOIN academic_student_enrollments ON academic_student_enrollments.student_id = students.id
      WHERE students.last_name = $1
      ORDER BY academic_student_enrollments.id DESC
      LIMIT 1
    `,
    [currentLastName]
  );
  assert.equal(createdResult.rows.length, 1);

  const createdStudentId = createdResult.rows[0].id;
  createdStudentIds.add(createdStudentId);
  assert.equal(createdResult.rows[0].academic_year_id, enrollmentContext.courseId);
  assert.equal(createdResult.rows[0].group_id, enrollmentContext.groupId);
  assert.equal(createdResult.rows[0].enrollment_status, 'active');
  assert.equal(createdResult.rows[0].is_archived, false);

  const blockedArchiveResponse = await secretary.form(`/reg-alumnos/alumnos/${createdStudentId}/archivar`, {
    courseId: enrollmentContext.courseId,
  });
  assert.equal(blockedArchiveResponse.status, 302);
  assert.equal(blockedArchiveResponse.headers.get('location'), `/reg-alumnos?courseId=${enrollmentContext.courseId}`);

  const blockedArchiveResult = await pool.query('SELECT is_archived FROM students WHERE id = $1', [createdStudentId]);
  assert.equal(blockedArchiveResult.rows[0].is_archived, false);

  const detailResponse = await secretary.request(
    `/reg-alumnos/alumnos/${createdStudentId}?courseId=${enrollmentContext.courseId}`
  );
  assert.equal(detailResponse.status, 200);
  const detailHtml = await detailResponse.text();
  assert.match(detailHtml, /Lucia/);
  assert.match(detailHtml, /Imprimir ficha/);

  const printResponse = await secretary.request(
    `/reg-alumnos/alumnos/${createdStudentId}/imprimir?courseId=${enrollmentContext.courseId}`
  );
  assert.equal(printResponse.status, 200);
  const printHtml = await printResponse.text();
  assert.match(printHtml, /Ficha de alumno imprimible/);
  assert.match(printHtml, /Imprimir \/ Guardar PDF/);
  assert.match(printHtml, /Resumen documental de la ficha personal/);

  const updateResponse = await secretary.form(`/reg-alumnos/alumnos/${createdStudentId}?courseId=${enrollmentContext.courseId}`, {
    firstName: 'Lucia Maria',
    lastName: `Prueba ${marker} Actualizada`,
    birthDate: '2010-05-14',
    documentId: `DOC-${marker}`.toUpperCase(),
    contactPhone: '699000111',
    contactEmail: `${marker}.actualizado@familias.local`,
    notes: `Ficha actualizada ${marker}`,
    courseId: enrollmentContext.courseId,
  });
  assert.equal(updateResponse.status, 302);
  assert.equal(updateResponse.headers.get('location'), `/reg-alumnos/alumnos/${createdStudentId}?courseId=${enrollmentContext.courseId}`);

  const updatedResult = await pool.query(
    'SELECT first_name, last_name FROM students WHERE id = $1',
    [createdStudentId]
  );
  assert.equal(updatedResult.rows[0].first_name, 'Lucia Maria');
  assert.match(updatedResult.rows[0].last_name, /Actualizada/);
  createdStudentLastNames.delete(currentLastName);
  currentLastName = updatedResult.rows[0].last_name;
  createdStudentLastNames.add(currentLastName);

  const exportResponse = await secretary.request(
    `/reg-alumnos/exportar?courseId=${enrollmentContext.courseId}&search=${encodeURIComponent(currentLastName)}`
  );
  assert.equal(exportResponse.status, 200);
  assert.match(exportResponse.headers.get('content-type') || '', /text\/csv/i);
  assert.match(exportResponse.headers.get('content-disposition') || '', /reg-alumnos-curso-/i);
  const exportCsv = (await exportResponse.text()).replace(/^\uFEFF/, '');
  assert.match(exportCsv, /Alumno,Documento,Telefono,Email,Curso,Clase \/ Grupo,Estado matricula,Estado ficha,Fecha inicio,Fecha fin/);
  assert.match(exportCsv, /Lucia Maria/);
  assert.match(exportCsv, /Actualizada/);
  assert.match(exportCsv, /Activa/);
  assert.match(exportCsv, /Operativa/);

  const invalidWithdrawResponse = await secretary.form('/reg-alumnos/matriculas', {
    academicYearId: enrollmentContext.courseId,
    studentId: createdStudentId,
    groupId: enrollmentContext.groupId,
    enrollmentStatus: 'withdrawn',
    startDate: '2026-09-01',
    endDate: '2026-09-01',
    returnToStudent: '1',
    registryGroupId: '',
  });
  assert.equal(invalidWithdrawResponse.status, 422);
  assert.match(await invalidWithdrawResponse.text(), /no puede ser anterior al inicio de la matrícula activa/i);

  const withdrawResponse = await secretary.form('/reg-alumnos/matriculas', {
    academicYearId: enrollmentContext.courseId,
    studentId: createdStudentId,
    groupId: enrollmentContext.groupId,
    enrollmentStatus: 'withdrawn',
    startDate: '2026-10-01',
    endDate: '2026-10-01',
    returnToStudent: '1',
    registryGroupId: '',
  });
  assert.equal(withdrawResponse.status, 302);
  assert.equal(
    withdrawResponse.headers.get('location'),
    `/reg-alumnos/alumnos/${createdStudentId}?courseId=${enrollmentContext.courseId}`
  );

  const archiveResponse = await secretary.form(`/reg-alumnos/alumnos/${createdStudentId}/archivar`, {
    courseId: enrollmentContext.courseId,
    returnToStudent: '1',
  });
  assert.equal(archiveResponse.status, 302);
  assert.equal(
    archiveResponse.headers.get('location'),
    `/reg-alumnos/alumnos/${createdStudentId}?courseId=${enrollmentContext.courseId}`
  );

  const archivedDetailResponse = await secretary.request(
    `/reg-alumnos/alumnos/${createdStudentId}?courseId=${enrollmentContext.courseId}`
  );
  assert.equal(archivedDetailResponse.status, 200);
  const archivedDetailHtml = await archivedDetailResponse.text();
  assert.match(archivedDetailHtml, /Ficha archivada en modo solo lectura/);
  assert.match(archivedDetailHtml, /Reactivar ficha/);

  const archivedResult = await pool.query(
    'SELECT is_archived, archived_at IS NOT NULL AS archived_at_present FROM students WHERE id = $1',
    [createdStudentId]
  );
  assert.equal(archivedResult.rows[0].is_archived, true);
  assert.equal(archivedResult.rows[0].archived_at_present, true);

  const blockedEditResponse = await secretary.form(`/reg-alumnos/alumnos/${createdStudentId}?courseId=${enrollmentContext.courseId}`, {
    firstName: 'Lucia Bloqueada',
    lastName: currentLastName,
    birthDate: '2010-05-14',
    documentId: `DOC-${marker}`.toUpperCase(),
    contactPhone: '699000111',
    contactEmail: `${marker}.actualizado@familias.local`,
    notes: `Ficha actualizada ${marker}`,
    courseId: enrollmentContext.courseId,
  });
  assert.equal(blockedEditResponse.status, 422);
  assert.match(await blockedEditResponse.text(), /Ficha archivada en modo solo lectura/);

  const blockedMovementResponse = await secretary.form('/reg-alumnos/matriculas', {
    academicYearId: enrollmentContext.courseId,
    studentId: createdStudentId,
    groupId: enrollmentContext.groupId,
    enrollmentStatus: 'active',
    startDate: '2026-10-10',
    returnToStudent: '1',
    registryGroupId: '',
  });
  assert.equal(blockedMovementResponse.status, 422);
  assert.match(await blockedMovementResponse.text(), /Ficha archivada en modo solo lectura/);

  const defaultListResponse = await secretary.request(`/reg-alumnos?courseId=${enrollmentContext.courseId}`);
  assert.equal(defaultListResponse.status, 200);
  assert.doesNotMatch(await defaultListResponse.text(), new RegExp(currentLastName));

  const archivedListResponse = await secretary.request(
    `/reg-alumnos?courseId=${enrollmentContext.courseId}&archiveVisibility=archivadas`
  );
  assert.equal(archivedListResponse.status, 200);
  const archivedListHtml = await archivedListResponse.text();
  assert.match(archivedListHtml, new RegExp(currentLastName));
  assert.match(archivedListHtml, /Ficha archivada/);
  assert.match(archivedListHtml, /Movimiento reciente/);

  const reactivationResponse = await secretary.form(`/reg-alumnos/alumnos/${createdStudentId}/reactivar`, {
    courseId: enrollmentContext.courseId,
    returnToStudent: '1',
  });
  assert.equal(reactivationResponse.status, 302);
  assert.equal(
    reactivationResponse.headers.get('location'),
    `/reg-alumnos/alumnos/${createdStudentId}?courseId=${enrollmentContext.courseId}`
  );

  const reactivatedResult = await pool.query('SELECT is_archived FROM students WHERE id = $1', [createdStudentId]);
  assert.equal(reactivatedResult.rows[0].is_archived, false);

  const reactivatedListResponse = await secretary.request(`/reg-alumnos?courseId=${enrollmentContext.courseId}`);
  assert.equal(reactivatedListResponse.status, 200);
  const reactivatedListHtml = await reactivatedListResponse.text();
  assert.match(reactivatedListHtml, new RegExp(currentLastName));
  assert.match(reactivatedListHtml, /Ficha operativa/);
  assert.match(reactivatedListHtml, /Movimiento reciente/);
});
