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
let tempTeacher;
let createdAnnouncementId = null;

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Comunicados Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });

  const teacherUsername = createTempIdentity('profesor');
  tempTeacher = await createTempUser(pool, {
    fullName: 'Profesor Comunicados Tests',
    username: teacherUsername,
    email: `${teacherUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });
});

test.after(async () => {
  if (createdAnnouncementId) {
    await pool.query('DELETE FROM announcements WHERE id = $1', [createdAnnouncementId]);
  }

  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  if (tempTeacher) {
    await deleteUser(pool, tempTeacher.id);
  }

  await shutdownTestEnvironment(server);
});

test('permite crear, consultar, editar y borrar un comunicado con los permisos esperados', async () => {
  const teacher = new SessionClient(baseUrl);
  const teacherLoginResponse = await loginAs(teacher, tempTeacher.username, 'Profesor1234!');
  assert.equal(teacherLoginResponse.status, 302);
  assert.equal(teacherLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const marker = createTempIdentity('comunicado');
  const createResponse = await teacher.form('/comunicados', {
    title: `Comunicado ${marker}`,
    content: `Contenido suficiente para el comunicado ${marker}.`,
  });
  assert.equal(createResponse.status, 302);

  const location = createResponse.headers.get('location');
  assert.match(location, /^\/comunicados\/\d+$/);
  createdAnnouncementId = Number(location.split('/').pop());

  const detailResponse = await teacher.request(`/comunicados/${createdAnnouncementId}`);
  assert.equal(detailResponse.status, 200);
  assert.match(await detailResponse.text(), new RegExp(marker));

  const updateResponse = await teacher.form(`/comunicados/${createdAnnouncementId}`, {
    title: `Comunicado ${marker} actualizado`,
    content: `Contenido actualizado para ${marker} con suficiente longitud.`,
  });
  assert.equal(updateResponse.status, 302);
  assert.equal(updateResponse.headers.get('location'), `/comunicados/${createdAnnouncementId}`);

  const announcementResult = await pool.query(
    'SELECT title, content, author_id FROM announcements WHERE id = $1',
    [createdAnnouncementId]
  );
  assert.equal(announcementResult.rows[0].author_id, tempTeacher.id);
  assert.match(announcementResult.rows[0].title, /actualizado/);
  assert.match(announcementResult.rows[0].content, /Contenido actualizado/);

  const admin = new SessionClient(baseUrl);
  const adminLoginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(adminLoginResponse.status, 302);
  assert.equal(adminLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const deleteResponse = await admin.form(`/comunicados/${createdAnnouncementId}/eliminar`, {});
  assert.equal(deleteResponse.status, 302);
  assert.equal(deleteResponse.headers.get('location'), '/comunicados');

  const deletedResult = await pool.query('SELECT COUNT(*)::int AS total FROM announcements WHERE id = $1', [
    createdAnnouncementId,
  ]);
  assert.equal(deletedResult.rows[0].total, 0);
  createdAnnouncementId = null;
});
