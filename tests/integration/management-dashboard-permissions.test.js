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
let flaggedTeacher;
let plainAdmin;

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  await pool.query(`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS can_view_management_dashboard boolean NOT NULL DEFAULT false
  `);

  const teacherUsername = createTempIdentity('profesor');
  flaggedTeacher = await createTempUser(pool, {
    fullName: 'Profesor Direccion Panel',
    username: teacherUsername,
    email: `${teacherUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  await pool.query('UPDATE users SET can_view_management_dashboard = true WHERE id = $1', [flaggedTeacher.id]);

  const adminUsername = createTempIdentity('admin');
  plainAdmin = await createTempUser(pool, {
    fullName: 'Admin Sin Direccion',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });
});

test.after(async () => {
  if (flaggedTeacher) {
    await deleteUser(pool, flaggedTeacher.id);
  }

  if (plainAdmin) {
    await deleteUser(pool, plainAdmin.id);
  }

  await shutdownTestEnvironment(server);
});

test('muestra y protege el panel de direccion por permiso adicional de usuario', async () => {
  const teacher = new SessionClient(baseUrl);
  const teacherLoginResponse = await loginAs(teacher, flaggedTeacher.username, 'Profesor1234!');
  assert.equal(teacherLoginResponse.status, 302);
  assert.equal(teacherLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const teacherDashboardResponse = await teacher.request('/dashboard');
  assert.equal(teacherDashboardResponse.status, 200);
  const teacherDashboardHtml = await teacherDashboardResponse.text();
  assert.match(teacherDashboardHtml, /Dirección|Direcci.n/);

  const managementResponse = await teacher.request('/direccion');
  assert.equal(managementResponse.status, 200);
  const managementHtml = await managementResponse.text();
  assert.match(managementHtml, /Panel de dirección|Panel de direcci.n/);
  assert.match(managementHtml, /Periodo visible/);
  assert.match(managementHtml, /Últimos 30 días|.ltimos 30 d.as/);
  assert.match(managementHtml, /Radar directivo/);
  assert.match(managementHtml, /Salud del ámbito|Salud del .mbito/);
  assert.match(managementHtml, /id="managementRadarChart"/);
  assert.match(managementHtml, /data-management-radar-config/);
  assert.match(managementHtml, /name="level"/);
  assert.match(managementHtml, /name="groupId"/);
  assert.match(managementHtml, /href="\/incidencias"/);
  assert.match(managementHtml, /href="\/partes\?status=pendiente"/);
  assert.match(managementHtml, /href="\/academico"/);
  assert.match(managementHtml, /Grupos con menor asistencia/);
  assert.match(managementHtml, /Actividades con notas pendientes/);
  assert.match(managementHtml, /Alumnos en seguimiento/);
  assert.match(managementHtml, /Grupos con más partes|Grupos con m.s partes/);
  assert.match(managementHtml, /Asignaturas con evaluación incompleta|Asignaturas con evaluaci.n incompleta/);

  const levelSelectMatch = managementHtml.match(/<select id="level" name="level">([\s\S]*?)<\/select>/);
  assert.ok(levelSelectMatch);
  const levelOptions = Array.from(levelSelectMatch[1].matchAll(/<option value="([^"]*)"(?:\s|>)/g)).map((match) => match[1]);
  const selectedLevel = levelOptions.find((value) => value);
  assert.ok(selectedLevel);

  const filteredManagementResponse = await teacher.request('/direccion?period=90d');
  assert.equal(filteredManagementResponse.status, 200);
  const filteredManagementHtml = await filteredManagementResponse.text();
  assert.match(filteredManagementHtml, /<option value="90d"[^>]*selected/);

  const levelFilteredResponse = await teacher.request(`/direccion?period=90d&level=${encodeURIComponent(selectedLevel)}`);
  assert.equal(levelFilteredResponse.status, 200);
  const levelFilteredHtml = await levelFilteredResponse.text();
  assert.match(
    levelFilteredHtml,
    new RegExp(`<option value="${selectedLevel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*selected`)
  );

  const groupSelectMatch = levelFilteredHtml.match(/<select id="groupId" name="groupId">([\s\S]*?)<\/select>/);
  assert.ok(groupSelectMatch);
  const groupOptions = Array.from(groupSelectMatch[1].matchAll(/<option value="([^"]*)"(?:\s|>)/g)).map((match) => match[1]);
  const selectedGroupId = groupOptions.find((value) => /^\d+$/.test(value));
  assert.ok(selectedGroupId);

  const fullyFilteredResponse = await teacher.request(
    `/direccion?period=90d&level=${encodeURIComponent(selectedLevel)}&groupId=${selectedGroupId}`
  );
  assert.equal(fullyFilteredResponse.status, 200);
  const fullyFilteredHtml = await fullyFilteredResponse.text();
  assert.match(fullyFilteredHtml, new RegExp(`<option value="${selectedGroupId}"[^>]*selected`));

  const admin = new SessionClient(baseUrl);
  const adminLoginResponse = await loginAs(admin, plainAdmin.username, 'Admin1234!');
  assert.equal(adminLoginResponse.status, 302);
  assert.equal(adminLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const blockedResponse = await admin.request('/direccion');
  assert.equal(blockedResponse.status, 302);
  assert.equal(blockedResponse.headers.get('location'), '/dashboard');

  const adminDashboardResponse = await admin.request('/dashboard');
  assert.equal(adminDashboardResponse.status, 200);
  assert.doesNotMatch(await adminDashboardResponse.text(), /href="\/direccion"/);
});

test('redirecciona al login si no hay sesion para el panel de direccion', async () => {
  const guest = new SessionClient(baseUrl);
  const response = await guest.request('/direccion');
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/login');
});
