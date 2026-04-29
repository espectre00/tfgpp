const test = require('node:test');
const assert = require('node:assert/strict');

require('../../src/config/env');

const { authenticateUser } = require('../../src/services/auth.service');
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
const createdUserIds = new Set();

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Direccion Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });
});

test.after(async () => {
  for (const userId of createdUserIds) {
    await pool.query('DELETE FROM users WHERE id = $1', [userId]);
  }

  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  await shutdownTestEnvironment(server);
});

test('permite marcar un usuario con acceso de direccion sin cambiar su rol', async () => {
  const admin = new SessionClient(baseUrl);
  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const usersResponse = await admin.request('/usuarios');
  assert.equal(usersResponse.status, 200);
  assert.match(await usersResponse.text(), /Acceso dirección|Acceso direcci.n/i);

  const newUserResponse = await admin.request('/usuarios/nuevo');
  assert.equal(newUserResponse.status, 200);
  assert.match(await newUserResponse.text(), /Acceso a panel y analítica de dirección|Acceso a panel y anal.tica de direcci.n/i);

  const marker = createTempIdentity('direccion');
  const createResponse = await admin.form('/usuarios', {
    fullName: `Profesor Direccion ${marker}`,
    username: `prof_${marker}`,
    email: `${marker}@centro.local`,
    role: 'profesor',
    isActive: '1',
    canViewManagementDashboard: '1',
    password: 'Profesor1234!',
  });
  assert.equal(createResponse.status, 302);
  assert.equal(createResponse.headers.get('location'), '/usuarios');

  const createdUserResult = await pool.query(
    `
      SELECT id, role, can_view_management_dashboard
      FROM users
      WHERE username = $1
      LIMIT 1
    `,
    [`prof_${marker}`]
  );
  assert.equal(createdUserResult.rows.length, 1);
  const createdUser = createdUserResult.rows[0];
  createdUserIds.add(createdUser.id);
  assert.equal(createdUser.role, 'profesor');
  assert.equal(createdUser.can_view_management_dashboard, true);

  const authenticatedManagedUser = await authenticateUser(`prof_${marker}`, 'Profesor1234!');
  assert.equal(authenticatedManagedUser.canViewManagementDashboard, true);
  assert.equal(authenticatedManagedUser.role, 'profesor');

  const editResponse = await admin.request(`/usuarios/${createdUser.id}/editar`);
  assert.equal(editResponse.status, 200);
  const editHtml = await editResponse.text();
  assert.match(editHtml, /Direccion/);
  assert.match(editHtml, /Acceso habilitado/);

  const updateResponse = await admin.form(`/usuarios/${createdUser.id}`, {
    fullName: `Profesor Direccion ${marker}`,
    username: `prof_${marker}`,
    email: `${marker}@centro.local`,
    role: 'profesor',
    isActive: '1',
  });
  assert.equal(updateResponse.status, 302);
  assert.equal(updateResponse.headers.get('location'), '/usuarios');

  const updatedUserResult = await pool.query(
    'SELECT can_view_management_dashboard FROM users WHERE id = $1 LIMIT 1',
    [createdUser.id]
  );
  assert.equal(updatedUserResult.rows[0].can_view_management_dashboard, false);

  const authenticatedUpdatedUser = await authenticateUser(`prof_${marker}`, 'Profesor1234!');
  assert.equal(authenticatedUpdatedUser.canViewManagementDashboard, false);
});
