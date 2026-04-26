const { matchedData, validationResult } = require('express-validator');

const chatService = require('../services/chat.service');
const realtimeService = require('../services/realtime.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function getSingleFieldError(error) {
  if (!error || !error.field) {
    return {};
  }

  return {
    [error.field]: { msg: error.message },
  };
}

function parseConversationId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function parseUserId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function isValidationError(error) {
  return Boolean(error && error.isValidationError);
}

function isForbiddenError(error) {
  return Boolean(error && error.statusCode === 403);
}

function renderChatNotFound(res) {
  return res.status(404).render('errors/404', {
    pageTitle: 'Conversacion no encontrada',
  });
}

function renderMessagingView(res, data, statusCode = 200) {
  return res.status(statusCode).render('messages/index', {
    pageTitle: 'Mensajería interna',
    conversations: data.conversations,
    conversationFilters: data.conversationFilters || chatService.normalizeConversationFilters({}),
    conversationListQuery: data.conversationListQuery || '',
    activeConversation: data.activeConversation || null,
    participants: data.participants || [],
    messages: data.messages || [],
    messageValues: data.messageValues || chatService.getMessageFormValues(),
    messageErrors: data.messageErrors || {},
    currentConversationView: data.currentConversationView || 'activas',
    canManageGroup: Boolean(data.canManageGroup),
    addableUsers: data.addableUsers || [],
    groupValues:
      data.groupValues || chatService.getGroupConversationFormValues(data.activeConversation || {}),
    groupErrors: data.groupErrors || {},
    participantValues: data.participantValues || chatService.getGroupParticipantFormValues(),
    participantErrors: data.participantErrors || {},
  });
}

function wantsJson(req) {
  return req.xhr || req.headers.accept === 'application/json' || String(req.headers.accept || '').includes('application/json');
}

function getConversationListView(req) {
  return chatService.normalizeConversationListView(req.query.view);
}

function getConversationFilters(req) {
  return chatService.normalizeConversationFilters(req.query);
}

function buildMessagingListQuery(view, filters = {}) {
  const query = new URLSearchParams();

  if (view === 'archivadas') {
    query.set('view', 'archivadas');
  }

  if (filters.search) {
    query.set('search', filters.search);
  }

  if (filters.type && filters.type !== 'all') {
    query.set('type', filters.type);
  }

  if (filters.unreadOnly) {
    query.set('unreadOnly', '1');
  }

  return query.toString();
}

function buildFlashAction(label, href, method = 'get', fields = {}) {
  return {
    label,
    href,
    method,
    fields,
  };
}

function buildFlashMessage(title, message, action = null) {
  return {
    title,
    message,
    action,
  };
}

function mapConversationForRealtime(conversation) {
  if (!conversation) {
    return null;
  }

  return {
    id: conversation.id,
    type: conversation.type,
    name: conversation.name,
    createdBy: conversation.created_by,
    createdAt: conversation.created_at,
    updatedAt: conversation.updated_at,
    lastMessageAt: conversation.last_message_at,
    displayName: conversation.display_name,
    displayAvatarUrl: conversation.display_avatar_url,
    participantCount: conversation.participant_count,
    lastMessageContent: conversation.last_message_content,
    lastMessageCreatedAt: conversation.last_message_created_at,
    unreadCount: conversation.unread_count,
    isClosed: Boolean(conversation.is_closed),
    archivedAt: conversation.archived_at || null,
  };
}

async function publishConversationEventToUsers(userIds, eventName, conversationId) {
  if (!Array.isArray(userIds) || !userIds.length) {
    return;
  }

  const recipientInboxItems = await Promise.all(
    userIds.map((userId) => chatService.getConversationInboxItem(conversationId, userId))
  );

  await Promise.all(
    recipientInboxItems.map(async (recipientInboxItem, index) => {
      if (!recipientInboxItem) {
        return;
      }

      try {
        await realtimeService.publishToUsers([userIds[index]], eventName, {
          conversation: mapConversationForRealtime(recipientInboxItem),
        });
      } catch (publishError) {
        console.warn(`No se pudo publicar el evento realtime ${eventName}:`, publishError.message || publishError);
      }
    })
  );
}

