const test = require('node:test');
const assert = require('node:assert/strict');

require('../../src/config/env');

const {
  SessionClient,
  startTestServer,
  shutdownTestEnvironment,
  loginAs,
  createTempUser,
  deleteUser,
  createTempIdentity,
  wait,
} = require('../helpers/integration-helpers');

let server;
let baseUrl;
let pool;
let tempAdmin;
let tempTeacher;
let tempSecretary;

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Temporal Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });

  const teacherUsername = createTempIdentity('profesor');
  tempTeacher = await createTempUser(pool, {
    fullName: 'Profesor Temporal Tests',
    username: teacherUsername,
    email: `${teacherUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const tempUsername = createTempIdentity('secretaria');
  tempSecretary = await createTempUser(pool, {
    fullName: 'Secretaria Temporal Tests',
    username: tempUsername,
    email: `${tempUsername}@centro.local`,
    password: 'Secretaria1234!',
    role: 'secretaria',
  });
});

test.after(async () => {
  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  if (tempTeacher) {
    await deleteUser(pool, tempTeacher.id);
  }

  if (tempSecretary) {
    await deleteUser(pool, tempSecretary.id);
  }

  await shutdownTestEnvironment(server);
});

test('redirecciona al login cuando no hay sesion en rutas privadas', async () => {
  const guest = new SessionClient(baseUrl);

  const dashboardResponse = await guest.request('/dashboard');
  assert.equal(dashboardResponse.status, 302);
  assert.equal(dashboardResponse.headers.get('location'), '/login');

  const incidentsResponse = await guest.request('/incidencias');
  assert.equal(incidentsResponse.status, 302);
  assert.equal(incidentsResponse.headers.get('location'), '/login');
});

test('admin accede a usuarios tras autenticarse', async () => {
  const admin = new SessionClient(baseUrl);

  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const usersResponse = await admin.request('/usuarios');
  assert.equal(usersResponse.status, 200);
});

test('profesor queda bloqueado fuera de usuarios y reg. alumnos', async () => {
  const teacher = new SessionClient(baseUrl);

  const loginResponse = await loginAs(teacher, tempTeacher.username, 'Profesor1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const usersResponse = await teacher.request('/usuarios');
  assert.equal(usersResponse.status, 302);
  assert.equal(usersResponse.headers.get('location'), '/dashboard');

  const registryResponse = await teacher.request('/reg-alumnos');
  assert.equal(registryResponse.status, 302);
  assert.equal(registryResponse.headers.get('location'), '/dashboard');

  const partsResponse = await teacher.request('/partes');
  assert.equal(partsResponse.status, 200);
});

test('secretaria temporal accede a reg. alumnos pero no a usuarios ni academico', async () => {
  const secretary = new SessionClient(baseUrl);

  const loginResponse = await loginAs(secretary, tempSecretary.username, 'Secretaria1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const registryResponse = await secretary.request('/reg-alumnos');
  assert.equal(registryResponse.status, 200);

  const partsResponse = await secretary.request('/partes');
  assert.equal(partsResponse.status, 200);

  const usersResponse = await secretary.request('/usuarios');
  assert.equal(usersResponse.status, 302);
  assert.equal(usersResponse.headers.get('location'), '/dashboard');

  const academicResponse = await secretary.request('/academico');
  assert.equal(academicResponse.status, 302);
  assert.equal(academicResponse.headers.get('location'), '/dashboard');
});
