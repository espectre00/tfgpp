const { getDb } = require('../database/connection');

function getLocalTodayContext(referenceDate = new Date()) {
  const year = referenceDate.getFullYear();
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  const day = String(referenceDate.getDate()).padStart(2, '0');

  return {
    now: referenceDate,
    today: `${year}-${month}-${day}`,
    weekDay: referenceDate.getDay() === 0 ? 7 : referenceDate.getDay(),
  };
}

function toDateWithTime(dateValue, timeValue) {
  if (!dateValue || !timeValue) {
    return null;
  }

  const normalizedTime = String(timeValue).length === 5 ? `${timeValue}:00` : String(timeValue);
  const parsedDate = new Date(`${dateValue}T${normalizedTime}`);

  return Number.isNaN(parsedDate.getTime()) ? null : parsedDate;
}

async function getRecentAnnouncements(limit = 6) {
  const db = await getDb();

  return db.all(
    `
    SELECT announcements.id, announcements.title, announcements.created_at, users.full_name AS author_name
    FROM announcements
    INNER JOIN users ON users.id = announcements.author_id
    ORDER BY announcements.created_at DESC, announcements.id DESC
    LIMIT ?
  `,
    [limit]
  );
}

async function getRelevantIncidents(userId, limit = 6) {
  const db = await getDb();
  const recentIncidentCondition =
    db.dialect === 'postgres'
      ? "incidents.updated_at >= now() - interval '14 days'"
      : "datetime(incidents.updated_at) >= datetime('now', 'localtime', '-14 day')";
  const recentIncidentOrder = db.dialect === 'postgres' ? 'incidents.updated_at DESC' : 'datetime(incidents.updated_at) DESC';

  return db.all(
    `
    SELECT
      incidents.id,
      incidents.title,
      incidents.status,
      incidents.priority,
      incidents.location,
      incidents.created_at,
      incidents.updated_at,
      incidents.created_by,
      users.full_name AS created_by_name,
      CASE WHEN incidents.created_by = ? THEN 1 ELSE 0 END AS is_mine
    FROM incidents
    INNER JOIN users ON users.id = incidents.created_by
    WHERE
      incidents.status IN ('abierta', 'en_proceso')
      OR (
        incidents.created_by = ?
        AND ${recentIncidentCondition}
      )
    ORDER BY
      CASE incidents.status
        WHEN 'abierta' THEN 0
        WHEN 'en_proceso' THEN 1
        ELSE 2
      END,
      CASE WHEN incidents.created_by = ? THEN 0 ELSE 1 END,
      CASE incidents.priority
        WHEN 'alta' THEN 0
        WHEN 'media' THEN 1
        ELSE 2
      END,
      ${recentIncidentOrder},
      incidents.id DESC
    LIMIT ?
  `,
    [userId, userId, userId, limit]
  );
}