async function publishConversationRemoved(userIds, conversationId) {
  if (!Array.isArray(userIds) || !userIds.length) {
    return;
  }

  try {
    await realtimeService.publishToUsers(userIds, 'conversation:removed', {
      conversationId,
    });
  } catch (publishError) {
    console.warn('No se pudo publicar el evento realtime de conversacion eliminada:', publishError.message || publishError);
  }
}

async function getConversationRenderData(
  conversationId,
  currentUserId,
  currentConversationView = 'activas',
  currentConversationFilters = chatService.normalizeConversationFilters({})
) {
  const thread = await chatService.getConversationThread(conversationId, currentUserId);

  if (!thread) {
    return null;
  }

  const effectiveConversationView = thread.conversation.archived_at ? 'archivadas' : currentConversationView;
  const effectiveConversationFilters = effectiveConversationView === 'archivadas'
    ? { ...currentConversationFilters, unreadOnly: false }
    : currentConversationFilters;
  const conversations = await chatService.getConversationList(currentUserId, {
    archivedOnly: effectiveConversationView === 'archivadas',
    type: effectiveConversationFilters.type,
    search: effectiveConversationFilters.search,
    unreadOnly: effectiveConversationFilters.unreadOnly,
  });
  const canManageGroup = chatService.canManageGroupConversation(thread.conversation, currentUserId);
  const addableUsers = canManageGroup ? await chatService.getAddableGroupUsers(conversationId, currentUserId) : [];

  return {
    conversations,
    activeConversation: thread.conversation,
    participants: thread.participants,
    messages: thread.messages,
    canManageGroup,
    addableUsers,
    currentConversationView: effectiveConversationView,
    conversationFilters: effectiveConversationFilters,
    conversationListQuery: buildMessagingListQuery(effectiveConversationView, effectiveConversationFilters),
  };
}

async function renderConversationPage(
  req,
  res,
  conversationId,
  {
    messageValues,
    messageErrors,
    groupValues,
    groupErrors,
    participantValues,
    participantErrors,
  } = {},
  statusCode = 200
) {
  const data = await getConversationRenderData(
    conversationId,
    req.session.user.id,
    getConversationListView(req),
    getConversationFilters(req)
  );

  if (!data) {
    return renderChatNotFound(res);
  }

  res.locals.sidebarUnreadConversationsCount = await chatService.getUnreadConversationCount(req.session.user.id);
  res.locals.topbarUnreadConversationsCount = res.locals.sidebarUnreadConversationsCount;

  return renderMessagingView(
    res,
    {
      ...data,
      messageValues,
      messageErrors,
      groupValues,
      groupErrors,
      participantValues,
      participantErrors,
      currentConversationView: data.currentConversationView,
      conversationFilters: data.conversationFilters,
      conversationListQuery: data.conversationListQuery,
    },
    statusCode
  );
}

async function listMessaging(req, res, next) {
  try {
    const currentConversationView = getConversationListView(req);
    const conversationFilters = currentConversationView === 'archivadas'
      ? { ...getConversationFilters(req), unreadOnly: false }
      : getConversationFilters(req);
    const conversations = await chatService.getConversationList(req.session.user.id, {
      archivedOnly: currentConversationView === 'archivadas',
      type: conversationFilters.type,
      search: conversationFilters.search,
      unreadOnly: conversationFilters.unreadOnly,
    });

    return renderMessagingView(res, {
      conversations,
      currentConversationView,
      conversationFilters,
      conversationListQuery: buildMessagingListQuery(currentConversationView, conversationFilters),
    });
  } catch (error) {
    return next(error);
  }
}

async function showConversation(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);

    if (!conversationId) {
      return renderChatNotFound(res);
    }

    return renderConversationPage(req, res, conversationId);
  } catch (error) {
    return next(error);
  }
}

