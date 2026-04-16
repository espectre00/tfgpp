const { getDb } = require('../database/connection');

async function listPersonalEvents(userId) {
  const db = await getDb();

  return db.all(
    `
    SELECT id, user_id, title, description, event_date, start_time, end_time, category, created_at, updated_at
    FROM personal_events
    WHERE user_id = ?
    ORDER BY event_date ASC, start_time ASC, id ASC
  `,
    [userId]
  );
}

async function getUpcomingPersonalEvents(userId, limit = 5) {
  const db = await getDb();
  const upcomingCondition =
    db.dialect === 'postgres'
      ? '(event_date + end_time) >= now()'
      : "datetime(event_date || ' ' || end_time) >= datetime('now', 'localtime')";

  return db.all(
    `
    SELECT id, user_id, title, description, event_date, start_time, end_time, category, created_at, updated_at
    FROM personal_events
    WHERE user_id = ?
      AND ${upcomingCondition}
    ORDER BY event_date ASC, start_time ASC, id ASC
    LIMIT ?
  `,
    [userId, limit]
  );
}

async function findPersonalEventByIdForUser(id, userId) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, user_id, title, description, event_date, start_time, end_time, category, created_at, updated_at
    FROM personal_events
    WHERE id = ? AND user_id = ?
    LIMIT 1
  `,
    [id, userId]
  );
}

async function createPersonalEvent(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO personal_events (user_id, title, description, event_date, start_time, end_time, category)
    VALUES (?, ?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.userId, data.title, data.description, data.eventDate, data.startTime, data.endTime, data.category]
  );

  return findPersonalEventByIdForUser(result.lastID, data.userId);
}

async function updatePersonalEvent(id, userId, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE personal_events
    SET
      title = ?,
      description = ?,
      event_date = ?,
      start_time = ?,
      end_time = ?,
      category = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ? AND user_id = ?
  `,
    [data.title, data.description, data.eventDate, data.startTime, data.endTime, data.category, id, userId]
  );

  return findPersonalEventByIdForUser(id, userId);
}

async function deletePersonalEvent(id, userId) {
  const db = await getDb();
  return db.run('DELETE FROM personal_events WHERE id = ? AND user_id = ?', [id, userId]);
}

module.exports = {
  listPersonalEvents,
  getUpcomingPersonalEvents,
  findPersonalEventByIdForUser,
  createPersonalEvent,
  updatePersonalEvent,
  deletePersonalEvent,
};
