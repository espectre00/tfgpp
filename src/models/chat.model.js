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

function getProfilePhotoUrlExpression(tableAlias = 'users') {
  return `CASE
    WHEN ${tableAlias}.profile_photo_data IS NULL THEN NULL
    ELSE CONCAT('/perfil/foto/', ${tableAlias}.id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(${tableAlias}.updated_at, ${tableAlias}.created_at)) * 1000 AS BIGINT))
  END`;
}

function buildConversationQuery(db, userId, options = {}) {
  const unreadComparison = getUnreadComparisonCondition(db).replace(/conversation_participants\./g, 'cp.');
  const clauses = ['cp.user_id = ?'];
  const params = [userId, userId, userId];
  const applyArchiveFilter = options.applyArchiveFilter !== false;
  const archivedOnly = options.archivedOnly === true;

  if (applyArchiveFilter) {
    clauses.push(`cp.archived_at IS ${archivedOnly ? 'NOT ' : ''}NULL`);
  }

  if (options.conversationId) {
    clauses.push('c.id = ?');
    params.push(options.conversationId);
  }

  if (options.type === 'group' || options.type === 'private') {
    clauses.push('c.type = ?');
    params.push(options.type);
  }

  if (options.unreadOnly) {
    clauses.push('COALESCE(unread_stats.unread_count, 0) > 0');
  }

  if (options.search) {
    const searchTerm = `%${String(options.search).trim()}%`;
    clauses.push(`(
      (c.type = 'group' AND LOWER(COALESCE(c.name, '')) LIKE LOWER(?))
      OR
      (c.type = 'private' AND (
        LOWER(COALESCE(other_user.full_name, '')) LIKE LOWER(?)
        OR LOWER(COALESCE(other_user.username, '')) LIKE LOWER(?)
        OR LOWER(COALESCE(other_user.email, '')) LIKE LOWER(?)
      ))
    )`);
    params.push(searchTerm, searchTerm, searchTerm, searchTerm);
  }

  return {
    params,
    sql: `
      SELECT
        c.id,
        c.type,
        c.name,
        c.created_by,
        c.created_at,
        c.updated_at,
        c.last_message_at,
        c.is_closed,
        cp.is_admin AS current_user_is_admin,
        cp.archived_at,
        CASE
          WHEN c.type = 'group' THEN c.name
          ELSE other_user.full_name
        END AS display_name,
        CASE
          WHEN c.type = 'group' THEN NULL
          ELSE other_user.profile_photo_url
        END AS display_avatar_url,
        CASE
          WHEN c.type = 'group' THEN participant_stats.participant_count
          ELSE 2
        END AS participant_count,
        latest_message.content AS last_message_content,
        latest_message.created_at AS last_message_created_at,
        latest_message.sender_id AS last_sender_id,
        COALESCE(unread_stats.unread_count, 0) AS unread_count
      FROM conversations AS c
      INNER JOIN conversation_participants AS cp
        ON cp.conversation_id = c.id
      LEFT JOIN LATERAL (
        SELECT
          users.full_name,
          users.username,
          users.email,
          ${getProfilePhotoUrlExpression('users')} AS profile_photo_url
        FROM conversation_participants AS other_participants
        INNER JOIN users ON users.id = other_participants.user_id
        WHERE other_participants.conversation_id = c.id
          AND other_participants.user_id != ?
        ORDER BY other_participants.joined_at ASC
        LIMIT 1
      ) AS other_user ON c.type = 'private'
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS participant_count
        FROM conversation_participants AS counted_participants
        WHERE counted_participants.conversation_id = c.id
      ) AS participant_stats ON TRUE
      LEFT JOIN LATERAL (
        SELECT messages.content, messages.created_at, messages.sender_id
        FROM messages
        WHERE messages.conversation_id = c.id
        ORDER BY messages.created_at DESC, messages.id DESC
        LIMIT 1
      ) AS latest_message ON TRUE
      LEFT JOIN LATERAL (
        SELECT COUNT(*)::int AS unread_count
        FROM messages
        WHERE messages.conversation_id = c.id
          AND messages.sender_id != ?
          AND ${unreadComparison}
      ) AS unread_stats ON TRUE
      WHERE ${clauses.join('\n        AND ')}
    `,
  };
}

async function listUserConversations(userId, options = {}) {
  const db = await getDb();
  const query = buildConversationQuery(db, userId, options);
  return db.all(
    `
    ${query.sql}
    ORDER BY COALESCE(c.last_message_at, c.created_at) DESC, c.id DESC
  `,
    query.params
  );
}

async function findConversationByIdForUser(conversationId, userId) {
  const db = await getDb();
  const query = buildConversationQuery(db, userId, {
    applyArchiveFilter: false,
    conversationId,
  });
  return db.get(`${query.sql}\n    LIMIT 1`, query.params);
}

