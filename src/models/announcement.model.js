const { getDb } = require('../database/connection');

function buildListQuery(filters) {
  const clauses = [];
  const params = [];

  if (filters.search) {
    const searchTerm = `%${filters.search}%`;
    clauses.push(`
      (
        LOWER(announcements.title) LIKE LOWER(?) OR
        LOWER(announcements.content) LIKE LOWER(?) OR
        LOWER(users.full_name) LIKE LOWER(?)
      )
    `);
    params.push(searchTerm, searchTerm, searchTerm);
  }

  return {
    whereClause: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    params,
  };
}

async function getAnnouncementStats(currentUserId) {
  const db = await getDb();
  const recentCountExpression =
    db.dialect === 'postgres'
      ? `SUM(CASE WHEN created_at >= now() - interval '7 days' THEN 1 ELSE 0 END) AS "recentCount"`
      : 'SUM(CASE WHEN datetime(created_at) >= datetime(\'now\', \'-7 day\') THEN 1 ELSE 0 END) AS "recentCount"';

  return db.get(
    `
    SELECT
      COUNT(*) AS "total",
      SUM(CASE WHEN author_id = ? THEN 1 ELSE 0 END) AS "ownCount",
      ${recentCountExpression}
    FROM announcements
  `,
    [currentUserId]
  );
}

async function getUnreadAnnouncementCount(userId) {
  const db = await getDb();

  const row = await db.get(
    `
    SELECT COUNT(*) AS "unreadCount"
    FROM announcements
    LEFT JOIN announcement_reads
      ON announcement_reads.announcement_id = announcements.id
      AND announcement_reads.user_id = ?
    WHERE announcements.author_id <> ?
      AND COALESCE(announcement_reads.last_seen_version, 0) < announcements.notification_version
  `,
    [userId, userId]
  );

  return Number(row && row.unreadCount) || 0;
}

async function listAnnouncements(filters, currentUserId) {
  const db = await getDb();
  const { whereClause, params } = buildListQuery(filters);

  return db.all(
    `
    SELECT
      announcements.id,
      announcements.title,
      announcements.content,
      announcements.author_id,
      announcements.notification_version,
      announcements.created_at,
      announcements.updated_at,
      users.full_name AS author_name,
      CASE
        WHEN announcements.author_id = ? THEN false
        WHEN COALESCE(announcement_reads.last_seen_version, 0) < announcements.notification_version THEN true
        ELSE false
      END AS "isUnread",
      CASE
        WHEN announcements.author_id = ? THEN null
        WHEN COALESCE(announcement_reads.last_seen_version, 0) >= announcements.notification_version THEN null
        WHEN announcement_reads.last_seen_version IS NULL THEN 'Nuevo'
        ELSE 'Actualizado'
      END AS "unreadLabel"
    FROM announcements
    INNER JOIN users ON users.id = announcements.author_id
    LEFT JOIN announcement_reads
      ON announcement_reads.announcement_id = announcements.id
      AND announcement_reads.user_id = ?
    ${whereClause}
    ORDER BY announcements.created_at DESC, announcements.id DESC
  `,
    [currentUserId, currentUserId, currentUserId, ...params]
  );
}

async function findAnnouncementById(id) {
  const db = await getDb();

  return db.get(
    `
    SELECT
      announcements.id,
      announcements.title,
      announcements.content,
      announcements.author_id,
      announcements.notification_version,
      announcements.created_at,
      announcements.updated_at,
      users.full_name AS author_name,
      users.username AS author_username
    FROM announcements
    INNER JOIN users ON users.id = announcements.author_id
    WHERE announcements.id = ?
    LIMIT 1
  `,
    [id]
  );
}

async function createAnnouncement(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO announcements (title, content, author_id, notification_version)
    VALUES (?, ?, ?, 1)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.title, data.content, data.authorId]
  );

  return findAnnouncementById(result.lastID);
}

async function markAnnouncementRead(announcementId, userId) {
  const db = await getDb();

  await db.run(
    `
    INSERT INTO announcement_reads (announcement_id, user_id, last_seen_version, last_read_at)
    SELECT announcements.id, ?, announcements.notification_version, CURRENT_TIMESTAMP
    FROM announcements
    WHERE announcements.id = ?
      AND announcements.author_id <> ?
    ON CONFLICT (announcement_id, user_id)
    DO UPDATE
    SET
      last_seen_version = EXCLUDED.last_seen_version,
      last_read_at = EXCLUDED.last_read_at
  `,
    [userId, announcementId, userId]
  );
}

async function updateAnnouncement(id, data, options = {}) {
  const db = await getDb();
  const shouldNotifyEdit = options.notifyEdit === true;

  await db.run(
    `
    UPDATE announcements
    SET
      title = ?,
      content = ?,
      notification_version = CASE WHEN ? THEN notification_version + 1 ELSE notification_version END,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [data.title, data.content, shouldNotifyEdit, id]
  );

  return findAnnouncementById(id);
}

async function deleteAnnouncement(id) {
  const db = await getDb();
  return db.run('DELETE FROM announcements WHERE id = ?', [id]);
}

module.exports = {
  getAnnouncementStats,
  getUnreadAnnouncementCount,
  listAnnouncements,
  findAnnouncementById,
  createAnnouncement,
  markAnnouncementRead,
  updateAnnouncement,
  deleteAnnouncement,
};
