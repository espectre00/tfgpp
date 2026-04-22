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
let ownerUser;
let peerUser;
let extraUser;
const createdConversationIds = new Set();

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const ownerUsername = createTempIdentity('profesor');
  ownerUser = await createTempUser(pool, {
    fullName: 'Busqueda Owner Tests',
    username: ownerUsername,
    email: `${ownerUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const peerUsername = createTempIdentity('profesor');
  peerUser = await createTempUser(pool, {
    fullName: 'Busqueda Privada Tests',
    username: peerUsername,
    email: `${peerUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const extraUsername = createTempIdentity('profesor');
  extraUser = await createTempUser(pool, {
    fullName: 'Busqueda Grupo Tests',
    username: extraUsername,
    email: `${extraUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });
});

test.after(async () => {
  for (const conversationId of createdConversationIds) {
    await pool.query('DELETE FROM conversations WHERE id = $1', [conversationId]);
  }

  if (ownerUser) {
    await deleteUser(pool, ownerUser.id);
  }

  if (peerUser) {
    await deleteUser(pool, peerUser.id);
  }

  if (extraUser) {
    await deleteUser(pool, extraUser.id);
  }

  await shutdownTestEnvironment(server);
});

test('permite buscar y filtrar conversaciones por texto, tipo y no leidos', async () => {
  const owner = new SessionClient(baseUrl);
  const ownerLoginResponse = await loginAs(owner, ownerUser.username, 'Profesor1234!');
  assert.equal(ownerLoginResponse.status, 302);
  assert.equal(ownerLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const peer = new SessionClient(baseUrl);
  const peerLoginResponse = await loginAs(peer, peerUser.username, 'Profesor1234!');
  assert.equal(peerLoginResponse.status, 302);
  assert.equal(peerLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const extra = new SessionClient(baseUrl);
  const extraLoginResponse = await loginAs(extra, extraUser.username, 'Profesor1234!');
  assert.equal(extraLoginResponse.status, 302);
  assert.equal(extraLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const privateCreateResponse = await owner.form('/mensajeria/privado', {
    recipientId: peerUser.id,
  });
  assert.equal(privateCreateResponse.status, 302);
  const privateConversationId = Number(privateCreateResponse.headers.get('location').split('/').pop());
  createdConversationIds.add(privateConversationId);

  const marker = createTempIdentity('grupo');
  const groupCreateResponse = await owner.form('/mensajeria/grupos', {
    name: `Grupo Filtro ${marker}`,
    memberIds: [peerUser.id, extraUser.id],
  });
  assert.equal(groupCreateResponse.status, 302);
  const groupConversationId = Number(groupCreateResponse.headers.get('location').split('/').pop());
  createdConversationIds.add(groupConversationId);

  const peerMessageResponse = await peer.request(`/mensajeria/${privateConversationId}/mensajes`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      content: 'Mensaje para dejar el privado como no leido',
    }),
  });
  assert.equal(peerMessageResponse.status, 200);

  const searchResponse = await owner.request(`/mensajeria?search=${encodeURIComponent(peerUser.full_name)}`);
  assert.equal(searchResponse.status, 200);
  const searchHtml = await searchResponse.text();
  assert.match(searchHtml, /Busqueda Privada Tests/);
  assert.doesNotMatch(searchHtml, new RegExp(`Grupo Filtro ${marker}`));

  const groupFilterResponse = await owner.request('/mensajeria?type=group');
  assert.equal(groupFilterResponse.status, 200);
  const groupFilterHtml = await groupFilterResponse.text();
  assert.match(groupFilterHtml, new RegExp(`Grupo Filtro ${marker}`));
  assert.doesNotMatch(groupFilterHtml, /Busqueda Privada Tests/);

  const privateFilterResponse = await owner.request('/mensajeria?type=private');
  assert.equal(privateFilterResponse.status, 200);
  const privateFilterHtml = await privateFilterResponse.text();
  assert.match(privateFilterHtml, /Busqueda Privada Tests/);
  assert.doesNotMatch(privateFilterHtml, new RegExp(`Grupo Filtro ${marker}`));

  const unreadFilterResponse = await owner.request('/mensajeria?unreadOnly=1');
  assert.equal(unreadFilterResponse.status, 200);
  const unreadFilterHtml = await unreadFilterResponse.text();
  assert.match(unreadFilterHtml, /Busqueda Privada Tests/);
  assert.doesNotMatch(unreadFilterHtml, new RegExp(`Grupo Filtro ${marker}`));

  const emptyFilterResponse = await owner.request('/mensajeria?search=sin-coincidencias-para-test');
  assert.equal(emptyFilterResponse.status, 200);
  const emptyFilterHtml = await emptyFilterResponse.text();
  assert.match(emptyFilterHtml, /No hay resultados con los filtros actuales/);
  assert.match(emptyFilterHtml, /Limpiar filtros/);
});