async function listConversationParticipants(conversationId) {
  const db = await getDb();

  return db.all(
    `
    SELECT users.id, users.full_name, users.username, users.email, users.role,
      conversation_participants.is_admin,
      conversation_participants.joined_at,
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
      messages.message_type,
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
      AND conversation_participants.archived_at IS NULL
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
  const query = buildConversationQuery(db, userId, {
    applyArchiveFilter: false,
    conversationId,
  });
  return db.get(`${query.sql}\n    LIMIT 1`, query.params);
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

async function listConversationParticipantIds(conversationId) {
  const db = await getDb();

  const rows = await db.all(
    `
    SELECT user_id
    FROM conversation_participants
    WHERE conversation_id = ?
    ORDER BY user_id ASC
  `,
    [conversationId]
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
      messages.message_type,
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
        INSERT INTO conversation_participants (conversation_id, user_id, last_read_at, is_admin)
        VALUES (?, ?, CURRENT_TIMESTAMP, ?)
      `,
        [conversationId, userId, userId === creatorId]
      );
    }

    return conversationId;
  });
}

async function renameGroupConversation(conversationId, name) {
  const db = await getDb();

  await db.run(
    `
    UPDATE conversations
    SET
      name = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
      AND type = 'group'
  `,
    [name, conversationId]
  );
}

async function addConversationParticipants(conversationId, userIds = []) {
  const db = await getDb();
  const uniqueUserIds = [...new Set((Array.isArray(userIds) ? userIds : []).map(Number).filter(Number.isInteger))];

  if (!uniqueUserIds.length) {
    return;
  }

  await db.transaction(async (transactionDb) => {
    for (const userId of uniqueUserIds) {
      await transactionDb.run(
        `
        INSERT INTO conversation_participants (conversation_id, user_id, last_read_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT (conversation_id, user_id) DO NOTHING
      `,
        [conversationId, userId]
      );
    }

    await transactionDb.run(
      `
      UPDATE conversations
      SET updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
        AND type = 'group'
    `,
      [conversationId]
    );
  });
}

async function removeConversationParticipant(conversationId, userId) {
  const db = await getDb();

  await db.transaction(async (transactionDb) => {
    await transactionDb.run(
      `
      DELETE FROM conversation_participants
      WHERE conversation_id = ?
        AND user_id = ?
    `,
      [conversationId, userId]
    );

    await transactionDb.run(
      `
      UPDATE conversations
      SET updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
        AND type = 'group'
    `,
      [conversationId]
    );
  });
}

async function setConversationParticipantAdminStatus(conversationId, userId, isAdmin) {
  const db = await getDb();

  await db.transaction(async (transactionDb) => {
    await transactionDb.run(
      `
      UPDATE conversation_participants
      SET is_admin = ?
      WHERE conversation_id = ?
        AND user_id = ?
    `,
      [Boolean(isAdmin), conversationId, userId]
    );

    await transactionDb.run(
      `
      UPDATE conversations
      SET updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
        AND type = 'group'
    `,
      [conversationId]
    );
  });
}

async function transferConversationOwnership(conversationId, nextOwnerId) {
  const db = await getDb();

  await db.transaction(async (transactionDb) => {
    await transactionDb.run(
      `
      UPDATE conversation_participants
      SET is_admin = true
      WHERE conversation_id = ?
        AND user_id = ?
    `,
      [conversationId, nextOwnerId]
    );

    await transactionDb.run(
      `
      UPDATE conversations
      SET
        created_by = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
        AND type = 'group'
    `,
      [nextOwnerId, conversationId]
    );
  });
}

async function closeConversation(conversationId, closedByUserId) {
  const db = await getDb();

  await db.run(
    `
    UPDATE conversations
    SET
      is_closed = true,
      closed_at = CURRENT_TIMESTAMP,
      closed_by = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
      AND type = 'group'
  `,
    [closedByUserId, conversationId]
  );
}

async function reopenConversation(conversationId) {
  const db = await getDb();

  await db.run(
    `
    UPDATE conversations
    SET
      is_closed = false,
      closed_at = NULL,
      closed_by = NULL,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
      AND type = 'group'
  `,
    [conversationId]
  );
}

async function insertMessageRecord(conversationId, senderId, content, messageType = 'user') {
  const db = await getDb();

  return db.transaction(async (transactionDb) => {
    const messageResult = await transactionDb.run(
      `
      INSERT INTO messages (conversation_id, sender_id, content, message_type)
      VALUES (?, ?, ?, ?)${transactionDb.dialect === 'postgres' ? ' RETURNING id' : ''}
    `,
      [conversationId, senderId, content, messageType]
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

async function insertMessage(conversationId, senderId, content) {
  return insertMessageRecord(conversationId, senderId, content, 'user');
}

async function insertSystemMessage(conversationId, senderId, content) {
  return insertMessageRecord(conversationId, senderId, content, 'system');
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

async function archiveConversationForUser(conversationId, userId) {
  const db = await getDb();

  await db.run(
    `
    UPDATE conversation_participants
    SET archived_at = CURRENT_TIMESTAMP
    WHERE conversation_id = ? AND user_id = ?
  `,
    [conversationId, userId]
  );
}

async function unarchiveConversationForUser(conversationId, userId) {
  const db = await getDb();

  await db.run(
    `
    UPDATE conversation_participants
    SET archived_at = NULL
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
  listConversationParticipantIds,
  findMessageByIdForConversation,
  createPrivateConversation,
  createGroupConversation,
  renameGroupConversation,
  addConversationParticipants,
  removeConversationParticipant,
  setConversationParticipantAdminStatus,
  transferConversationOwnership,
  closeConversation,
  reopenConversation,
  insertMessage,
  insertSystemMessage,
  markConversationAsRead,
  archiveConversationForUser,
  unarchiveConversationForUser,
};