async function getTodayAgenda(userId, hoursWindow = 4) {
  const db = await getDb();
  const { now, today, weekDay } = getLocalTodayContext();
  const horizon = new Date(now.getTime() + hoursWindow * 60 * 60 * 1000);

  const [personalEvents, generalEvents, scheduleBlocks] = await Promise.all([
    db.all(
      `
      SELECT id, title, event_date, start_time, end_time, category
      FROM personal_events
      WHERE user_id = ? AND event_date = ?
      ORDER BY start_time ASC, id ASC
    `,
      [userId, today]
    ),
    db.all(
      `
      SELECT id, title, event_date, start_time, end_time, event_type, location
      FROM general_events
      WHERE event_date = ?
      ORDER BY start_time ASC, id ASC
    `,
      [today]
    ),
    db.all(
      `
      SELECT id, day_of_week, start_time, end_time, group_name, subject_name, classroom
      FROM schedule_blocks
      WHERE user_id = ? AND day_of_week = ?
      ORDER BY start_time ASC, id ASC
    `,
      [userId, weekDay]
    ),
  ]);

  const agendaItems = [
    ...personalEvents.map((event) => ({
      source: 'personal',
      sourceLabel: 'Personal',
      title: event.title,
      startTime: event.start_time,
      endTime: event.end_time,
      eventDate: event.event_date,
      eventType: null,
      category: event.category,
      location: null,
      url: `/calendario/agenda/eventos/${event.id}`,
    })),
    ...generalEvents.map((event) => ({
      source: 'general',
      sourceLabel: 'General',
      title: event.title,
      startTime: event.start_time,
      endTime: event.end_time,
      eventDate: event.event_date,
      eventType: event.event_type,
      category: null,
      location: event.location,
      url: `/calendario/agenda/centro/${event.id}`,
    })),
    ...scheduleBlocks.map((block) => ({
      source: 'schedule',
      sourceLabel: 'Horario docente',
      title: `${block.subject_name} · ${block.group_name}`,
      startTime: block.start_time,
      endTime: block.end_time,
      eventDate: today,
      eventType: null,
      category: null,
      location: block.classroom,
      url: '/calendario/horario',
    })),
  ]
    .map((item) => {
      const startsAt = toDateWithTime(item.eventDate, item.startTime);
      const endsAt = toDateWithTime(item.eventDate, item.endTime) || startsAt;
      const hasEnded = endsAt ? endsAt < now : false;
      const isOngoing = startsAt && endsAt ? startsAt <= now && endsAt >= now : false;
      const isUpcomingWindow = startsAt ? startsAt >= now && startsAt <= horizon : false;

      return {
        ...item,
        hasEnded,
        isOngoing,
        isUpcomingWindow,
        sortValue: startsAt ? startsAt.getTime() : Number.MAX_SAFE_INTEGER,
      };
    })
    .filter((item) => !item.hasEnded)
    .sort((first, second) => first.sortValue - second.sortValue || first.title.localeCompare(second.title));

  return {
    items: agendaItems,
    hasUpcomingWindow: agendaItems.some((item) => item.isUpcomingWindow || item.isOngoing),
  };
}

async function getPendingConversations(userId, limit = 5) {
  const db = await getDb();
  const unreadComparison =
    db.dialect === 'postgres'
      ? "messages.created_at > COALESCE(conversation_participants.last_read_at, TIMESTAMPTZ '1970-01-01 00:00:00+00')"
      : "datetime(messages.created_at) > datetime(COALESCE(conversation_participants.last_read_at, '1970-01-01'))";

  const rows = await db.all(
    `
    SELECT
      conversations.id,
      conversations.type,
      conversations.name,
      conversations.created_at,
      conversations.last_message_at,
      CASE
        WHEN conversations.type = 'group' THEN conversations.name
        ELSE (
          SELECT users.full_name
          FROM conversation_participants AS other_participants
          INNER JOIN users ON users.id = other_participants.user_id
          WHERE other_participants.conversation_id = conversations.id
            AND other_participants.user_id != ?
          ORDER BY other_participants.joined_at ASC
          LIMIT 1
        )
      END AS display_name,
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
        SELECT sender_id
        FROM messages
        WHERE messages.conversation_id = conversations.id
        ORDER BY messages.created_at DESC, messages.id DESC
        LIMIT 1
      ) AS last_sender_id,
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
      AND EXISTS (
        SELECT 1
        FROM messages
        WHERE messages.conversation_id = conversations.id
      )
    ORDER BY COALESCE(conversations.last_message_at, conversations.created_at) DESC, conversations.id DESC
    LIMIT ?
  `,
    [userId, userId, userId, limit * 3]
  );

  return rows
    .map((conversation) => {
      const unreadCount = Number(conversation.unread_count) || 0;
      const lastSenderId = Number.parseInt(conversation.last_sender_id, 10);
      const hasLastSender = Number.isInteger(lastSenderId);

      return {
        ...conversation,
        display_name:
          conversation.display_name ||
          (conversation.type === 'group' ? 'Grupo sin nombre' : 'Conversacion privada'),
        unread_count: unreadCount,
        needs_reply: hasLastSender ? lastSenderId !== userId : false,
      };
    })
    .filter((conversation) => conversation.unread_count > 0 || conversation.needs_reply)
    .slice(0, limit);
}

module.exports = {
  getRecentAnnouncements,
  getRelevantIncidents,
  getTodayAgenda,
  getPendingConversations,
};
