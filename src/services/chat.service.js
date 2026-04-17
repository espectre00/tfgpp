const chatModel = require('../models/chat.model');
const userModel = require('../models/user.model');

function getPrivateChatFormValues(input = {}) {
  return {
    recipientId: typeof input.recipientId === 'string' ? input.recipientId : '',
  };
}

function getGroupChatFormValues(input = {}) {
  const rawMembers = input.memberIds || [];
  const memberIds = Array.isArray(rawMembers) ? rawMembers : rawMembers ? [rawMembers] : [];

  return {
    name: typeof input.name === 'string' ? input.name.trim() : '',
    memberIds,
  };
}

function getMessageFormValues(input = {}) {
  return {
    content: typeof input.content === 'string' ? input.content.trim() : '',
  };
}

async function getSelectableUsers(currentUserId) {
  return userModel.listActiveUsersExcluding(currentUserId);
}

async function getConversationList(currentUserId) {
  return chatModel.listUserConversations(currentUserId);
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
  const conversation = await chatModel.findConversationByIdForUser(conversationId, currentUser.id);

  if (!conversation) {
    return null;
  }

  return {
    conversation,
    created: true,
    recipientIds: validMembers,
  };
}

async function sendMessage(conversationId, currentUserId, content) {
  const conversation = await chatModel.findConversationByIdForUser(conversationId, currentUserId);

  if (!conversation) {
    return null;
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

async function getConversationInboxItem(conversationId, currentUserId) {
  return chatModel.findConversationInboxItemForUser(conversationId, currentUserId);
}

module.exports = {
  getPrivateChatFormValues,
  getGroupChatFormValues,
  getMessageFormValues,
  getSelectableUsers,
  getConversationList,
  getUnreadConversationCount,
  getConversationThread,
  getConversationInboxItem,
  createOrGetPrivateConversation,
  createGroupConversation,
  sendMessage,
};