async function archiveConversation(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);

    if (!conversationId) {
      return renderChatNotFound(res);
    }

    const result = await chatService.archiveConversationForUser(conversationId, req.session.user.id);

    if (!result) {
      return renderChatNotFound(res);
    }

    req.flash(
      'success',
      buildFlashMessage(
        'Conversación archivada',
        'Solo se ha ocultado para ti. El resto de participantes sigue viendola y puedes recuperarla cuando quieras.',
        buildFlashAction('Deshacer', `/mensajeria/${conversationId}/desarchivar`, 'post')
      )
    );
    return res.redirect('/mensajeria');
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if (isValidationError(error) && conversationId) {
      req.flash('error', error.message);
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    return next(error);
  }
}

async function unarchiveConversation(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);

    if (!conversationId) {
      return renderChatNotFound(res);
    }

    const result = await chatService.unarchiveConversationForUser(conversationId, req.session.user.id);

    if (!result) {
      return renderChatNotFound(res);
    }

    req.flash(
      'success',
      buildFlashMessage(
        'Conversación reactivada',
        'El chat vuelve a tu bandeja activa y ya puedes escribir o gestionarlo con normalidad.',
        buildFlashAction('Abrir chat', `/mensajeria/${conversationId}`)
      )
    );
    return res.redirect(`/mensajeria/${conversationId}`);
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if (isValidationError(error) && conversationId) {
      req.flash('error', error.message);
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    return next(error);
  }
}

