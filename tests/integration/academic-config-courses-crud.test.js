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
const createdCourseIds = new Set();
const createdCourseNames = new Set();

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Courses CRUD Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });
});

test.after(async () => {
  for (const courseId of createdCourseIds) {
    await pool.query('DELETE FROM academic_years WHERE id = $1', [courseId]);
  }

  for (const courseName of createdCourseNames) {
    await pool.query('DELETE FROM academic_years WHERE name = $1', [courseName]);
  }

  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  await shutdownTestEnvironment(server);
});

test('permite a admin crear, editar y eliminar un curso escolar en config. academica', async () => {
  const admin = new SessionClient(baseUrl);
  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const marker = createTempIdentity('curso');
  let currentCourseName = `Curso ${marker}`;
  createdCourseNames.add(currentCourseName);

  const createResponse = await admin.form('/admin/config-academica/cursos', {
    name: currentCourseName,
    startDate: '2027-09-01',
    endDate: '2028-06-30',
    status: 'draft',
    basedOnYearId: '',
  });
  assert.equal(createResponse.status, 302);
  assert.equal(createResponse.headers.get('location'), '/admin/config-academica/cursos');

  const createdResult = await pool.query(
    'SELECT id, name, start_date, end_date, status FROM academic_years WHERE name = $1 LIMIT 1',
    [currentCourseName]
  );
  assert.equal(createdResult.rows.length, 1);

  const courseId = createdResult.rows[0].id;
  createdCourseIds.add(courseId);
  assert.equal(createdResult.rows[0].status, 'draft');

  const editPageResponse = await admin.request(`/admin/config-academica/cursos?edit=${courseId}`);
  assert.equal(editPageResponse.status, 200);
  const editPageHtml = await editPageResponse.text();
  assert.match(editPageHtml, /Editar curso escolar/);
  assert.match(editPageHtml, new RegExp(currentCourseName));

  const updateResponse = await admin.form(`/admin/config-academica/cursos/${courseId}`, {
    name: `${currentCourseName} Actualizado`,
    startDate: '2027-09-10',
    endDate: '2028-06-20',
    basedOnYearId: '',
  });
  assert.equal(updateResponse.status, 302);
  assert.equal(updateResponse.headers.get('location'), '/admin/config-academica/cursos');

  const updatedResult = await pool.query(
    'SELECT name, start_date::text AS start_date_text, end_date::text AS end_date_text FROM academic_years WHERE id = $1',
    [courseId]
  );
  assert.equal(updatedResult.rows[0].name, `${currentCourseName} Actualizado`);
  assert.equal(updatedResult.rows[0].start_date_text, '2027-09-10');
  assert.equal(updatedResult.rows[0].end_date_text, '2028-06-20');
  createdCourseNames.delete(currentCourseName);
  currentCourseName = updatedResult.rows[0].name;
  createdCourseNames.add(currentCourseName);

  const deleteResponse = await admin.form(`/admin/config-academica/cursos/${courseId}/eliminar`, {});
  assert.equal(deleteResponse.status, 302);
  assert.equal(deleteResponse.headers.get('location'), '/admin/config-academica/cursos');

  const deletedResult = await pool.query('SELECT COUNT(*)::int AS total FROM academic_years WHERE id = $1', [courseId]);
  assert.equal(deletedResult.rows[0].total, 0);
  createdCourseIds.delete(courseId);
  createdCourseNames.delete(currentCourseName);
});
