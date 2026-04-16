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
      ? "SUM(CASE WHEN created_at >= now() - interval '7 days' THEN 1 ELSE 0 END) AS recentCount"
      : "SUM(CASE WHEN datetime(created_at) >= datetime('now', '-7 day') THEN 1 ELSE 0 END) AS recentCount";

  return db.get(
    `
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN author_id = ? THEN 1 ELSE 0 END) AS ownCount,
      ${recentCountExpression}
    FROM announcements
  `,
    [currentUserId]
  );
}

async function listAnnouncements(filters) {
  const db = await getDb();
  const { whereClause, params } = buildListQuery(filters);

  return db.all(
    `
    SELECT
      announcements.id,
      announcements.title,
      announcements.content,
      announcements.author_id,
      announcements.created_at,
      announcements.updated_at,
      users.full_name AS author_name
    FROM announcements
    INNER JOIN users ON users.id = announcements.author_id
    ${whereClause}
    ORDER BY announcements.created_at DESC, announcements.id DESC
  `,
    params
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
    INSERT INTO announcements (title, content, author_id)
    VALUES (?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.title, data.content, data.authorId]
  );

  return findAnnouncementById(result.lastID);
}

async function updateAnnouncement(id, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE announcements
    SET
      title = ?,
      content = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [data.title, data.content, id]
  );

  return findAnnouncementById(id);
}

async function deleteAnnouncement(id) {
  const db = await getDb();
  return db.run('DELETE FROM announcements WHERE id = ?', [id]);
}

module.exports = {
  getAnnouncementStats,
  listAnnouncements,
  findAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
