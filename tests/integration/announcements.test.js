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
let tempObserver;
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

  const observerUsername = createTempIdentity('observador');
  tempObserver = await createTempUser(pool, {
    fullName: 'Observador Comunicados Tests',
    username: observerUsername,
    email: `${observerUsername}@centro.local`,
    password: 'Observador1234!',
    role: 'profesor',
  });

  await pool.query(
    `
    INSERT INTO announcement_reads (announcement_id, user_id, last_seen_version, last_read_at)
    SELECT announcements.id, $1, announcements.notification_version, CURRENT_TIMESTAMP
    FROM announcements
    ON CONFLICT (announcement_id, user_id)
    DO UPDATE
    SET
      last_seen_version = EXCLUDED.last_seen_version,
      last_read_at = EXCLUDED.last_read_at
  `,
    [tempObserver.id]
  );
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

  if (tempObserver) {
    await deleteUser(pool, tempObserver.id);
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

test('marca comunicados como nuevos por usuario y permite re-notificar una edicion', async () => {
  const teacher = new SessionClient(baseUrl);
  const teacherLoginResponse = await loginAs(teacher, tempTeacher.username, 'Profesor1234!');
  assert.equal(teacherLoginResponse.status, 302);
  assert.equal(teacherLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const observer = new SessionClient(baseUrl);
  const observerLoginResponse = await loginAs(observer, tempObserver.username, 'Observador1234!');
  assert.equal(observerLoginResponse.status, 302);
  assert.equal(observerLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const marker = createTempIdentity('comunicado_nuevo');
  const createResponse = await teacher.form('/comunicados', {
    title: `Comunicado ${marker}`,
    content: `Contenido suficiente para el comunicado ${marker}.`,
  });
  assert.equal(createResponse.status, 302);

  createdAnnouncementId = Number(createResponse.headers.get('location').split('/').pop());

  const teacherListResponse = await teacher.request(`/comunicados?search=${marker}`);
  assert.equal(teacherListResponse.status, 200);
  const teacherListHtml = await teacherListResponse.text();
  assert.doesNotMatch(teacherListHtml, /announcements-unread-chip/);

  const observerUnreadListResponse = await observer.request(`/comunicados?search=${marker}`);
  assert.equal(observerUnreadListResponse.status, 200);
  const observerUnreadListHtml = await observerUnreadListResponse.text();
  assert.match(observerUnreadListHtml, /data-sidebar-announcements-badge[^>]*>1</);
  assert.match(observerUnreadListHtml, /announcements-unread-chip-new">\s*Nuevo\s*</);

  const observerDetailResponse = await observer.request(`/comunicados/${createdAnnouncementId}`);
  assert.equal(observerDetailResponse.status, 200);

  const observerReadListResponse = await observer.request(`/comunicados?search=${marker}`);
  assert.equal(observerReadListResponse.status, 200);
  const observerReadListHtml = await observerReadListResponse.text();
  assert.doesNotMatch(observerReadListHtml, /data-sidebar-announcements-badge/);
  assert.doesNotMatch(observerReadListHtml, /announcements-unread-chip-new/);
  assert.doesNotMatch(observerReadListHtml, /announcements-unread-chip-updated/);

  const silentEditResponse = await teacher.form(`/comunicados/${createdAnnouncementId}`, {
    title: `Comunicado ${marker} actualizado`,
    content: `Contenido actualizado para ${marker} sin notificar la edicion.`,
  });
  assert.equal(silentEditResponse.status, 302);

  const observerSilentEditListResponse = await observer.request(`/comunicados?search=${marker}`);
  assert.equal(observerSilentEditListResponse.status, 200);
  const observerSilentEditListHtml = await observerSilentEditListResponse.text();
  assert.doesNotMatch(observerSilentEditListHtml, /announcements-unread-chip-updated/);
  assert.doesNotMatch(observerSilentEditListHtml, /data-sidebar-announcements-badge/);

  const notifiedEditResponse = await teacher.form(`/comunicados/${createdAnnouncementId}`, {
    title: `Comunicado ${marker} actualizado de nuevo`,
    content: `Contenido actualizado para ${marker} notificando la edicion.`,
    notifyEdit: '1',
  });
  assert.equal(notifiedEditResponse.status, 302);

  const versionResult = await pool.query('SELECT notification_version FROM announcements WHERE id = $1', [createdAnnouncementId]);
  assert.equal(versionResult.rows[0].notification_version, 2);

  const observerUpdatedListResponse = await observer.request(`/comunicados?search=${marker}`);
  assert.equal(observerUpdatedListResponse.status, 200);
  const observerUpdatedListHtml = await observerUpdatedListResponse.text();
  assert.match(observerUpdatedListHtml, /data-sidebar-announcements-badge[^>]*>1</);
  assert.match(observerUpdatedListHtml, /announcements-unread-chip-updated">\s*Actualizado\s*</);
});
