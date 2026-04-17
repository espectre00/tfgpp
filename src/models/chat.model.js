const { getDb } = require('../database/connection');

function buildPrivateKey(firstUserId, secondUserId) {
  const [minId, maxId] = [firstUserId, secondUserId].sort((a, b) => a - b);
  return `${minId}:${maxId}`;
}

function getUnreadComparisonCondition(db) {
  if (db.dialect === 'postgres') {
    return "messages.created_at > COALESCE(conversation_participants.last_read_at, TIMESTAMPTZ '1970-01-01 00:00:00+00')";
  }

  return "datetime(messages.created_at) > datetime(COALESCE(conversation_participants.last_read_at, '1970-01-01'))";
}

function isUniqueViolation(error) {
  return error && (error.code === '23505' || String(error.message || '').includes('UNIQUE'));
}

async function listUserConversations(userId) {
  const db = await getDb();
  const unreadComparison = getUnreadComparisonCondition(db);

  return db.all(
    `
    SELECT
      conversations.id,
      conversations.type,
      conversations.name,
      conversations.created_by,
      conversations.created_at,
      conversations.updated_at,
      conversations.last_message_at,
      CASE
        WHEN conversations.type = 'group' THEN conversations.name
        ELSE (
          SELECT users.full_name
          FROM conversation_participants AS other_participants
          INNER JOIN users ON users.id = other_participants.user_id
          WHERE other_participants.conversation_id = conversations.id
            AND other_participants.user_id != ?
          LIMIT 1
        )
      END AS display_name,
      CASE
        WHEN conversations.type = 'group' THEN NULL
        ELSE (
          SELECT CASE
            WHEN users.profile_photo_data IS NULL THEN NULL
            ELSE CONCAT('/perfil/foto/', users.id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(users.updated_at, users.created_at)) * 1000 AS BIGINT))
          END
          FROM conversation_participants AS other_participants
          INNER JOIN users ON users.id = other_participants.user_id
          WHERE other_participants.conversation_id = conversations.id
            AND other_participants.user_id != ?
          LIMIT 1
        )
      END AS display_avatar_url,
      CASE
        WHEN conversations.type = 'group' THEN (
          SELECT COUNT(*)
          FROM conversation_participants AS counted_participants
          WHERE counted_participants.conversation_id = conversations.id
        )
        ELSE 2
      END AS participant_count,
      (
        SELECT content
        FROM messages
        WHERE messages.conversation_id = conversations.id
        ORDER BY messages.created_at DESC, messages.id DESC
        LIMIT 1
      ) AS last_message_content,
      (
        SELECT created_at
        FROM messages
        WHERE messages.conversation_id = conversations.id
        ORDER BY messages.created_at DESC, messages.id DESC
        LIMIT 1
      ) AS last_message_created_at,
      (
        SELECT COUNT(*)
        FROM messages
        WHERE messages.conversation_id = conversations.id
          AND messages.sender_id != ?
          AND ${unreadComparison}
      ) AS unread_count
    FROM conversations
    INNER JOIN conversation_participants
      ON conversation_participants.conversation_id = conversations.id
    WHERE conversation_participants.user_id = ?
    ORDER BY COALESCE(conversations.last_message_at, conversations.created_at) DESC, conversations.id DESC
  `,
    [userId, userId, userId, userId]
  );
}

async function findConversationByIdForUser(conversationId, userId) {
  const db = await getDb();
  const unreadComparison = getUnreadComparisonCondition(db);

  return db.get(
    `
    SELECT
      conversations.id,
      conversations.type,
      conversations.name,
      conversations.created_by,
      conversations.created_at,
      conversations.updated_at,
      conversations.last_message_at,
      CASE
        WHEN conversations.type = 'group' THEN conversations.name
        ELSE (
          SELECT users.full_name
          FROM conversation_participants AS other_participants
          INNER JOIN users ON users.id = other_participants.user_id
          WHERE other_participants.conversation_id = conversations.id
            AND other_participants.user_id != ?
          LIMIT 1
        )
      END AS display_name,
      CASE
        WHEN conversations.type = 'group' THEN NULL
        ELSE (
          SELECT CASE
            WHEN users.profile_photo_data IS NULL THEN NULL
            ELSE CONCAT('/perfil/foto/', users.id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(users.updated_at, users.created_at)) * 1000 AS BIGINT))
          END
          FROM conversation_participants AS other_participants
          INNER JOIN users ON users.id = other_participants.user_id
          WHERE other_participants.conversation_id = conversations.id
            AND other_participants.user_id != ?
          LIMIT 1
        )
      END AS display_avatar_url,
      CASE
        WHEN conversations.type = 'group' THEN (
          SELECT COUNT(*)
          FROM conversation_participants AS counted_participants
          WHERE counted_participants.conversation_id = conversations.id
        )
        ELSE 2
      END AS participant_count,
      (
        SELECT COUNT(*)
        FROM messages
        WHERE messages.conversation_id = conversations.id
          AND messages.sender_id != ?
          AND ${unreadComparison}
      ) AS unread_count
    FROM conversations
    INNER JOIN conversation_participants
      ON conversation_participants.conversation_id = conversations.id
    WHERE conversations.id = ?
      AND conversation_participants.user_id = ?
    LIMIT 1
  `,
    [userId, userId, userId, conversationId, userId]
  );
}

