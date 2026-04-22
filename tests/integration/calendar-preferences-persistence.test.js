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
let user;

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS user_calendar_preferences (
      user_id integer primary key references users (id) on delete cascade,
      show_global_events boolean not null default true,
      default_view text not null default 'month' check (default_view in ('week', 'month')),
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `);

  const username = createTempIdentity('profesor');
  user = await createTempUser(pool, {
    fullName: 'Calendario Preferencias Tests',
    username,
    email: `${username}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });
});

test.after(async () => {
  if (user) {
    await pool.query('DELETE FROM user_calendar_preferences WHERE user_id = $1', [user.id]);
    await deleteUser(pool, user.id);
  }

  await shutdownTestEnvironment(server);
});

test('persiste las preferencias de agenda en BD y las recupera en una nueva sesion', async () => {
  const firstSession = new SessionClient(baseUrl);
  const firstLoginResponse = await loginAs(firstSession, user.username, 'Profesor1234!');
  assert.equal(firstLoginResponse.status, 302);
  assert.equal(firstLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const initialAgendaResponse = await firstSession.request('/calendario/agenda');
  assert.equal(initialAgendaResponse.status, 200);
  const initialAgendaHtml = await initialAgendaResponse.text();
  assert.match(initialAgendaHtml, /name="view" value="month"/);

  const updatePreferencesResponse = await firstSession.form('/calendario/preferencias', {
    returnTo: '/calendario/agenda',
    showGlobalEvents: 0,
    defaultView: 'week',
  });
  assert.equal(updatePreferencesResponse.status, 302);
  assert.equal(updatePreferencesResponse.headers.get('location'), '/calendario/agenda');

  const storedPreferencesResult = await pool.query(
    'SELECT show_global_events, default_view FROM user_calendar_preferences WHERE user_id = $1',
    [user.id]
  );
  assert.equal(storedPreferencesResult.rows[0].show_global_events, false);
  assert.equal(storedPreferencesResult.rows[0].default_view, 'week');

  const secondSession = new SessionClient(baseUrl);
  const secondLoginResponse = await loginAs(secondSession, user.username, 'Profesor1234!');
  assert.equal(secondLoginResponse.status, 302);
  assert.equal(secondLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const persistedAgendaResponse = await secondSession.request('/calendario/agenda');
  assert.equal(persistedAgendaResponse.status, 200);
  const persistedAgendaHtml = await persistedAgendaResponse.text();
  assert.match(persistedAgendaHtml, /"initialView":"timeGridWeek"/);
  assert.match(persistedAgendaHtml, /name="defaultView" value="week"/);

  const overviewResponse = await secondSession.request('/calendario');
  assert.equal(overviewResponse.status, 200);
  const overviewHtml = await overviewResponse.text();
  assert.match(overviewHtml, /Solo eventos personales/);
});
