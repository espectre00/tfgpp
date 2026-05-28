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
let tempAdmin;
let tempCreatorTeacher;
let tempPeerTeacher;
let tempSecretary;
let tempAssignmentId = null;
let assignmentStudentId = null;
let tempGroupId = null;
let tempSubjectId = null;
let tempLegacyStudentId = null;
const createdPartIds = new Set();

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Partes Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });

  const creatorUsername = createTempIdentity('profesor');
  tempCreatorTeacher = await createTempUser(pool, {
    fullName: 'Profesor Creador Partes',
    username: creatorUsername,
    email: `${creatorUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const peerUsername = createTempIdentity('profesor');
  tempPeerTeacher = await createTempUser(pool, {
    fullName: 'Profesor Ajeno Partes',
    username: peerUsername,
    email: `${peerUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const secretaryUsername = createTempIdentity('secretaria');
  tempSecretary = await createTempUser(pool, {
    fullName: 'Secretaria Partes Tests',
    username: secretaryUsername,
    email: `${secretaryUsername}@centro.local`,
    password: 'Secretaria1234!',
    role: 'secretaria',
  });

  const marker = createTempIdentity('parte_ctx');

  const groupInsertResult = await pool.query(
    `
    INSERT INTO academic_groups (level_name, section_name)
    VALUES ($1, $2)
    RETURNING id
  `,
    ['TEST', marker]
  );
  tempGroupId = Number(groupInsertResult.rows[0].id);

  const subjectInsertResult = await pool.query(
    `
    INSERT INTO academic_subjects (name)
    VALUES ($1)
    RETURNING id
  `,
    [`Materia ${marker}`]
  );
  tempSubjectId = Number(subjectInsertResult.rows[0].id);

  const studentInsertResult = await pool.query(
    `
    INSERT INTO students (first_name, last_name)
    VALUES ($1, $2)
    RETURNING id
  `,
    ['Alumno', `Partes ${marker}`]
  );
  tempLegacyStudentId = Number(studentInsertResult.rows[0].id);
  assignmentStudentId = tempLegacyStudentId;

  await pool.query('INSERT INTO group_students (group_id, student_id) VALUES ($1, $2)', [tempGroupId, tempLegacyStudentId]);

  const assignmentInsertResult = await pool.query(
    `
    INSERT INTO teaching_assignments (teacher_id, group_id, subject_id)
    VALUES ($1, $2, $3)
    RETURNING id
  `,
    [tempCreatorTeacher.id, tempGroupId, tempSubjectId]
  );

  tempAssignmentId = Number(assignmentInsertResult.rows[0].id);
});

test.after(async () => {
  for (const partId of createdPartIds) {
    await pool.query('DELETE FROM part_history WHERE part_id = $1', [partId]);
    await pool.query('DELETE FROM parts WHERE id = $1', [partId]);
  }

  if (tempAssignmentId) {
    await pool.query('DELETE FROM teaching_assignments WHERE id = $1', [tempAssignmentId]);
  }

  if (tempGroupId && tempLegacyStudentId) {
    await pool.query('DELETE FROM group_students WHERE group_id = $1 AND student_id = $2', [tempGroupId, tempLegacyStudentId]);
  }

  if (tempLegacyStudentId) {
    await pool.query('DELETE FROM students WHERE id = $1', [tempLegacyStudentId]);
  }

  if (tempSubjectId) {
    await pool.query('DELETE FROM academic_subjects WHERE id = $1', [tempSubjectId]);
  }

  if (tempGroupId) {
    await pool.query('DELETE FROM academic_groups WHERE id = $1', [tempGroupId]);
  }

  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  if (tempCreatorTeacher) {
    await deleteUser(pool, tempCreatorTeacher.id);
  }

  if (tempPeerTeacher) {
    await deleteUser(pool, tempPeerTeacher.id);
  }

  if (tempSecretary) {
    await deleteUser(pool, tempSecretary.id);
  }

  await shutdownTestEnvironment(server);
});

test('muestra el acceso a partes desde la ficha de alumno en academico', async () => {
  const seededTeacher = new SessionClient(baseUrl);

  const loginResponse = await loginAs(seededTeacher, tempCreatorTeacher.username, 'Profesor1234!');
  assert.equal(loginResponse.status, 302);
  await wait(100);

  const academicStudentResponse = await seededTeacher.request(
    `/academico/asignaciones/${tempAssignmentId}/alumnado/${assignmentStudentId}`
  );
  assert.equal(academicStudentResponse.status, 200);
  const academicStudentHtml = await academicStudentResponse.text();
  assert.match(
    academicStudentHtml,
    new RegExp(`/partes/nuevo\\?studentId=${assignmentStudentId}&classId=${tempAssignmentId}`)
  );
});

test('crea partes, restringe visibilidad y permite tramitacion a secretaria', async () => {
  const admin = new SessionClient(baseUrl);
  const creator = new SessionClient(baseUrl);
  const peer = new SessionClient(baseUrl);
  const secretary = new SessionClient(baseUrl);

  assert.equal((await loginAs(admin, tempAdmin.username, 'Admin1234!')).status, 302);
  assert.equal((await loginAs(creator, tempCreatorTeacher.username, 'Profesor1234!')).status, 302);
  assert.equal((await loginAs(peer, tempPeerTeacher.username, 'Profesor1234!')).status, 302);
  assert.equal((await loginAs(secretary, tempSecretary.username, 'Secretaria1234!')).status, 302);
  await wait(100);

  const newPartPageResponse = await creator.request(`/partes/nuevo?studentId=${assignmentStudentId}&classId=${tempAssignmentId}`);
  assert.equal(newPartPageResponse.status, 200);

  const marker = createTempIdentity('parte');
  const createResponse = await creator.form('/partes', {
    studentId: assignmentStudentId,
    assignmentId: tempAssignmentId,
    incidentDate: '2026-04-24',
    partType: 'conducta',
    title: `Parte disciplinario ${marker}`,
    description: `Se registran interrupciones continuadas y desobediencia a las instrucciones dadas ${marker}.`,
    measuresTaken: `Se realiza aviso verbal, cambio de asiento y anotacion en clase ${marker}.`,
  });
  assert.equal(createResponse.status, 302);

  const location = createResponse.headers.get('location');
  assert.match(location, /^\/partes\/\d+$/);
  const partId = Number(location.split('/').pop());
  createdPartIds.add(partId);

  const createdPartResult = await pool.query(
    'SELECT created_by, student_id, assignment_id, status FROM parts WHERE id = $1',
    [partId]
  );
  assert.equal(createdPartResult.rows[0].created_by, tempCreatorTeacher.id);
  assert.equal(createdPartResult.rows[0].student_id, assignmentStudentId);
  assert.equal(createdPartResult.rows[0].assignment_id, tempAssignmentId);
  assert.equal(createdPartResult.rows[0].status, 'pendiente');

  const peerListResponse = await peer.request('/partes');
  assert.equal(peerListResponse.status, 200);
  const peerListHtml = await peerListResponse.text();
  assert.doesNotMatch(peerListHtml, new RegExp(marker));

  const peerDetailResponse = await peer.request(`/partes/${partId}`);
  assert.equal(peerDetailResponse.status, 404);

  const blockedTeacherStatusResponse = await creator.form(`/partes/${partId}/estado`, {
    status: 'revisado',
  });
  assert.equal(blockedTeacherStatusResponse.status, 302);
  assert.equal(blockedTeacherStatusResponse.headers.get('location'), `/partes/${partId}`);

  const secretaryListResponse = await secretary.request('/partes');
  assert.equal(secretaryListResponse.status, 200);
  const secretaryListHtml = await secretaryListResponse.text();
  assert.match(secretaryListHtml, new RegExp(marker));

  const notificationsBeforeResponse = await secretary.request('/dashboard/notificaciones', {
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
  });
  assert.equal(notificationsBeforeResponse.status, 200);
  const notificationsBefore = await notificationsBeforeResponse.json();
  assert.equal(notificationsBefore.ok, true);
  assert.equal(typeof notificationsBefore.notifications.pendingPartsCount, 'number');
  assert.ok(
    notificationsBefore.notifications.pendingParts.some((part) => Number(part.id) === partId || String(part.title).includes(marker))
  );

  const blockedSecretaryEditResponse = await secretary.request(`/partes/${partId}/editar`);
  assert.equal(blockedSecretaryEditResponse.status, 302);
  assert.equal(blockedSecretaryEditResponse.headers.get('location'), `/partes/${partId}`);

  const reviewedResponse = await secretary.form(`/partes/${partId}/estado`, {
    status: 'revisado',
  });
  assert.equal(reviewedResponse.status, 302);
  assert.equal(reviewedResponse.headers.get('location'), `/partes/${partId}`);

  const reviewedPartResult = await pool.query('SELECT status FROM parts WHERE id = $1', [partId]);
  assert.equal(reviewedPartResult.rows[0].status, 'revisado');

  const blockedCreatorEditResponse = await creator.form(`/partes/${partId}`, {
    studentId: assignmentStudentId,
    assignmentId: tempAssignmentId,
    incidentDate: '2026-04-24',
    partType: 'conducta',
    title: `Intento bloqueado ${marker}`,
    description: `Este cambio no deberia aplicarse ${marker}.`,
    measuresTaken: `Medidas reescritas ${marker}.`,
  });
  assert.equal(blockedCreatorEditResponse.status, 302);
  assert.equal(blockedCreatorEditResponse.headers.get('location'), `/partes/${partId}`);

  const unchangedPartResult = await pool.query('SELECT title FROM parts WHERE id = $1', [partId]);
  assert.match(unchangedPartResult.rows[0].title, new RegExp(marker));
  assert.doesNotMatch(unchangedPartResult.rows[0].title, /Intento bloqueado/);

  const closedResponse = await secretary.form(`/partes/${partId}/estado`, {
    status: 'cerrado',
  });
  assert.equal(closedResponse.status, 302);
  assert.equal(closedResponse.headers.get('location'), `/partes/${partId}`);

  const historyResult = await pool.query(
    'SELECT action_key, actor_user_id, to_status FROM part_history WHERE part_id = $1 ORDER BY id ASC',
    [partId]
  );
  assert.deepEqual(
    historyResult.rows.map((row) => row.action_key),
    ['created', 'status_changed', 'status_changed']
  );
  assert.equal(historyResult.rows[0].actor_user_id, tempCreatorTeacher.id);
  assert.equal(historyResult.rows[1].actor_user_id, tempSecretary.id);
  assert.equal(historyResult.rows[2].to_status, 'cerrado');

  const notificationsAfterResponse = await secretary.request('/dashboard/notificaciones', {
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
  });
  assert.equal(notificationsAfterResponse.status, 200);
  const notificationsAfter = await notificationsAfterResponse.json();
  assert.equal(notificationsAfter.ok, true);
  assert.ok(
    notificationsAfter.notifications.pendingParts.every((part) => Number(part.id) !== partId)
  );
});
