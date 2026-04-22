const { getDb } = require('../database/connection');

async function findByUserId(userId) {
  const db = await getDb();

  return db.get(
    `
    SELECT user_id, show_global_events, default_view, updated_at
    FROM user_calendar_preferences
    WHERE user_id = ?
    LIMIT 1
  `,
    [userId]
  );
}

async function upsertByUserId(userId, preferences) {
  const db = await getDb();

  return db.get(
    `
    INSERT INTO user_calendar_preferences (user_id, show_global_events, default_view, updated_at)
    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT (user_id)
    DO UPDATE SET
      show_global_events = EXCLUDED.show_global_events,
      default_view = EXCLUDED.default_view,
      updated_at = CURRENT_TIMESTAMP
    RETURNING user_id, show_global_events, default_view, updated_at
  `,
    [userId, Boolean(preferences.showGlobalEvents), preferences.defaultView]
  );
}

module.exports = {
  findByUserId,
  upsertByUserId,
};
