const chatModel = require('../models/chat.model');
const userModel = require('../models/user.model');

function createValidationError(field, message) {
  const error = new Error(message);
  error.isValidationError = true;
  error.field = field;
  return error;
}

function createForbiddenError(message) {
  const error = new Error(message);
  error.statusCode = 403;
  error.isForbidden = true;
  return error;
}

function normalizeMemberIds(rawMembers) {
  const values = Array.isArray(rawMembers) ? rawMembers : rawMembers ? [rawMembers] : [];
  return [...new Set(values.map((value) => String(value).trim()).filter(Boolean))];
}

function getPrivateChatFormValues(input = {}) {
  return {
    recipientId: typeof input.recipientId === 'string' ? input.recipientId : '',
  };
}

function getGroupChatFormValues(input = {}) {
  return {
    name: typeof input.name === 'string' ? input.name.trim() : '',
    memberIds: normalizeMemberIds(input.memberIds),
  };
}

function getGroupConversationFormValues(input = {}) {
  return {
    name: typeof input.name === 'string' ? input.name.trim() : '',
  };
}

function getGroupParticipantFormValues(input = {}) {
  return {
    memberIds: normalizeMemberIds(input.memberIds),
  };
}

function getMessageFormValues(input = {}) {
  return {
    content: typeof input.content === 'string' ? input.content.trim() : '',
  };
}

function normalizeConversationListView(value) {
  return value === 'archivadas' ? 'archivadas' : 'activas';
}

function normalizeConversationFilters(input = {}) {
  const search = typeof input.search === 'string' ? input.search.trim().slice(0, 120) : '';
  const type = input.type === 'group' || input.type === 'private' ? input.type : 'all';
  const unreadOnly = ['1', 'true', 'on'].includes(String(input.unreadOnly || '').toLowerCase());

  return {
    search,
    type,
    unreadOnly,
  };
}

function canManageGroupConversation(conversation, currentUserId) {
  return Boolean(
    conversation &&
      conversation.type === 'group' &&
      (
        Number(conversation.created_by) === Number(currentUserId) ||
        Boolean(conversation.current_user_is_admin)
      )
  );
}

function canTransferGroupOwnership(conversation, currentUserId) {
  return Boolean(
    conversation &&
      conversation.type === 'group' &&
      Number(conversation.created_by) === Number(currentUserId)
  );
}

function formatSystemNames(names = []) {
  const normalizedNames = names.map((value) => String(value || '').trim()).filter(Boolean);

  if (!normalizedNames.length) {
    return '';
  }

  if (normalizedNames.length === 1) {
    return normalizedNames[0];
  }

  if (normalizedNames.length === 2) {
    return `${normalizedNames[0]} y ${normalizedNames[1]}`;
  }

  return `${normalizedNames.slice(0, -1).join(', ')} y ${normalizedNames[normalizedNames.length - 1]}`;
}

function buildGroupCreatedSystemMessage(actorFullName) {
  return `${actorFullName} creo el grupo.`;
}

function buildGroupRenamedSystemMessage(actorFullName, nextName) {
  return `${actorFullName} cambio el nombre del grupo a "${nextName}".`;
}

function buildParticipantsAddedSystemMessage(actorFullName, participantNames) {
  return `${actorFullName} anadio a ${formatSystemNames(participantNames)} al grupo.`;
}

function buildParticipantRemovedSystemMessage(actorFullName, participantName) {
  return `${actorFullName} quito a ${participantName} del grupo.`;
}

function buildParticipantPromotedToAdminSystemMessage(actorFullName, participantName) {
  return `${actorFullName} dio permisos de administracion a ${participantName}.`;
}

function buildParticipantRemovedFromAdminSystemMessage(actorFullName, participantName) {
  return `${actorFullName} quito los permisos de administracion a ${participantName}.`;
}

function buildGroupOwnershipTransferredSystemMessage(actorFullName, participantName) {
  return `${actorFullName} transfirio la propiedad del grupo a ${participantName}.`;
}

function buildGroupClosedSystemMessage(actorFullName) {
  return `${actorFullName} cerro el grupo.`;
}

function buildGroupReopenedSystemMessage(actorFullName) {
  return `${actorFullName} reabrio el grupo.`;
}

