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
let tempTeacher;
let tempSecretary;
let enrollmentContext;

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;
  enrollmentContext = await findEditableEnrollmentContext(pool);

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Config Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });

  const teacherUsername = createTempIdentity('profesor');
  tempTeacher = await createTempUser(pool, {
    fullName: 'Profesor Config Tests',
    username: teacherUsername,
    email: `${teacherUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const secretaryUsername = createTempIdentity('secretaria');
  tempSecretary = await createTempUser(pool, {
    fullName: 'Secretaria Config Tests',
    username: secretaryUsername,
    email: `${secretaryUsername}@centro.local`,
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

  await cleanupEditableEnrollmentContext(pool, enrollmentContext);

  await shutdownTestEnvironment(server);
});

test('config. academica solo permite acceso a admin', async () => {
  const admin = new SessionClient(baseUrl);
  const adminLoginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(adminLoginResponse.status, 302);
  assert.equal(adminLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  for (const path of [
    '/admin/config-academica',
    '/admin/config-academica/cursos',
    `/admin/config-academica/estructura?courseId=${enrollmentContext.courseId}`,
  ]) {
    const response = await admin.request(path);
    assert.equal(response.status, 200);
  }

  const teacher = new SessionClient(baseUrl);
  const teacherLoginResponse = await loginAs(teacher, tempTeacher.username, 'Profesor1234!');
  assert.equal(teacherLoginResponse.status, 302);
  assert.equal(teacherLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  for (const path of ['/admin/config-academica', '/admin/config-academica/cursos']) {
    const response = await teacher.request(path);
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/dashboard');
  }

  const secretary = new SessionClient(baseUrl);
  const secretaryLoginResponse = await loginAs(secretary, tempSecretary.username, 'Secretaria1234!');
  assert.equal(secretaryLoginResponse.status, 302);
  assert.equal(secretaryLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  for (const path of ['/admin/config-academica', '/admin/config-academica/cursos']) {
    const response = await secretary.request(path);
    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/dashboard');
  }
});
