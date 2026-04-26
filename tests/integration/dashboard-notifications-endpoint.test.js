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

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Notificaciones Tests',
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

test('expone el centro de notificaciones por JSON solo para usuarios autenticados', async () => {
  const guest = new SessionClient(baseUrl);
  const guestResponse = await guest.request('/dashboard/notificaciones', {
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
  });

  assert.equal(guestResponse.status, 302);
  assert.equal(guestResponse.headers.get('location'), '/login');

  const admin = new SessionClient(baseUrl);
  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const response = await admin.request('/dashboard/notificaciones', {
    headers: {
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
  });

  assert.equal(response.status, 200);
  assert.match(String(response.headers.get('content-type') || ''), /application\/json/);

  const body = await response.json();
  assert.equal(body.ok, true);
  assert.ok(body.notifications);
  assert.equal(typeof body.notifications.totalAttentionCount, 'number');
  assert.equal(typeof body.notifications.attentionBaseCount, 'number');
  assert.equal(typeof body.notifications.unreadConversationsCount, 'number');
  assert.equal(typeof body.notifications.pendingPartsCount, 'number');
  assert.ok(Array.isArray(body.notifications.recentAnnouncements));
  assert.ok(Array.isArray(body.notifications.relevantIncidents));
  assert.ok(Array.isArray(body.notifications.pendingParts));
  assert.ok(Array.isArray(body.notifications.agendaItems));
  assert.ok(Array.isArray(body.notifications.pendingConversations));
});
