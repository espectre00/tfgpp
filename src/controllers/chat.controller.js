const { matchedData, validationResult } = require('express-validator');

const chatService = require('../services/chat.service');
const realtimeService = require('../services/realtime.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parseConversationId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function renderChatNotFound(res) {
  return res.status(404).render('errors/404', {
    pageTitle: 'Conversacion no encontrada',
  });
}

function renderMessagingView(res, data) {
  return res.render('messages/index', {
    pageTitle: 'Mensajeria interna',
    conversations: data.conversations,
    activeConversation: data.activeConversation || null,
    participants: data.participants || [],
    messages: data.messages || [],
    messageValues: data.messageValues || chatService.getMessageFormValues(),
    messageErrors: data.messageErrors || {},
  });
}

function wantsJson(req) {
  return req.xhr || req.headers.accept === 'application/json' || String(req.headers.accept || '').includes('application/json');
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
  };
}

async function listMessaging(req, res, next) {
  try {
    const conversations = await chatService.getConversationList(req.session.user.id);

    return renderMessagingView(res, {
      conversations,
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

    const thread = await chatService.getConversationThread(conversationId, req.session.user.id);

    if (!thread) {
      return renderChatNotFound(res);
    }

    const conversations = await chatService.getConversationList(req.session.user.id);
    res.locals.sidebarUnreadConversationsCount = await chatService.getUnreadConversationCount(req.session.user.id);

    return renderMessagingView(res, {
      conversations,
      activeConversation: thread.conversation,
      participants: thread.participants,
      messages: thread.messages,
    });
  } catch (error) {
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
          recipientId: { msg: 'Debes seleccionar un usuario valido para iniciar la conversacion.' },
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
          console.warn('No se pudo publicar el evento realtime de nueva conversacion privada:', publishError.message || publishError);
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
      const recipientInboxItems = await Promise.all(
        result.recipientIds.map((recipientId) => chatService.getConversationInboxItem(result.conversation.id, recipientId))
      );

      await Promise.all(
        recipientInboxItems.map(async (recipientInboxItem, index) => {
          if (!recipientInboxItem) {
            return;
          }

          try {
            await realtimeService.publishToUsers([result.recipientIds[index]], 'conversation:new', {
              conversation: mapConversationForRealtime(recipientInboxItem),
            });
          } catch (publishError) {
            console.warn('No se pudo publicar el evento realtime de nueva conversacion de grupo:', publishError.message || publishError);
          }
        })
      );
    }

    req.flash('success', 'El grupo se ha creado correctamente.');
    return res.redirect(`/mensajeria/${result.conversation.id}`);
  } catch (error) {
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

      const thread = await chatService.getConversationThread(conversationId, req.session.user.id);

      if (!thread) {
        return renderChatNotFound(res);
      }

      const conversations = await chatService.getConversationList(req.session.user.id);

      return res.status(422).render('messages/index', {
        pageTitle: 'Mensajeria interna',
        conversations,
        activeConversation: thread.conversation,
        participants: thread.participants,
        messages: thread.messages,
        messageValues: chatService.getMessageFormValues(req.body),
        messageErrors: getFieldErrors(req),
      });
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
    return next(error);
  }
}

module.exports = {
  listMessaging,
  getUnreadConversationCount,
  showConversation,
  showNewPrivateChat,
  createPrivateChat,
  showNewGroup,
  createGroup,
  sendMessage,
};