async function getUserDisplayName(userId) {
  const user = await userModel.findById(userId);
  return user && user.full_name ? user.full_name : 'Sistema';
}

async function getSelectableUsers(currentUserId) {
  return userModel.listActiveUsersExcluding(currentUserId);
}

async function getConversationList(currentUserId, options = {}) {
  return chatModel.listUserConversations(currentUserId, options);
}

async function getUnreadConversationCount(currentUserId) {
  return chatModel.countUserConversationsWithUnread(currentUserId);
}

async function getConversationThread(conversationId, currentUserId) {
  const conversation = await chatModel.findConversationByIdForUser(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  await chatModel.markConversationAsRead(conversationId, currentUserId);

  const [participants, messages] = await Promise.all([
    chatModel.listConversationParticipants(conversationId),
    chatModel.listConversationMessages(conversationId),
  ]);

  return {
    conversation: {
      ...conversation,
      unread_count: 0,
    },
    participants,
    messages,
  };
}

async function createOrGetPrivateConversation(recipientId, currentUser) {
  const recipient = await userModel.findById(recipientId);

  if (!recipient || !recipient.is_active || recipient.id === currentUser.id) {
    return null;
  }

  const result = await chatModel.createPrivateConversation(currentUser.id, recipient.id);
  const conversation = await chatModel.findConversationByIdForUser(result.id, currentUser.id);

  if (!conversation) {
    return null;
  }

  return {
    conversation,
    created: Boolean(result.created),
    recipientId: recipient.id,
  };
}

async function createGroupConversation(data, currentUser) {
  const memberIds = [...new Set((Array.isArray(data.memberIds) ? data.memberIds : [data.memberIds]).map(Number).filter(Boolean))];

  if (memberIds.includes(currentUser.id)) {
    const index = memberIds.indexOf(currentUser.id);
    memberIds.splice(index, 1);
  }

  const selectableUsers = await getSelectableUsers(currentUser.id);
  const selectableIds = new Set(selectableUsers.map((user) => user.id));
  const validMembers = memberIds.filter((memberId) => selectableIds.has(memberId));

  if (validMembers.length < 2) {
    return null;
  }

  const conversationId = await chatModel.createGroupConversation(data.name.trim(), currentUser.id, validMembers);
  await chatModel.insertSystemMessage(conversationId, currentUser.id, buildGroupCreatedSystemMessage(currentUser.fullName));
  const conversation = await chatModel.findConversationByIdForUser(conversationId, currentUser.id);

  if (!conversation) {
    return null;
  }

  return {
    conversation,
    created: true,
    recipientIds: validMembers,
    memberCount: validMembers.length + 1,
  };
}

async function getConversationInboxItem(conversationId, currentUserId) {
  return chatModel.findConversationInboxItemForUser(conversationId, currentUserId);
}

async function archiveConversationForUser(conversationId, currentUserId) {
  const conversation = await chatModel.findConversationByIdForUser(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  if (conversation.archived_at) {
    throw createValidationError('conversationId', 'La conversacion ya estaba archivada para ti.');
  }

  await chatModel.archiveConversationForUser(conversationId, currentUserId);
  return true;
}

async function unarchiveConversationForUser(conversationId, currentUserId) {
  const conversation = await chatModel.findConversationByIdForUser(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  if (!conversation.archived_at) {
    throw createValidationError('conversationId', 'La conversacion ya estaba activa para ti.');
  }

  await chatModel.unarchiveConversationForUser(conversationId, currentUserId);
  return true;
}

async function getAddableGroupUsers(conversationId, currentUserId) {
  const conversation = await chatModel.findConversationByIdForUser(conversationId, currentUserId);

  if (!conversation || conversation.type !== 'group') {
    return [];
  }

  const [participants, selectableUsers] = await Promise.all([
    chatModel.listConversationParticipants(conversationId),
    getSelectableUsers(currentUserId),
  ]);
  const participantIds = new Set(participants.map((participant) => participant.id));

  return selectableUsers.filter((user) => !participantIds.has(user.id));
}

async function getManageableGroupConversation(conversationId, currentUserId) {
  const conversation = await chatModel.findConversationByIdForUser(conversationId, currentUserId);

  if (!conversation || conversation.type !== 'group') {
    return null;
  }

  if (conversation.archived_at) {
    throw createValidationError('conversationId', 'La conversacion esta archivada para ti. Reactivala antes de gestionarla.');
  }

  if (!canManageGroupConversation(conversation, currentUserId)) {
    throw createForbiddenError('Solo la persona creadora o una administradora del grupo puede gestionarlo.');
  }

  return conversation;
}

async function getOwnedGroupConversation(conversationId, currentUserId) {
  const conversation = await getManageableGroupConversation(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  if (!canTransferGroupOwnership(conversation, currentUserId)) {
    throw createForbiddenError('Solo la persona propietaria actual puede transferir el grupo.');
  }

  return conversation;
}

async function renameGroupConversation(conversationId, name, currentUserId) {
  const conversation = await getManageableGroupConversation(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  const trimmedName = String(name || '').trim();
  const actorFullName = await getUserDisplayName(currentUserId);

  if (!trimmedName) {
    throw createValidationError('name', 'Debes indicar un nombre para el grupo.');
  }

  if (trimmedName === String(conversation.name || '').trim()) {
    throw createValidationError('name', 'El grupo ya tiene ese nombre.');
  }

  await chatModel.renameGroupConversation(conversationId, trimmedName);
  await chatModel.insertSystemMessage(
    conversationId,
    currentUserId,
    buildGroupRenamedSystemMessage(actorFullName, trimmedName)
  );

  return {
    conversation: await chatModel.findConversationByIdForUser(conversationId, currentUserId),
    participantIds: await chatModel.listConversationParticipantIds(conversationId),
  };
}

async function addGroupParticipants(conversationId, memberIds, currentUserId) {
  const conversation = await getManageableGroupConversation(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  const normalizedIds = [...new Set((Array.isArray(memberIds) ? memberIds : [memberIds]).map(Number).filter(Number.isInteger))];

  if (!normalizedIds.length) {
    throw createValidationError('memberIds', 'Debes seleccionar al menos un usuario para anadirlo al grupo.');
  }

  const [participants, addableUsers] = await Promise.all([
    chatModel.listConversationParticipants(conversationId),
    getAddableGroupUsers(conversationId, currentUserId),
  ]);
  const currentParticipantIds = new Set(participants.map((participant) => participant.id));
  const addableIds = new Set(addableUsers.map((user) => user.id));
  const addedUsers = addableUsers.filter((user) => normalizedIds.includes(user.id));
  const actorFullName = participants.find((participant) => participant.id === currentUserId)?.full_name || (await getUserDisplayName(currentUserId));

  if (normalizedIds.some((memberId) => currentParticipantIds.has(memberId))) {
    throw createValidationError('memberIds', 'Al menos uno de los usuarios seleccionados ya forma parte del grupo.');
  }

  if (normalizedIds.some((memberId) => !addableIds.has(memberId))) {
    throw createValidationError('memberIds', 'Los participantes seleccionados no son validos o no estan disponibles.');
  }

  await chatModel.addConversationParticipants(conversationId, normalizedIds);
  await chatModel.insertSystemMessage(
    conversationId,
    currentUserId,
    buildParticipantsAddedSystemMessage(actorFullName, addedUsers.map((user) => user.full_name))
  );

  return {
    conversation: await chatModel.findConversationByIdForUser(conversationId, currentUserId),
    addedUserIds: normalizedIds,
    addedParticipants: addedUsers,
    participantIds: await chatModel.listConversationParticipantIds(conversationId),
  };
}

async function removeGroupParticipant(conversationId, participantId, currentUserId) {
  const conversation = await getManageableGroupConversation(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  const numericParticipantId = Number(participantId);

  if (!Number.isInteger(numericParticipantId) || numericParticipantId <= 0) {
    throw createValidationError('participantId', 'El participante seleccionado no es valido.');
  }

  if (numericParticipantId === Number(conversation.created_by)) {
    throw createValidationError('participantId', 'No puedes quitar a la persona propietaria del grupo.');
  }

  const participants = await chatModel.listConversationParticipants(conversationId);
  const targetParticipant = participants.find((participant) => participant.id === numericParticipantId);
  const actorFullName = participants.find((participant) => participant.id === currentUserId)?.full_name || (await getUserDisplayName(currentUserId));

  if (!targetParticipant) {
    throw createValidationError('participantId', 'La persona seleccionada ya no forma parte del grupo.');
  }

  await chatModel.insertSystemMessage(
    conversationId,
    currentUserId,
    buildParticipantRemovedSystemMessage(actorFullName, targetParticipant.full_name)
  );
  await chatModel.removeConversationParticipant(conversationId, numericParticipantId);

  return {
    conversation: await chatModel.findConversationByIdForUser(conversationId, currentUserId),
    removedUserId: numericParticipantId,
    removedParticipant: targetParticipant,
    participantIds: await chatModel.listConversationParticipantIds(conversationId),
  };
}

async function promoteGroupAdmin(conversationId, participantId, currentUserId) {
  const conversation = await getManageableGroupConversation(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  const numericParticipantId = Number(participantId);

  if (!Number.isInteger(numericParticipantId) || numericParticipantId <= 0) {
    throw createValidationError('participantId', 'El participante seleccionado no es valido.');
  }

  const participants = await chatModel.listConversationParticipants(conversationId);
  const targetParticipant = participants.find((participant) => participant.id === numericParticipantId);
  const actorFullName = participants.find((participant) => participant.id === currentUserId)?.full_name || (await getUserDisplayName(currentUserId));

  if (!targetParticipant) {
    throw createValidationError('participantId', 'La persona seleccionada ya no forma parte del grupo.');
  }

  if (numericParticipantId === Number(conversation.created_by)) {
    throw createValidationError('participantId', 'La persona propietaria ya puede gestionar el grupo.');
  }

  if (targetParticipant.is_admin) {
    throw createValidationError('participantId', 'La persona seleccionada ya es administradora del grupo.');
  }

  await chatModel.setConversationParticipantAdminStatus(conversationId, numericParticipantId, true);
  await chatModel.insertSystemMessage(
    conversationId,
    currentUserId,
    buildParticipantPromotedToAdminSystemMessage(actorFullName, targetParticipant.full_name)
  );

  return {
    conversation: await chatModel.findConversationByIdForUser(conversationId, currentUserId),
    participantIds: await chatModel.listConversationParticipantIds(conversationId),
    participant: targetParticipant,
  };
}

async function revokeGroupAdmin(conversationId, participantId, currentUserId) {
  const conversation = await getManageableGroupConversation(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  const numericParticipantId = Number(participantId);

  if (!Number.isInteger(numericParticipantId) || numericParticipantId <= 0) {
    throw createValidationError('participantId', 'El participante seleccionado no es valido.');
  }

  if (numericParticipantId === Number(conversation.created_by)) {
    throw createValidationError('participantId', 'No puedes quitar la administracion a la persona propietaria del grupo.');
  }

  const participants = await chatModel.listConversationParticipants(conversationId);
  const targetParticipant = participants.find((participant) => participant.id === numericParticipantId);
  const actorFullName = participants.find((participant) => participant.id === currentUserId)?.full_name || (await getUserDisplayName(currentUserId));

  if (!targetParticipant) {
    throw createValidationError('participantId', 'La persona seleccionada ya no forma parte del grupo.');
  }

  if (!targetParticipant.is_admin) {
    throw createValidationError('participantId', 'La persona seleccionada no tiene permisos de administracion.');
  }

  await chatModel.setConversationParticipantAdminStatus(conversationId, numericParticipantId, false);
  await chatModel.insertSystemMessage(
    conversationId,
    currentUserId,
    buildParticipantRemovedFromAdminSystemMessage(actorFullName, targetParticipant.full_name)
  );

  return {
    conversation: await chatModel.findConversationByIdForUser(conversationId, currentUserId),
    participantIds: await chatModel.listConversationParticipantIds(conversationId),
    participant: targetParticipant,
  };
}

async function transferGroupOwnership(conversationId, nextOwnerId, currentUserId) {
  const conversation = await getOwnedGroupConversation(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  const numericNextOwnerId = Number(nextOwnerId);

  if (!Number.isInteger(numericNextOwnerId) || numericNextOwnerId <= 0) {
    throw createValidationError('ownerId', 'La persona seleccionada no es valida.');
  }

  if (numericNextOwnerId === Number(conversation.created_by)) {
    throw createValidationError('ownerId', 'La persona seleccionada ya es la propietaria del grupo.');
  }

  const participants = await chatModel.listConversationParticipants(conversationId);
  const targetParticipant = participants.find((participant) => participant.id === numericNextOwnerId);
  const actorFullName = participants.find((participant) => participant.id === currentUserId)?.full_name || (await getUserDisplayName(currentUserId));

  if (!targetParticipant) {
    throw createValidationError('ownerId', 'La persona seleccionada debe formar parte del grupo.');
  }

  await chatModel.transferConversationOwnership(conversationId, numericNextOwnerId);
  await chatModel.insertSystemMessage(
    conversationId,
    currentUserId,
    buildGroupOwnershipTransferredSystemMessage(actorFullName, targetParticipant.full_name)
  );

  return {
    conversation: await chatModel.findConversationByIdForUser(conversationId, currentUserId),
    participantIds: await chatModel.listConversationParticipantIds(conversationId),
    nextOwner: targetParticipant,
  };
}

async function closeGroupConversation(conversationId, currentUserId) {
  const conversation = await getManageableGroupConversation(conversationId, currentUserId);
  const actorFullName = await getUserDisplayName(currentUserId);

  if (!conversation) {
    return null;
  }

  if (conversation.is_closed) {
    throw createValidationError('conversationId', 'El grupo ya estaba cerrado.');
  }

  await chatModel.closeConversation(conversationId, currentUserId);
  await chatModel.insertSystemMessage(
    conversationId,
    currentUserId,
    buildGroupClosedSystemMessage(actorFullName)
  );

  return {
    conversation: await chatModel.findConversationByIdForUser(conversationId, currentUserId),
    participantIds: await chatModel.listConversationParticipantIds(conversationId),
  };
}

async function reopenGroupConversation(conversationId, currentUserId) {
  const conversation = await getManageableGroupConversation(conversationId, currentUserId);
  const actorFullName = await getUserDisplayName(currentUserId);

  if (!conversation) {
    return null;
  }

  if (!conversation.is_closed) {
    throw createValidationError('conversationId', 'El grupo ya estaba abierto.');
  }

  await chatModel.reopenConversation(conversationId);
  await chatModel.insertSystemMessage(
    conversationId,
    currentUserId,
    buildGroupReopenedSystemMessage(actorFullName)
  );

  return {
    conversation: await chatModel.findConversationByIdForUser(conversationId, currentUserId),
    participantIds: await chatModel.listConversationParticipantIds(conversationId),
  };
}

async function sendMessage(conversationId, currentUserId, content) {
  const conversation = await chatModel.findConversationByIdForUser(conversationId, currentUserId);

  if (!conversation) {
    return null;
  }

  if (conversation.archived_at) {
    throw createValidationError('content', 'La conversacion esta archivada para ti. Reactivala antes de enviar mensajes.');
  }

  if (conversation.type === 'group' && conversation.is_closed) {
    throw createValidationError('content', 'El grupo esta cerrado y no admite nuevos mensajes.');
  }

  const trimmedContent = content.trim();
  const messageId = await chatModel.insertMessage(conversationId, currentUserId, trimmedContent);
  const [message, recipientIds] = await Promise.all([
    chatModel.findMessageByIdForConversation(messageId, conversationId),
    chatModel.listConversationRecipientIds(conversationId, currentUserId),
  ]);

  if (!message) {
    return {
      conversation,
      recipientIds,
      message: {
        id: messageId,
        conversation_id: conversationId,
        content: trimmedContent,
        created_at: new Date().toISOString(),
        sender_id: currentUserId,
      },
    };
  }

  return {
    conversation,
    recipientIds,
    message,
  };
}

module.exports = {
  getPrivateChatFormValues,
  getGroupChatFormValues,
  getGroupConversationFormValues,
  getGroupParticipantFormValues,
  getMessageFormValues,
  normalizeConversationListView,
  normalizeConversationFilters,
  canManageGroupConversation,
  getSelectableUsers,
  getConversationList,
  getUnreadConversationCount,
  getConversationThread,
  getConversationInboxItem,
  archiveConversationForUser,
  unarchiveConversationForUser,
  getAddableGroupUsers,
  createOrGetPrivateConversation,
  createGroupConversation,
  renameGroupConversation,
  addGroupParticipants,
  removeGroupParticipant,
  promoteGroupAdmin,
  revokeGroupAdmin,
  transferGroupOwnership,
  closeGroupConversation,
  reopenGroupConversation,
  sendMessage,
};
