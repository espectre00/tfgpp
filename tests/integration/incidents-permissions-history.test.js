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
let tempCreatorTeacher;
let tempPeerTeacher;
const createdIncidentIds = new Set();

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Incidencias Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });

  const creatorUsername = createTempIdentity('profesor');
  tempCreatorTeacher = await createTempUser(pool, {
    fullName: 'Profesor Creador Incidencias',
    username: creatorUsername,
    email: `${creatorUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const peerUsername = createTempIdentity('profesor');
  tempPeerTeacher = await createTempUser(pool, {
    fullName: 'Profesor Revisor Incidencias',
    username: peerUsername,
    email: `${peerUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });
});

test.after(async () => {
  for (const incidentId of createdIncidentIds) {
    await pool.query('DELETE FROM incident_history WHERE incident_id = $1', [incidentId]);
    await pool.query('DELETE FROM incidents WHERE id = $1', [incidentId]);
  }

  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  if (tempCreatorTeacher) {
    await deleteUser(pool, tempCreatorTeacher.id);
  }

  if (tempPeerTeacher) {
    await deleteUser(pool, tempPeerTeacher.id);
  }

  await shutdownTestEnvironment(server);
});

test('aplica permisos de incidencias y deja trazabilidad en el historial', async () => {
  const admin = new SessionClient(baseUrl);
  const creator = new SessionClient(baseUrl);
  const peer = new SessionClient(baseUrl);

  const adminLoginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(adminLoginResponse.status, 302);
  assert.equal(adminLoginResponse.headers.get('location'), '/dashboard');

  const creatorLoginResponse = await loginAs(creator, tempCreatorTeacher.username, 'Profesor1234!');
  assert.equal(creatorLoginResponse.status, 302);
  assert.equal(creatorLoginResponse.headers.get('location'), '/dashboard');

  const peerLoginResponse = await loginAs(peer, tempPeerTeacher.username, 'Profesor1234!');
  assert.equal(peerLoginResponse.status, 302);
  assert.equal(peerLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const marker = createTempIdentity('incidencia');
  const createResponse = await creator.form('/incidencias', {
    title: `Averia de proyector ${marker}`,
    description: `El proyector del aula TIC deja de mostrar imagen tras varios reinicios ${marker}.`,
    location: 'Aula TIC 2',
    priority: 'alta',
  });
  assert.equal(createResponse.status, 302);

  const incidentLocation = createResponse.headers.get('location');
  assert.match(incidentLocation, /^\/incidencias\/\d+$/);

  const incidentId = Number(incidentLocation.split('/').pop());
  createdIncidentIds.add(incidentId);

  const createdIncidentResult = await pool.query(
    'SELECT created_by, status, assigned_to FROM incidents WHERE id = $1',
    [incidentId]
  );
  assert.equal(createdIncidentResult.rows[0].created_by, tempCreatorTeacher.id);
  assert.equal(createdIncidentResult.rows[0].status, 'abierta');
  assert.equal(createdIncidentResult.rows[0].assigned_to, null);

  const blockedEditPageResponse = await peer.request(`/incidencias/${incidentId}/editar`);
  assert.equal(blockedEditPageResponse.status, 302);
  assert.equal(blockedEditPageResponse.headers.get('location'), `/incidencias/${incidentId}`);

  const blockedStatusResponse = await peer.form(`/incidencias/${incidentId}/estado`, {
    status: 'en_proceso',
  });
  assert.equal(blockedStatusResponse.status, 302);
  assert.equal(blockedStatusResponse.headers.get('location'), `/incidencias/${incidentId}`);

  const blockedAssignmentResponse = await peer.form(`/incidencias/${incidentId}/asignacion`, {
    assignedTo: tempPeerTeacher.id,
  });
  assert.equal(blockedAssignmentResponse.status, 302);
  assert.equal(blockedAssignmentResponse.headers.get('location'), `/incidencias/${incidentId}`);

  const unchangedAfterPeerActions = await pool.query(
    'SELECT status, assigned_to FROM incidents WHERE id = $1',
    [incidentId]
  );
  assert.equal(unchangedAfterPeerActions.rows[0].status, 'abierta');
  assert.equal(unchangedAfterPeerActions.rows[0].assigned_to, null);

  const creatorUpdateResponse = await creator.form(`/incidencias/${incidentId}`, {
    title: `Averia de proyector reseteado ${marker}`,
    description: `Se confirma que el fallo persiste incluso tras revisar cableado y entrada HDMI ${marker}.`,
    location: 'Aula TIC 2',
    priority: 'media',
  });
  assert.equal(creatorUpdateResponse.status, 302);
  assert.equal(creatorUpdateResponse.headers.get('location'), `/incidencias/${incidentId}`);

  const updatedIncidentResult = await pool.query(
    'SELECT title, priority FROM incidents WHERE id = $1',
    [incidentId]
  );
  assert.match(updatedIncidentResult.rows[0].title, /reseteado/);
  assert.equal(updatedIncidentResult.rows[0].priority, 'media');

  const assignResponse = await admin.form(`/incidencias/${incidentId}/asignacion`, {
    assignedTo: tempPeerTeacher.id,
  });
  assert.equal(assignResponse.status, 302);
  assert.equal(assignResponse.headers.get('location'), `/incidencias/${incidentId}`);

  const assignedIncidentResult = await pool.query(
    'SELECT assigned_to, assigned_at IS NOT NULL AS assigned_at_present FROM incidents WHERE id = $1',
    [incidentId]
  );
  assert.equal(assignedIncidentResult.rows[0].assigned_to, tempPeerTeacher.id);
  assert.equal(assignedIncidentResult.rows[0].assigned_at_present, true);

  const inProgressResponse = await admin.form(`/incidencias/${incidentId}/estado`, {
    status: 'en_proceso',
  });
  assert.equal(inProgressResponse.status, 302);
  assert.equal(inProgressResponse.headers.get('location'), `/incidencias/${incidentId}`);

  const resolvedResponse = await admin.form(`/incidencias/${incidentId}/estado`, {
    status: 'resuelta',
  });
  assert.equal(resolvedResponse.status, 302);
  assert.equal(resolvedResponse.headers.get('location'), `/incidencias/${incidentId}`);

  const resolvedIncidentResult = await pool.query(
    'SELECT status FROM incidents WHERE id = $1',
    [incidentId]
  );
  assert.equal(resolvedIncidentResult.rows[0].status, 'resuelta');

  const blockedResolvedEditResponse = await creator.form(`/incidencias/${incidentId}`, {
    title: `Intento bloqueado ${marker}`,
    description: `Este cambio no deberia aplicarse porque la incidencia ya esta cerrada ${marker}.`,
    location: 'Aula TIC 2',
    priority: 'baja',
  });
  assert.equal(blockedResolvedEditResponse.status, 302);
  assert.equal(blockedResolvedEditResponse.headers.get('location'), `/incidencias/${incidentId}`);

  const afterBlockedResolvedEditResult = await pool.query(
    'SELECT title, priority FROM incidents WHERE id = $1',
    [incidentId]
  );
  assert.match(afterBlockedResolvedEditResult.rows[0].title, /reseteado/);
  assert.equal(afterBlockedResolvedEditResult.rows[0].priority, 'media');

  const historyResult = await pool.query(
    'SELECT action_key, actor_user_id, to_status, to_assigned_to FROM incident_history WHERE incident_id = $1 ORDER BY id ASC',
    [incidentId]
  );
  assert.deepEqual(
    historyResult.rows.map((row) => row.action_key),
    ['created', 'updated', 'assigned', 'status_changed', 'status_changed']
  );
  assert.equal(historyResult.rows[0].actor_user_id, tempCreatorTeacher.id);
  assert.equal(historyResult.rows[2].actor_user_id, tempAdmin.id);
  assert.equal(historyResult.rows[2].to_assigned_to, tempPeerTeacher.id);
  assert.equal(historyResult.rows[3].to_status, 'en_proceso');
  assert.equal(historyResult.rows[4].to_status, 'resuelta');

  const detailResponse = await admin.request(`/incidencias/${incidentId}`);
  assert.equal(detailResponse.status, 200);
  const detailHtml = await detailResponse.text();
  assert.match(detailHtml, /Actividad registrada/);
  assert.match(detailHtml, /Profesor Creador Incidencias/);
  assert.match(detailHtml, /Admin Incidencias Tests/);
  assert.match(detailHtml, /Profesor Revisor Incidencias/);
});