async function showNewPrivateChat(req, res, next) {
  try {
    const selectableUsers = await chatService.getSelectableUsers(req.session.user.id);

    return res.render('messages/new-private', {
      pageTitle: 'Nuevo chat privado',
      selectableUsers,
      values: chatService.getPrivateChatFormValues(),
      fieldErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function createPrivateChat(req, res, next) {
  try {
    const selectableUsers = await chatService.getSelectableUsers(req.session.user.id);
    const errors = validationResult(req);
    const values = chatService.getPrivateChatFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('messages/new-private', {
        pageTitle: 'Nuevo chat privado',
        selectableUsers,
        values,
        fieldErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await chatService.createOrGetPrivateConversation(Number(data.recipientId), req.session.user);

    if (!result || !result.conversation) {
      return res.status(422).render('messages/new-private', {
        pageTitle: 'Nuevo chat privado',
        selectableUsers,
        values,
        fieldErrors: {
          recipientId: { msg: 'Debes seleccionar un usuario válido para iniciar la conversación.' },
        },
      });
    }

    if (result.created && Number.isInteger(result.recipientId)) {
      const recipientInboxItem = await chatService.getConversationInboxItem(result.conversation.id, result.recipientId);

      if (recipientInboxItem) {
        try {
          await realtimeService.publishToUsers([result.recipientId], 'conversation:new', {
            conversation: mapConversationForRealtime(recipientInboxItem),
          });
        } catch (publishError) {
          console.warn('No se pudo publicar el evento realtime de nueva conversación privada:', publishError.message || publishError);
        }
      }
    }

    return res.redirect(`/mensajeria/${result.conversation.id}`);
  } catch (error) {
    return next(error);
  }
}

async function getUnreadConversationCount(req, res, next) {
  try {
    const unreadConversationsCount = await chatService.getUnreadConversationCount(req.session.user.id);

    return res.json({
      ok: true,
      unreadConversationsCount,
    });
  } catch (error) {
    return next(error);
  }
}

async function showNewGroup(req, res, next) {
  try {
    const selectableUsers = await chatService.getSelectableUsers(req.session.user.id);

    return res.render('messages/new-group', {
      pageTitle: 'Nuevo grupo',
      selectableUsers,
      values: chatService.getGroupChatFormValues(),
      fieldErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function createGroup(req, res, next) {
  try {
    const selectableUsers = await chatService.getSelectableUsers(req.session.user.id);
    const errors = validationResult(req);
    const values = chatService.getGroupChatFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('messages/new-group', {
        pageTitle: 'Nuevo grupo',
        selectableUsers,
        values,
        fieldErrors: getFieldErrors(req),
      });
    }

    const matched = matchedData(req, { locations: ['body'] });
    const formValues = chatService.getGroupChatFormValues(req.body);
    const data = {
      name: matched.name,
      memberIds: formValues.memberIds,
    };
    const result = await chatService.createGroupConversation(data, req.session.user);

    if (!result || !result.conversation) {
      return res.status(422).render('messages/new-group', {
        pageTitle: 'Nuevo grupo',
        selectableUsers,
        values,
        fieldErrors: {
          memberIds: { msg: 'Debes seleccionar al menos dos usuarios activos para crear un grupo.' },
        },
      });
    }

    if (Array.isArray(result.recipientIds) && result.recipientIds.length) {
      await publishConversationEventToUsers(result.recipientIds, 'conversation:new', result.conversation.id);
    }

    req.flash(
      'success',
      buildFlashMessage(
        'Grupo creado',
        `El grupo ya esta listo con ${result.memberCount} participantes iniciales. Puedes empezar a escribir o ajustar su moderacion.`
      )
    );
    return res.redirect(`/mensajeria/${result.conversation.id}`);
  } catch (error) {
    return next(error);
  }
}

async function updateGroup(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);

    if (!conversationId) {
      return renderChatNotFound(res);
    }

    const errors = validationResult(req);
    const values = chatService.getGroupConversationFormValues(req.body);

    if (!errors.isEmpty()) {
      return renderConversationPage(
        req,
        res,
        conversationId,
        {
          groupValues: values,
          groupErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await chatService.renameGroupConversation(conversationId, data.name, req.session.user.id);

    if (!result || !result.conversation) {
      return renderChatNotFound(res);
    }

    await publishConversationEventToUsers(result.participantIds, 'conversation:updated', conversationId);
    req.flash(
      'success',
      buildFlashMessage(
        'Grupo actualizado',
        `El grupo ahora se muestra como "${result.conversation.name}".`
      )
    );
    return res.redirect(`/mensajeria/${conversationId}`);
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if (isValidationError(error) && conversationId) {
      return renderConversationPage(
        req,
        res,
        conversationId,
        {
          groupValues: chatService.getGroupConversationFormValues(req.body),
          groupErrors: getSingleFieldError(error),
        },
        422
      );
    }

    if (isForbiddenError(error) && conversationId) {
      req.flash('error', error.message);
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    return next(error);
  }
}

async function addGroupParticipants(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);

    if (!conversationId) {
      return renderChatNotFound(res);
    }

    const errors = validationResult(req);
    const values = chatService.getGroupParticipantFormValues(req.body);

    if (!errors.isEmpty()) {
      return renderConversationPage(
        req,
        res,
        conversationId,
        {
          participantValues: values,
          participantErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await chatService.addGroupParticipants(conversationId, values.memberIds.length ? values.memberIds : data.memberIds, req.session.user.id);

    if (!result || !result.conversation) {
      return renderChatNotFound(res);
    }

    if (result.addedUserIds.length) {
      await publishConversationEventToUsers(result.addedUserIds, 'conversation:new', conversationId);
    }

    await publishConversationEventToUsers(
      result.participantIds.filter((userId) => !result.addedUserIds.includes(userId)),
      'conversation:updated',
      conversationId
    );
    req.flash(
      'success',
      buildFlashMessage(
        result.addedParticipants.length === 1 ? 'Participante anadido' : 'Participantes anadidos',
        result.addedParticipants.length === 1
          ? `${result.addedParticipants[0].full_name} ya forma parte del grupo.`
          : `Se han anadido ${result.addedParticipants.length} participantes nuevos al grupo.`
      )
    );
    return res.redirect(`/mensajeria/${conversationId}`);
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if (isValidationError(error) && conversationId) {
      return renderConversationPage(
        req,
        res,
        conversationId,
        {
          participantValues: chatService.getGroupParticipantFormValues(req.body),
          participantErrors: getSingleFieldError(error),
        },
        422
      );
    }

    if (isForbiddenError(error) && conversationId) {
      req.flash('error', error.message);
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    return next(error);
  }
}

async function removeGroupParticipant(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);
    const participantId = parseUserId(req.params.userId);

    if (!conversationId || !participantId) {
      return renderChatNotFound(res);
    }

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      req.flash('error', 'El participante seleccionado no es valido.');
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    const result = await chatService.removeGroupParticipant(conversationId, participantId, req.session.user.id);

    if (!result || !result.conversation) {
      return renderChatNotFound(res);
    }

    await publishConversationRemoved([result.removedUserId], conversationId);
    await publishConversationEventToUsers(result.participantIds, 'conversation:updated', conversationId);
    req.flash(
      'success',
      buildFlashMessage(
        'Participante eliminado',
        `${result.removedParticipant.full_name} ya no forma parte del grupo. Si hace falta, puedes volver a anadirlo desde la gestion de participantes.`
      )
    );
    return res.redirect(`/mensajeria/${conversationId}`);
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if ((isValidationError(error) || isForbiddenError(error)) && conversationId) {
      req.flash('error', error.message);
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    return next(error);
  }
}

async function promoteGroupAdmin(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);
    const participantId = parseUserId(req.params.userId);

    if (!conversationId || !participantId) {
      return renderChatNotFound(res);
    }

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      req.flash('error', 'El participante seleccionado no es valido.');
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    const result = await chatService.promoteGroupAdmin(conversationId, participantId, req.session.user.id);

    if (!result || !result.conversation) {
      return renderChatNotFound(res);
    }

    await publishConversationEventToUsers(result.participantIds, 'conversation:updated', conversationId);
    req.flash(
      'success',
      buildFlashMessage(
        'Permisos actualizados',
        `${result.participant.full_name} ya puede administrar el grupo, gestionar participantes y reabrirlo o cerrarlo si hace falta.`
      )
    );
    return res.redirect(`/mensajeria/${conversationId}`);
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if ((isValidationError(error) || isForbiddenError(error)) && conversationId) {
      req.flash('error', error.message);
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    return next(error);
  }
}

async function revokeGroupAdmin(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);
    const participantId = parseUserId(req.params.userId);

    if (!conversationId || !participantId) {
      return renderChatNotFound(res);
    }

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      req.flash('error', 'El participante seleccionado no es valido.');
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    const result = await chatService.revokeGroupAdmin(conversationId, participantId, req.session.user.id);

    if (!result || !result.conversation) {
      return renderChatNotFound(res);
    }

    await publishConversationEventToUsers(result.participantIds, 'conversation:updated', conversationId);
    req.flash(
      'success',
      buildFlashMessage(
        'Permisos actualizados',
        `${result.participant.full_name} ya no tiene permisos de administración en este grupo.`
      )
    );
    return res.redirect(`/mensajeria/${conversationId}`);
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if ((isValidationError(error) || isForbiddenError(error)) && conversationId) {
      req.flash('error', error.message);
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    return next(error);
  }
}

async function transferGroupOwnership(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);

    if (!conversationId) {
      return renderChatNotFound(res);
    }

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      req.flash('error', 'Debes seleccionar una persona válida para transferir la propiedad.');
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await chatService.transferGroupOwnership(conversationId, data.ownerId, req.session.user.id);

    if (!result || !result.conversation) {
      return renderChatNotFound(res);
    }

    await publishConversationEventToUsers(result.participantIds, 'conversation:updated', conversationId);
    req.flash(
      'success',
      buildFlashMessage(
        'Propiedad transferida',
        `${result.nextOwner.full_name} pasa a ser la persona propietaria del grupo. El resto de permisos de administración se mantiene tal como estaba.`
      )
    );
    return res.redirect(`/mensajeria/${conversationId}`);
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if ((isValidationError(error) || isForbiddenError(error)) && conversationId) {
      req.flash('error', error.message);
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    return next(error);
  }
}

async function closeGroup(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);

    if (!conversationId) {
      return renderChatNotFound(res);
    }

    const result = await chatService.closeGroupConversation(conversationId, req.session.user.id);

    if (!result || !result.conversation) {
      return renderChatNotFound(res);
    }

    await publishConversationEventToUsers(result.participantIds, 'conversation:updated', conversationId);
    req.flash(
      'warning',
      buildFlashMessage(
        'Grupo cerrado',
        'El historial sigue visible, pero nadie puede enviar mensajes hasta que una persona administradora lo reabra.',
        buildFlashAction('Reabrir ahora', `/mensajeria/${conversationId}/reabrir`, 'post')
      )
    );
    return res.redirect(`/mensajeria/${conversationId}`);
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if ((isValidationError(error) || isForbiddenError(error)) && conversationId) {
      req.flash('error', error.message);
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    return next(error);
  }
}

async function reopenGroup(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);

    if (!conversationId) {
      return renderChatNotFound(res);
    }

    const result = await chatService.reopenGroupConversation(conversationId, req.session.user.id);

    if (!result || !result.conversation) {
      return renderChatNotFound(res);
    }

    await publishConversationEventToUsers(result.participantIds, 'conversation:updated', conversationId);
    req.flash(
      'success',
      buildFlashMessage(
        'Grupo reabierto',
        'El grupo vuelve a admitir mensajes nuevos para todas las personas participantes.'
      )
    );
    return res.redirect(`/mensajeria/${conversationId}`);
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if ((isValidationError(error) || isForbiddenError(error)) && conversationId) {
      req.flash('error', error.message);
      return res.redirect(`/mensajeria/${conversationId}`);
    }

    return next(error);
  }
}

async function sendMessage(req, res, next) {
  try {
    const conversationId = parseConversationId(req.params.id);

    if (!conversationId) {
      return renderChatNotFound(res);
    }

    const errors = validationResult(req);
    const expectsJson = wantsJson(req);

    if (!errors.isEmpty()) {
      if (expectsJson) {
        return res.status(422).json({
          ok: false,
          fieldErrors: getFieldErrors(req),
        });
      }

      return renderConversationPage(
        req,
        res,
        conversationId,
        {
          messageValues: chatService.getMessageFormValues(req.body),
          messageErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    const sendResult = await chatService.sendMessage(conversationId, req.session.user.id, data.content);

    if (!sendResult || !sendResult.conversation) {
      return renderChatNotFound(res);
    }

    const message = sendResult.message || null;
    const recipientIds = sendResult.recipientIds || [];

    if (message && recipientIds.length) {
      try {
        await realtimeService.publishToUsers(recipientIds, 'message:new', {
          message: {
            id: message.id,
            conversationId,
            content: message.content,
            createdAt: message.created_at,
            senderId: message.sender_id,
            senderName: message.sender_name || req.session.user.fullName,
            senderProfilePhotoUrl: message.sender_profile_photo_url || null,
          },
        });
      } catch (publishError) {
        console.warn('No se pudo publicar el evento realtime de mensajeria:', publishError.message || publishError);
      }
    }

    if (expectsJson) {
      return res.json({
        ok: true,
        message: {
          id: message ? message.id : null,
          conversationId,
          content: message ? message.content : data.content,
          createdAt: message ? message.created_at : new Date().toISOString(),
          senderId: req.session.user.id,
          senderName: req.session.user.fullName,
          senderProfilePhotoUrl: req.session.user.profilePhotoUrl || null,
        },
      });
    }

    return res.redirect(`/mensajeria/${conversationId}`);
  } catch (error) {
    const conversationId = parseConversationId(req.params.id);

    if (isValidationError(error) && conversationId) {
      if (wantsJson(req)) {
        return res.status(422).json({
          ok: false,
          fieldErrors: getSingleFieldError(error),
        });
      }

      return renderConversationPage(
        req,
        res,
        conversationId,
        {
          messageValues: chatService.getMessageFormValues(req.body),
          messageErrors: getSingleFieldError(error),
        },
        422
      );
    }

    return next(error);
  }
}

module.exports = {
  listMessaging,
  getUnreadConversationCount,
  showConversation,
  archiveConversation,
  unarchiveConversation,
  showNewPrivateChat,
  createPrivateChat,
  showNewGroup,
  createGroup,
  updateGroup,
  addGroupParticipants,
  removeGroupParticipant,
  promoteGroupAdmin,
  revokeGroupAdmin,
  transferGroupOwnership,
  closeGroup,
  reopenGroup,
  sendMessage,
};
