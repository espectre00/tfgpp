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
const createdConversationIds = new Set();

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const ownerUsername = createTempIdentity('profesor');
  ownerUser = await createTempUser(pool, {
    fullName: 'Archivo Propio Tests',
    username: ownerUsername,
    email: `${ownerUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const peerUsername = createTempIdentity('profesor');
  peerUser = await createTempUser(pool, {
    fullName: 'Archivo Ajeno Tests',
    username: peerUsername,
    email: `${peerUsername}@centro.local`,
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

  await shutdownTestEnvironment(server);
});

test('permite archivar una conversacion solo para el usuario actual y reactivarla despues', async () => {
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

  const createResponse = await owner.form('/mensajeria/privado', {
    recipientId: peerUser.id,
  });
  assert.equal(createResponse.status, 302);

  const location = createResponse.headers.get('location');
  assert.match(location, /^\/mensajeria\/\d+$/);
  const conversationId = Number(location.split('/').pop());
  createdConversationIds.add(conversationId);

  const archiveResponse = await owner.form(`/mensajeria/${conversationId}/archivar`, {});
  assert.equal(archiveResponse.status, 302);
  assert.equal(archiveResponse.headers.get('location'), '/mensajeria');

  const archivedOwnerResult = await pool.query(
    'SELECT archived_at IS NOT NULL AS archived FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2',
    [conversationId, ownerUser.id]
  );
  assert.equal(archivedOwnerResult.rows[0].archived, true);

  const archivedPeerResult = await pool.query(
    'SELECT archived_at IS NOT NULL AS archived FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2',
    [conversationId, peerUser.id]
  );
  assert.equal(archivedPeerResult.rows[0].archived, false);

  const ownerInboxResponse = await owner.request('/mensajeria');
  assert.equal(ownerInboxResponse.status, 200);
  const ownerInboxHtml = await ownerInboxResponse.text();
  assert.doesNotMatch(ownerInboxHtml, /Archivo Ajeno Tests/);
  assert.match(ownerInboxHtml, /Conversacion archivada/);
  assert.match(ownerInboxHtml, /Deshacer/);

  const ownerArchivedResponse = await owner.request('/mensajeria?view=archivadas');
  assert.equal(ownerArchivedResponse.status, 200);
  const ownerArchivedHtml = await ownerArchivedResponse.text();
  assert.match(ownerArchivedHtml, /Tus chats archivados/);
  assert.match(ownerArchivedHtml, /Archivo Ajeno Tests/);

  const peerInboxResponse = await peer.request('/mensajeria');
  assert.equal(peerInboxResponse.status, 200);
  assert.match(await peerInboxResponse.text(), /Archivo Propio Tests/);

  const archivedConversationResponse = await owner.request(`/mensajeria/${conversationId}?view=archivadas`);
  assert.equal(archivedConversationResponse.status, 200);
  assert.match(await archivedConversationResponse.text(), /Conversacion archivada para ti/);

  const blockedMessageResponse = await owner.request(`/mensajeria/${conversationId}/mensajes`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      content: 'No deberia enviarse',
    }),
  });
  assert.equal(blockedMessageResponse.status, 422);
  const blockedMessageBody = await blockedMessageResponse.json();
  assert.equal(blockedMessageBody.fieldErrors.content.msg, 'La conversacion esta archivada para ti. Reactivala antes de enviar mensajes.');

  const unarchiveResponse = await owner.form(`/mensajeria/${conversationId}/desarchivar?view=archivadas`, {});
  assert.equal(unarchiveResponse.status, 302);
  assert.equal(unarchiveResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const unarchivedConversationResponse = await owner.request(`/mensajeria/${conversationId}`);
  assert.equal(unarchivedConversationResponse.status, 200);
  const unarchivedConversationHtml = await unarchivedConversationResponse.text();
  assert.match(unarchivedConversationHtml, /Conversacion reactivada/);
  assert.match(unarchivedConversationHtml, /Abrir chat/);

  const unarchivedOwnerResult = await pool.query(
    'SELECT archived_at IS NULL AS active FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2',
    [conversationId, ownerUser.id]
  );
  assert.equal(unarchivedOwnerResult.rows[0].active, true);

  const ownerInboxAfterResponse = await owner.request('/mensajeria');
  assert.equal(ownerInboxAfterResponse.status, 200);
  assert.match(await ownerInboxAfterResponse.text(), /Archivo Ajeno Tests/);
});
