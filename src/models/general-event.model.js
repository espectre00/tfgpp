const { getDb } = require('../database/connection');

async function listGeneralEvents() {
  const db = await getDb();

  return db.all(`
    SELECT
      general_events.id,
      general_events.title,
      general_events.description,
      general_events.event_date,
      general_events.start_time,
      general_events.end_time,
      general_events.event_type,
      general_events.location,
      general_events.created_by,
      general_events.created_at,
      general_events.updated_at,
      users.full_name AS author_name
    FROM general_events
    INNER JOIN users ON users.id = general_events.created_by
    ORDER BY general_events.event_date ASC, general_events.start_time ASC, general_events.id ASC
  `);
}

async function getUpcomingGeneralEvents(limit = 5) {
  const db = await getDb();
  const upcomingCondition =
    db.dialect === 'postgres'
      ? "(general_events.event_date + general_events.end_time) >= now()"
      : "datetime(general_events.event_date || ' ' || general_events.end_time) >= datetime('now', 'localtime')";

  return db.all(
    `
    SELECT
      general_events.id,
      general_events.title,
      general_events.event_date,
      general_events.start_time,
      general_events.end_time,
      general_events.event_type,
      general_events.location,
      users.full_name AS author_name
    FROM general_events
    INNER JOIN users ON users.id = general_events.created_by
    WHERE ${upcomingCondition}
    ORDER BY general_events.event_date ASC, general_events.start_time ASC, general_events.id ASC
    LIMIT ?
  `,
    [limit]
  );
}

async function findGeneralEventById(id) {
  const db = await getDb();

  return db.get(
    `
    SELECT
      general_events.id,
      general_events.title,
      general_events.description,
      general_events.event_date,
      general_events.start_time,
      general_events.end_time,
      general_events.event_type,
      general_events.location,
      general_events.created_by,
      general_events.created_at,
      general_events.updated_at,
      users.full_name AS author_name,
      users.username AS author_username
    FROM general_events
    INNER JOIN users ON users.id = general_events.created_by
    WHERE general_events.id = ?
    LIMIT 1
  `,
    [id]
  );
}

async function createGeneralEvent(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO general_events (title, description, event_date, start_time, end_time, event_type, location, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [
      data.title,
      data.description,
      data.eventDate,
      data.startTime,
      data.endTime,
      data.eventType,
      data.location,
      data.createdBy,
    ]
  );

  return findGeneralEventById(result.lastID);
}

async function updateGeneralEvent(id, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE general_events
    SET
      title = ?,
      description = ?,
      event_date = ?,
      start_time = ?,
      end_time = ?,
      event_type = ?,
      location = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [data.title, data.description, data.eventDate, data.startTime, data.endTime, data.eventType, data.location, id]
  );

  return findGeneralEventById(id);
}

async function deleteGeneralEvent(id) {
  const db = await getDb();
  return db.run('DELETE FROM general_events WHERE id = ?', [id]);
}

module.exports = {
  listGeneralEvents,
  getUpcomingGeneralEvents,
  findGeneralEventById,
  createGeneralEvent,
  updateGeneralEvent,
  deleteGeneralEvent,
};
