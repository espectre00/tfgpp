const { getDb } = require('../database/connection');

async function listScheduleBlocksByUser(userId) {
  const db = await getDb();

  return db.all(
    `
    SELECT
      schedule_blocks.id,
      schedule_blocks.user_id,
      schedule_blocks.day_of_week,
      schedule_blocks.start_time,
      schedule_blocks.end_time,
      schedule_blocks.group_name,
      schedule_blocks.subject_name,
      schedule_blocks.classroom,
      schedule_blocks.created_by,
      schedule_blocks.created_at,
      schedule_blocks.updated_at,
      users.full_name AS teacher_name,
      users.username AS teacher_username
    FROM schedule_blocks
    INNER JOIN users ON users.id = schedule_blocks.user_id
    WHERE schedule_blocks.user_id = ?
    ORDER BY schedule_blocks.day_of_week ASC, schedule_blocks.start_time ASC, schedule_blocks.id ASC
  `,
    [userId]
  );
}

async function findScheduleBlockById(id) {
  const db = await getDb();

  return db.get(
    `
    SELECT
      schedule_blocks.id,
      schedule_blocks.user_id,
      schedule_blocks.day_of_week,
      schedule_blocks.start_time,
      schedule_blocks.end_time,
      schedule_blocks.group_name,
      schedule_blocks.subject_name,
      schedule_blocks.classroom,
      schedule_blocks.created_by,
      schedule_blocks.created_at,
      schedule_blocks.updated_at,
      users.full_name AS teacher_name,
      users.username AS teacher_username
    FROM schedule_blocks
    INNER JOIN users ON users.id = schedule_blocks.user_id
    WHERE schedule_blocks.id = ?
    LIMIT 1
  `,
    [id]
  );
}

async function createScheduleBlock(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO schedule_blocks (user_id, day_of_week, start_time, end_time, group_name, subject_name, classroom, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [data.userId, data.dayOfWeek, data.startTime, data.endTime, data.groupName, data.subjectName, data.classroom, data.createdBy]
  );

  return findScheduleBlockById(result.lastID);
}

async function updateScheduleBlock(id, data) {
  const db = await getDb();

  await db.run(
    `
    UPDATE schedule_blocks
    SET
      user_id = ?,
      day_of_week = ?,
      start_time = ?,
      end_time = ?,
      group_name = ?,
      subject_name = ?,
      classroom = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [data.userId, data.dayOfWeek, data.startTime, data.endTime, data.groupName, data.subjectName, data.classroom, id]
  );

  return findScheduleBlockById(id);
}

async function deleteScheduleBlock(id) {
  const db = await getDb();
  return db.run('DELETE FROM schedule_blocks WHERE id = ?', [id]);
}

module.exports = {
  listScheduleBlocksByUser,
  findScheduleBlockById,
  createScheduleBlock,
  updateScheduleBlock,
  deleteScheduleBlock,
};
