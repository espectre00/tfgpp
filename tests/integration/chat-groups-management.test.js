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
let creatorUser;
let memberOneUser;
let memberTwoUser;
let extraUser;
const createdConversationIds = new Set();

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const creatorUsername = createTempIdentity('profesor');
  creatorUser = await createTempUser(pool, {
    fullName: 'Creador Grupo Tests',
    username: creatorUsername,
    email: `${creatorUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const memberOneUsername = createTempIdentity('profesor');
  memberOneUser = await createTempUser(pool, {
    fullName: 'Miembro Uno Grupo Tests',
    username: memberOneUsername,
    email: `${memberOneUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const memberTwoUsername = createTempIdentity('profesor');
  memberTwoUser = await createTempUser(pool, {
    fullName: 'Miembro Dos Grupo Tests',
    username: memberTwoUsername,
    email: `${memberTwoUsername}@centro.local`,
    password: 'Profesor1234!',
    role: 'profesor',
  });

  const extraUsername = createTempIdentity('profesor');
  extraUser = await createTempUser(pool, {
    fullName: 'Miembro Extra Grupo Tests',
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

  if (creatorUser) {
    await deleteUser(pool, creatorUser.id);
  }

  if (memberOneUser) {
    await deleteUser(pool, memberOneUser.id);
  }

  if (memberTwoUser) {
    await deleteUser(pool, memberTwoUser.id);
  }

  if (extraUser) {
    await deleteUser(pool, extraUser.id);
  }

  await shutdownTestEnvironment(server);
});

test('permite gestionar un grupo de mensajeria con admins, transferencia y cierre global', async () => {
  const creator = new SessionClient(baseUrl);
  const creatorLoginResponse = await loginAs(creator, creatorUser.username, 'Profesor1234!');
  assert.equal(creatorLoginResponse.status, 302);
  assert.equal(creatorLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const memberOne = new SessionClient(baseUrl);
  const memberOneLoginResponse = await loginAs(memberOne, memberOneUser.username, 'Profesor1234!');
  assert.equal(memberOneLoginResponse.status, 302);
  assert.equal(memberOneLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const memberTwo = new SessionClient(baseUrl);
  const memberTwoLoginResponse = await loginAs(memberTwo, memberTwoUser.username, 'Profesor1234!');
  assert.equal(memberTwoLoginResponse.status, 302);
  assert.equal(memberTwoLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const extraMember = new SessionClient(baseUrl);
  const extraLoginResponse = await loginAs(extraMember, extraUser.username, 'Profesor1234!');
  assert.equal(extraLoginResponse.status, 302);
  assert.equal(extraLoginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const marker = createTempIdentity('grupo');
  const createResponse = await creator.form('/mensajeria/grupos', {
    name: `Grupo ${marker}`,
    memberIds: [memberOneUser.id, memberTwoUser.id],
  });
  assert.equal(createResponse.status, 302);

  const location = createResponse.headers.get('location');
  assert.match(location, /^\/mensajeria\/\d+$/);
  const conversationId = Number(location.split('/').pop());
  createdConversationIds.add(conversationId);

  const groupExistsResult = await pool.query(
    'SELECT type, name, created_by, is_closed FROM conversations WHERE id = $1',
    [conversationId]
  );
  assert.equal(groupExistsResult.rows.length, 1);
  assert.equal(groupExistsResult.rows[0].type, 'group');
  assert.equal(groupExistsResult.rows[0].created_by, creatorUser.id);
  assert.equal(groupExistsResult.rows[0].is_closed, false);

  const renameResponse = await creator.form(`/mensajeria/${conversationId}/grupo`, {
    name: `Grupo ${marker} Renombrado`,
  });
  assert.equal(renameResponse.status, 302);
  assert.equal(renameResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const renamedResult = await pool.query('SELECT name FROM conversations WHERE id = $1', [conversationId]);
  assert.equal(renamedResult.rows[0].name, `Grupo ${marker} Renombrado`);

  const blockedRenameResponse = await memberTwo.form(`/mensajeria/${conversationId}/grupo`, {
    name: `Grupo ${marker} Secuestrado`,
  });
  assert.equal(blockedRenameResponse.status, 302);
  assert.equal(blockedRenameResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const blockedRenameResult = await pool.query('SELECT name FROM conversations WHERE id = $1', [conversationId]);
  assert.equal(blockedRenameResult.rows[0].name, `Grupo ${marker} Renombrado`);

  const promoteAdminResponse = await creator.form(`/mensajeria/${conversationId}/participantes/${memberOneUser.id}/admin`, {});
  assert.equal(promoteAdminResponse.status, 302);
  assert.equal(promoteAdminResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const promotedAdminResult = await pool.query(
    'SELECT is_admin FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2',
    [conversationId, memberOneUser.id]
  );
  assert.equal(promotedAdminResult.rows[0].is_admin, true);

  const addParticipantResponse = await memberOne.form(`/mensajeria/${conversationId}/participantes`, {
    memberIds: [extraUser.id],
  });
  assert.equal(addParticipantResponse.status, 302);
  assert.equal(addParticipantResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const addedParticipantResult = await pool.query(
    'SELECT COUNT(*)::int AS total FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2',
    [conversationId, extraUser.id]
  );
  assert.equal(addedParticipantResult.rows[0].total, 1);

  const extraConversationResponse = await extraMember.request(`/mensajeria/${conversationId}`);
  assert.equal(extraConversationResponse.status, 200);
  assert.match(await extraConversationResponse.text(), /Grupo/);

  const removeParticipantResponse = await memberOne.form(
    `/mensajeria/${conversationId}/participantes/${memberTwoUser.id}/eliminar`,
    {}
  );
  assert.equal(removeParticipantResponse.status, 302);
  assert.equal(removeParticipantResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const removedParticipantResult = await pool.query(
    'SELECT COUNT(*)::int AS total FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2',
    [conversationId, memberTwoUser.id]
  );
  assert.equal(removedParticipantResult.rows[0].total, 0);

  const removedConversationResponse = await memberTwo.request(`/mensajeria/${conversationId}`);
  assert.equal(removedConversationResponse.status, 404);

  const blockedTransferResponse = await memberOne.form(`/mensajeria/${conversationId}/propiedad`, {
    ownerId: extraUser.id,
  });
  assert.equal(blockedTransferResponse.status, 302);
  assert.equal(blockedTransferResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const blockedTransferResult = await pool.query('SELECT created_by FROM conversations WHERE id = $1', [conversationId]);
  assert.equal(blockedTransferResult.rows[0].created_by, creatorUser.id);

  const transferResponse = await creator.form(`/mensajeria/${conversationId}/propiedad`, {
    ownerId: memberOneUser.id,
  });
  assert.equal(transferResponse.status, 302);
  assert.equal(transferResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const transferredResult = await pool.query('SELECT created_by FROM conversations WHERE id = $1', [conversationId]);
  assert.equal(transferredResult.rows[0].created_by, memberOneUser.id);

  const revokeAdminResponse = await memberOne.form(`/mensajeria/${conversationId}/participantes/${creatorUser.id}/admin/eliminar`, {});
  assert.equal(revokeAdminResponse.status, 302);
  assert.equal(revokeAdminResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const revokedAdminResult = await pool.query(
    'SELECT is_admin FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2',
    [conversationId, creatorUser.id]
  );
  assert.equal(revokedAdminResult.rows[0].is_admin, false);

  const blockedFormerOwnerRenameResponse = await creator.form(`/mensajeria/${conversationId}/grupo`, {
    name: `Grupo ${marker} Ya sin permisos`,
  });
  assert.equal(blockedFormerOwnerRenameResponse.status, 302);
  assert.equal(blockedFormerOwnerRenameResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const blockedFormerOwnerRenameResult = await pool.query('SELECT name FROM conversations WHERE id = $1', [conversationId]);
  assert.equal(blockedFormerOwnerRenameResult.rows[0].name, `Grupo ${marker} Renombrado`);

  const closeResponse = await memberOne.form(`/mensajeria/${conversationId}/cerrar`, {});
  assert.equal(closeResponse.status, 302);
  assert.equal(closeResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const closedResult = await pool.query('SELECT is_closed, closed_by FROM conversations WHERE id = $1', [conversationId]);
  assert.equal(closedResult.rows[0].is_closed, true);
  assert.equal(closedResult.rows[0].closed_by, memberOneUser.id);

  const blockedMessageResponse = await creator.request(`/mensajeria/${conversationId}/mensajes`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      content: 'Mensaje bloqueado por cierre',
    }),
  });
  assert.equal(blockedMessageResponse.status, 422);
  const blockedMessageBody = await blockedMessageResponse.json();
  assert.equal(blockedMessageBody.ok, false);
  assert.equal(blockedMessageBody.fieldErrors.content.msg, 'El grupo esta cerrado y no admite nuevos mensajes.');

  const blockedMessageCountResult = await pool.query(
    "SELECT COUNT(*)::int AS total FROM messages WHERE conversation_id = $1 AND message_type = 'user'",
    [conversationId]
  );
  assert.equal(blockedMessageCountResult.rows[0].total, 0);

  const reopenResponse = await memberOne.form(`/mensajeria/${conversationId}/reabrir`, {});
  assert.equal(reopenResponse.status, 302);
  assert.equal(reopenResponse.headers.get('location'), `/mensajeria/${conversationId}`);

  const reopenedResult = await pool.query('SELECT is_closed, closed_by FROM conversations WHERE id = $1', [conversationId]);
  assert.equal(reopenedResult.rows[0].is_closed, false);
  assert.equal(reopenedResult.rows[0].closed_by, null);

  const sendMessageResponse = await creator.request(`/mensajeria/${conversationId}/mensajes`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      content: 'Mensaje habilitado tras reapertura',
    }),
  });
  assert.equal(sendMessageResponse.status, 200);
  const sendMessageBody = await sendMessageResponse.json();
  assert.equal(sendMessageBody.ok, true);
  assert.equal(sendMessageBody.message.conversationId, conversationId);

  const finalMessageCountResult = await pool.query('SELECT COUNT(*)::int AS total FROM messages WHERE conversation_id = $1', [conversationId]);
  assert.equal(finalMessageCountResult.rows[0].total, 10);

  const systemMessagesResult = await pool.query(
    'SELECT content, message_type FROM messages WHERE conversation_id = $1 ORDER BY id ASC',
    [conversationId]
  );
  assert.deepEqual(
    systemMessagesResult.rows.map((row) => row.message_type),
    ['system', 'system', 'system', 'system', 'system', 'system', 'system', 'system', 'system', 'user']
  );
  assert.equal(systemMessagesResult.rows[0].content, 'Creador Grupo Tests creo el grupo.');
  assert.equal(systemMessagesResult.rows[1].content, `Creador Grupo Tests cambio el nombre del grupo a "Grupo ${marker} Renombrado".`);
  assert.equal(systemMessagesResult.rows[2].content, 'Creador Grupo Tests dio permisos de administracion a Miembro Uno Grupo Tests.');
  assert.equal(systemMessagesResult.rows[3].content, 'Miembro Uno Grupo Tests anadio a Miembro Extra Grupo Tests al grupo.');
  assert.equal(systemMessagesResult.rows[4].content, 'Miembro Uno Grupo Tests quito a Miembro Dos Grupo Tests del grupo.');
  assert.equal(systemMessagesResult.rows[5].content, 'Creador Grupo Tests transfirio la propiedad del grupo a Miembro Uno Grupo Tests.');
  assert.equal(systemMessagesResult.rows[6].content, 'Miembro Uno Grupo Tests quito los permisos de administracion a Creador Grupo Tests.');
  assert.equal(systemMessagesResult.rows[7].content, 'Miembro Uno Grupo Tests cerro el grupo.');
  assert.equal(systemMessagesResult.rows[8].content, 'Miembro Uno Grupo Tests reabrio el grupo.');
  assert.equal(systemMessagesResult.rows[9].content, 'Mensaje habilitado tras reapertura');
});
