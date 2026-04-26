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

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Validaciones Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });
});

test.after(async () => {
  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  await shutdownTestEnvironment(server);
});

test('rechaza una incidencia invalida con estado 422 y no inserta datos', async () => {
  const admin = new SessionClient(baseUrl);
  const beforeCountResult = await pool.query('SELECT COUNT(*)::int AS total FROM incidents');

  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  await wait(100);

  const response = await admin.form('/incidencias', {
    title: 'abc',
    description: 'corta',
    location: '',
    priority: 'invalida',
  });
  assert.equal(response.status, 422);

  const html = await response.text();
  assert.match(html, /El título debe tener entre 5 y 120 caracteres\./);
  assert.match(html, /La descripción debe tener entre 10 y 2000 caracteres\./);
  assert.match(html, /Debes indicar el aula o ubicación\./);
  assert.match(html, /La prioridad seleccionada no es válida\./);

  const afterCountResult = await pool.query('SELECT COUNT(*)::int AS total FROM incidents');
  assert.equal(afterCountResult.rows[0].total, beforeCountResult.rows[0].total);
});

test('rechaza un alta invalida de reg. alumnos con estado 422 y no inserta estudiantes', async () => {
  const admin = new SessionClient(baseUrl);
  const beforeCountResult = await pool.query('SELECT COUNT(*)::int AS total FROM students');

  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  await wait(100);

  const response = await admin.form('/reg-alumnos/alumnos', {
    firstName: '',
    lastName: '',
    birthDate: 'fecha-invalida',
    documentId: 'AB',
    contactEmail: 'correo-invalido',
    academicYearId: '',
    groupId: '',
    enrollmentStatus: 'estado-invalido',
    startDate: '',
  });
  assert.equal(response.status, 422);

  const html = await response.text();
  assert.match(html, /Debes indicar el nombre del alumno\./);
  assert.match(html, /Debes indicar los apellidos del alumno\./);
  assert.match(html, /La fecha de nacimiento no es válida\./);
  assert.match(html, /Debes seleccionar un curso escolar\./);
  assert.match(html, /Debes seleccionar una clase o grupo\./);

  const afterCountResult = await pool.query('SELECT COUNT(*)::int AS total FROM students');
  assert.equal(afterCountResult.rows[0].total, beforeCountResult.rows[0].total);
});

test('rechaza un parte invalido con estado 422 y no inserta datos', async () => {
  const admin = new SessionClient(baseUrl);
  const beforeCountResult = await pool.query('SELECT COUNT(*)::int AS total FROM parts');

  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  await wait(100);

  const response = await admin.form('/partes', {
    studentId: '',
    assignmentId: 'abc',
    incidentDate: 'fecha-invalida',
    partType: 'inventado',
    title: 'abc',
    description: 'corta',
    measuresTaken: '',
  });
  assert.equal(response.status, 422);

  const html = await response.text();
  assert.match(html, /Debes seleccionar un alumno\./);
  assert.match(html, /Debes seleccionar un contexto academico valido\./);
  assert.match(html, /La fecha del parte no es valida\./);
  assert.match(html, /El tipo de parte seleccionado no es valido\./);
  assert.match(html, /El titulo debe tener entre 5 y 140 caracteres\./);
  assert.match(html, /La descripcion debe tener entre 10 y 2500 caracteres\./);
  assert.match(html, /Debes indicar las medidas adoptadas\./);

  const afterCountResult = await pool.query('SELECT COUNT(*)::int AS total FROM parts');
  assert.equal(afterCountResult.rows[0].total, beforeCountResult.rows[0].total);
});
