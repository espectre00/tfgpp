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
let adminUser;
let teacherUser;
const createdPersonalEventIds = new Set();
const createdGeneralEventIds = new Set();

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('admin');
  adminUser = await createTempUser(pool, {
    fullName: 'Admin Calendario Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });

  const teacherUsername = createTempIdentity('profesor');
  teacherUser = await createTempUser(pool, {
    fullName: 'Profesor Calendario Tests',
    username: teacherUsername,
    email: `${teacherUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });
});

test.after(async () => {
  for (const eventId of createdPersonalEventIds) {
    await pool.query('DELETE FROM personal_events WHERE id = $1', [eventId]);
  }

  for (const eventId of createdGeneralEventIds) {
    await pool.query('DELETE FROM general_events WHERE id = $1', [eventId]);
  }

  if (adminUser) {
    await deleteUser(pool, adminUser.id);
  }

  if (teacherUser) {
    await deleteUser(pool, teacherUser.id);
  }

  await shutdownTestEnvironment(server);
});

test('la creacion rapida de agenda respeta permisos y guarda eventos personales y globales', async () => {
  const admin = new SessionClient(baseUrl);
  const teacher = new SessionClient(baseUrl);

  const adminLoginResponse = await loginAs(admin, adminUser.username, 'Admin1234!');
  assert.equal(adminLoginResponse.status, 302);
  assert.equal(adminLoginResponse.headers.get('location'), '/dashboard');

  const teacherLoginResponse = await loginAs(teacher, teacherUser.username, 'Profesor1234!');
  assert.equal(teacherLoginResponse.status, 302);
  assert.equal(teacherLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const marker = createTempIdentity('agenda');

  const personalCreateResponse = await teacher.request('/calendario/agenda/quick-create', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      title: `Evento personal ${marker}`,
      description: `Preparar material del aula ${marker}`,
      eventDate: '2026-05-12',
      startTime: '09:00',
      endTime: '10:00',
      scope: 'personal',
      category: 'Organizacion',
    }),
  });
  assert.equal(personalCreateResponse.status, 201);
  const personalCreateBody = await personalCreateResponse.json();
  assert.equal(personalCreateBody.ok, true);
  assert.equal(personalCreateBody.event.extendedProps.source, 'personal');

  const personalEventResult = await pool.query(
    'SELECT id, user_id, title, category FROM personal_events WHERE title = $1 LIMIT 1',
    [`Evento personal ${marker}`]
  );
  assert.equal(personalEventResult.rows.length, 1);
  createdPersonalEventIds.add(personalEventResult.rows[0].id);
  assert.equal(personalEventResult.rows[0].user_id, teacherUser.id);
  assert.equal(personalEventResult.rows[0].category, 'Organizacion');

  const blockedGlobalCreateResponse = await teacher.request('/calendario/agenda/quick-create', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      title: `Evento global bloqueado ${marker}`,
      description: `No deberia crearse ${marker}`,
      eventDate: '2026-05-12',
      startTime: '11:00',
      endTime: '12:00',
      scope: 'global',
      eventType: 'reunion',
      location: 'Sala 1',
    }),
  });
  assert.equal(blockedGlobalCreateResponse.status, 403);
  const blockedGlobalBody = await blockedGlobalCreateResponse.json();
  assert.equal(blockedGlobalBody.ok, false);
  assert.match(blockedGlobalBody.message, /No tienes permisos/);

  const blockedGlobalResult = await pool.query('SELECT COUNT(*)::int AS total FROM general_events WHERE title = $1', [
    `Evento global bloqueado ${marker}`,
  ]);
  assert.equal(blockedGlobalResult.rows[0].total, 0);

  const adminGlobalCreateResponse = await admin.request('/calendario/agenda/quick-create', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      title: `Evento global ${marker}`,
      description: `Aviso global ${marker}`,
      eventDate: '2026-05-12',
      startTime: '12:30',
      endTime: '13:30',
      scope: 'global',
      eventType: 'guardia',
      location: 'Sala de profesores',
    }),
  });
  assert.equal(adminGlobalCreateResponse.status, 201);
  const adminGlobalCreateBody = await adminGlobalCreateResponse.json();
  assert.equal(adminGlobalCreateBody.ok, true);
  assert.equal(adminGlobalCreateBody.event.extendedProps.source, 'global');

  const generalEventResult = await pool.query(
    'SELECT id, created_by, title, event_type, location FROM general_events WHERE title = $1 LIMIT 1',
    [`Evento global ${marker}`]
  );
  assert.equal(generalEventResult.rows.length, 1);
  createdGeneralEventIds.add(generalEventResult.rows[0].id);
  assert.equal(generalEventResult.rows[0].created_by, adminUser.id);
  assert.equal(generalEventResult.rows[0].event_type, 'guardia');
  assert.equal(generalEventResult.rows[0].location, 'Sala de profesores');
});