async function listConversationParticipants(conversationId) {
  const db = await getDb();

  return db.all(
    `
    SELECT users.id, users.full_name, users.username, users.email, users.role,
      CASE
        WHEN users.profile_photo_data IS NULL THEN NULL
        ELSE CONCAT('/perfil/foto/', users.id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(users.updated_at, users.created_at)) * 1000 AS BIGINT))
      END AS profile_photo_url
    FROM conversation_participants
    INNER JOIN users ON users.id = conversation_participants.user_id
    WHERE conversation_participants.conversation_id = ?
    ORDER BY users.full_name ASC, users.username ASC
  `,
    [conversationId]
  );
}

async function listConversationMessages(conversationId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      messages.id,
      messages.content,
      messages.created_at,
      messages.sender_id,
      users.full_name AS sender_name,
      users.username AS sender_username,
      CASE
        WHEN users.profile_photo_data IS NULL THEN NULL
        ELSE CONCAT('/perfil/foto/', users.id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(users.updated_at, users.created_at)) * 1000 AS BIGINT))
      END AS sender_profile_photo_url
    FROM messages
    INNER JOIN users ON users.id = messages.sender_id
    WHERE messages.conversation_id = ?
    ORDER BY messages.created_at ASC, messages.id ASC
  `,
    [conversationId]
  );
}

async function countUserConversationsWithUnread(userId) {
  const db = await getDb();
  const unreadComparison = getUnreadComparisonCondition(db);

  const row = await db.get(
    `
    SELECT COUNT(*) AS unread_conversations_count
    FROM conversation_participants
    WHERE conversation_participants.user_id = ?
      AND EXISTS (
        SELECT 1
        FROM messages
        WHERE messages.conversation_id = conversation_participants.conversation_id
          AND messages.sender_id != ?
          AND ${unreadComparison}
      )
  `,
    [userId, userId]
  );

  return Number(row && row.unread_conversations_count) || 0;
}

async function findConversationInboxItemForUser(conversationId, userId) {
  const db = await getDb();
  const unreadComparison = getUnreadComparisonCondition(db);

  return db.get(
    `
    SELECT
      conversations.id,
      conversations.type,
      conversations.name,
      conversations.created_by,
      conversations.created_at,
      conversations.updated_at,
      conversations.last_message_at,
      CASE
        WHEN conversations.type = 'group' THEN conversations.name
        ELSE (
          SELECT users.full_name
          FROM conversation_participants AS other_participants
          INNER JOIN users ON users.id = other_participants.user_id
          WHERE other_participants.conversation_id = conversations.id
            AND other_participants.user_id != ?
          LIMIT 1
        )
      END AS display_name,
      CASE
        WHEN conversations.type = 'group' THEN NULL
        ELSE (
          SELECT CASE
            WHEN users.profile_photo_data IS NULL THEN NULL
            ELSE CONCAT('/perfil/foto/', users.id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(users.updated_at, users.created_at)) * 1000 AS BIGINT))
          END
          FROM conversation_participants AS other_participants
          INNER JOIN users ON users.id = other_participants.user_id
          WHERE other_participants.conversation_id = conversations.id
            AND other_participants.user_id != ?
          LIMIT 1
        )
      END AS display_avatar_url,
      CASE
        WHEN conversations.type = 'group' THEN (
          SELECT COUNT(*)
          FROM conversation_participants AS counted_participants
          WHERE counted_participants.conversation_id = conversations.id
        )
        ELSE 2
      END AS participant_count,
      (
        SELECT content
        FROM messages
        WHERE messages.conversation_id = conversations.id
        ORDER BY messages.created_at DESC, messages.id DESC
        LIMIT 1
      ) AS last_message_content,
      (
        SELECT created_at
        FROM messages
        WHERE messages.conversation_id = conversations.id
        ORDER BY messages.created_at DESC, messages.id DESC
        LIMIT 1
      ) AS last_message_created_at,
      (
        SELECT COUNT(*)
        FROM messages
        WHERE messages.conversation_id = conversations.id
          AND messages.sender_id != ?
          AND ${unreadComparison}
      ) AS unread_count
    FROM conversations
    INNER JOIN conversation_participants
      ON conversation_participants.conversation_id = conversations.id
    WHERE conversations.id = ?
      AND conversation_participants.user_id = ?
    LIMIT 1
  `,
    [userId, userId, userId, conversationId, userId]
  );
}

async function listConversationRecipientIds(conversationId, excludeUserId) {
  const db = await getDb();

  const rows = await db.all(
    `
    SELECT user_id
    FROM conversation_participants
    WHERE conversation_id = ?
      AND user_id != ?
  `,
    [conversationId, excludeUserId]
  );

  return rows.map((row) => row.user_id);
}

async function findMessageByIdForConversation(messageId, conversationId) {
  const db = await getDb();

  return db.get(
    `
    SELECT
      messages.id,
      messages.conversation_id,
      messages.content,
      messages.created_at,
      messages.sender_id,
      users.full_name AS sender_name,
      users.username AS sender_username,
      CASE
        WHEN users.profile_photo_data IS NULL THEN NULL
        ELSE CONCAT('/perfil/foto/', users.id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(users.updated_at, users.created_at)) * 1000 AS BIGINT))
      END AS sender_profile_photo_url
    FROM messages
    INNER JOIN users ON users.id = messages.sender_id
    WHERE messages.id = ?
      AND messages.conversation_id = ?
    LIMIT 1
  `,
    [messageId, conversationId]
  );
}

async function findPrivateConversationByKeyForUser(privateKey, userId) {
  const db = await getDb();

  return db.get(
    `
    SELECT conversations.id
    FROM conversations
    INNER JOIN conversation_participants
      ON conversation_participants.conversation_id = conversations.id
    WHERE conversations.private_key = ?
      AND conversation_participants.user_id = ?
    LIMIT 1
  `,
    [privateKey, userId]
  );
}

async function createPrivateConversation(firstUserId, secondUserId) {
  const db = await getDb();
  const privateKey = buildPrivateKey(firstUserId, secondUserId);
  const existingConversation = await findPrivateConversationByKeyForUser(privateKey, firstUserId);

  if (existingConversation) {
    return {
      id: existingConversation.id,
      created: false,
    };
  }

  try {
    return db.transaction(async (transactionDb) => {
      const conversationResult = await transactionDb.run(
        `
        INSERT INTO conversations (type, name, private_key, created_by)
        VALUES ('private', NULL, ?, ?)${transactionDb.dialect === 'postgres' ? ' RETURNING id' : ''}
      `,
        [privateKey, firstUserId]
      );

      const conversationId = conversationResult.lastID;

      await transactionDb.run(
        `
        INSERT INTO conversation_participants (conversation_id, user_id, last_read_at)
        VALUES (?, ?, CURRENT_TIMESTAMP), (?, ?, CURRENT_TIMESTAMP)
      `,
        [conversationId, firstUserId, conversationId, secondUserId]
      );

      return {
        id: conversationId,
        created: true,
      };
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      const currentConversation = await findPrivateConversationByKeyForUser(privateKey, firstUserId);

      if (currentConversation) {
        return {
          id: currentConversation.id,
          created: false,
        };
      }
    }

    throw error;
  }
}

async function createGroupConversation(name, creatorId, memberIds) {
  const db = await getDb();
  const uniqueMembers = [...new Set([creatorId, ...memberIds])];

  return db.transaction(async (transactionDb) => {
    const conversationResult = await transactionDb.run(
      `
      INSERT INTO conversations (type, name, private_key, created_by)
      VALUES ('group', ?, NULL, ?)${transactionDb.dialect === 'postgres' ? ' RETURNING id' : ''}
    `,
      [name, creatorId]
    );

    const conversationId = conversationResult.lastID;

    for (const userId of uniqueMembers) {
      await transactionDb.run(
        `
        INSERT INTO conversation_participants (conversation_id, user_id, last_read_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
      `,
        [conversationId, userId]
      );
    }

    return conversationId;
  });
}

async function insertMessage(conversationId, senderId, content) {
  const db = await getDb();

  return db.transaction(async (transactionDb) => {
    const messageResult = await transactionDb.run(
      `
      INSERT INTO messages (conversation_id, sender_id, content)
      VALUES (?, ?, ?)${transactionDb.dialect === 'postgres' ? ' RETURNING id' : ''}
    `,
      [conversationId, senderId, content]
    );

    await transactionDb.run(
      `
      UPDATE conversations
      SET
        updated_at = CURRENT_TIMESTAMP,
        last_message_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `,
      [conversationId]
    );

    await transactionDb.run(
      `
      UPDATE conversation_participants
      SET last_read_at = CURRENT_TIMESTAMP
      WHERE conversation_id = ? AND user_id = ?
    `,
      [conversationId, senderId]
    );

    return messageResult.lastID;
  });
}

async function markConversationAsRead(conversationId, userId) {
  const db = await getDb();

  await db.run(
    `
    UPDATE conversation_participants
    SET last_read_at = CURRENT_TIMESTAMP
    WHERE conversation_id = ? AND user_id = ?
  `,
    [conversationId, userId]
  );
}

module.exports = {
  buildPrivateKey,
  listUserConversations,
  countUserConversationsWithUnread,
  findConversationInboxItemForUser,
  findConversationByIdForUser,
  listConversationParticipants,
  listConversationMessages,
  listConversationRecipientIds,
  findMessageByIdForConversation,
  createPrivateConversation,
  createGroupConversation,
  insertMessage,
  markConversationAsRead,
};
