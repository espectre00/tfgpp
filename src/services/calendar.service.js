const generalEventModel = require('../models/general-event.model');
const personalEventModel = require('../models/personal-event.model');
const scheduleModel = require('../models/schedule.model');
const userCalendarPreferenceModel = require('../models/user-calendar-preference.model');
const userModel = require('../models/user.model');
const academicService = require('./academic.service');

const GENERAL_EVENT_TYPES = [
  'reunion',
  'guardia',
  'evaluacion',
  'evento_centro',
  'sustitucion',
  'aviso_importante',
  'reserva_espacio',
];

const CALENDAR_DEFAULT_VIEW_OPTIONS = ['week', 'month'];
const WEEK_DAYS = [1, 2, 3, 4, 5];
const AGENDA_SOURCE_FILTERS = ['all', 'personal', 'global'];
const SCHEDULE_VIEW_CONFIG = {
  days: WEEK_DAYS,
  dayLabels: {
    1: 'Lunes',
    2: 'Martes',
    3: 'Miercoles',
    4: 'Jueves',
    5: 'Viernes',
  },
  startMinute: 0,
  endMinute: 1440,
  minutesPerHour: 60,
  slotHeightPx: 72,
  nowRefreshMs: 30000,
  initialScrollOffsetPx: 180,
  minBlockHeightPx: 44,
};
const SCHEDULE_SIMULATED_BLOCKS = [
  { dayOfWeek: 1, startTime: '08:00', endTime: '09:00', groupName: '1A', subjectName: 'Matematicas', classroom: 'Aula 3' },
  { dayOfWeek: 1, startTime: '09:00', endTime: '10:00', groupName: '2B', subjectName: 'Fisica', classroom: 'Lab 1' },
  { dayOfWeek: 1, startTime: '10:30', endTime: '11:30', groupName: '3A', subjectName: 'Tutoria', classroom: 'Aula 5' },
  { dayOfWeek: 1, startTime: '12:15', endTime: '13:15', groupName: '1A', subjectName: 'Matematicas', classroom: 'Aula 3' },
  { dayOfWeek: 1, startTime: '13:00', endTime: '14:00', groupName: '4B', subjectName: 'Tecnologia', classroom: 'Taller 2' },
  { dayOfWeek: 1, startTime: '15:00', endTime: '16:00', groupName: '2C', subjectName: 'Refuerzo', classroom: 'Aula 2' },
  { dayOfWeek: 2, startTime: '08:30', endTime: '09:30', groupName: '3B', subjectName: 'Quimica', classroom: 'Lab 2' },
  { dayOfWeek: 2, startTime: '09:30', endTime: '10:30', groupName: '1B', subjectName: 'Matematicas', classroom: 'Aula 4' },
  { dayOfWeek: 2, startTime: '10:45', endTime: '11:45', groupName: '2A', subjectName: 'Fisica', classroom: 'Lab 1' },
  { dayOfWeek: 2, startTime: '12:15', endTime: '13:15', groupName: '2A', subjectName: 'Laboratorio', classroom: 'Lab 1' },
  { dayOfWeek: 2, startTime: '15:30', endTime: '16:30', groupName: '4A', subjectName: 'TIC', classroom: 'Aula Info' },
  { dayOfWeek: 3, startTime: '08:00', endTime: '09:00', groupName: '1C', subjectName: 'Matematicas', classroom: 'Aula 1' },
  { dayOfWeek: 3, startTime: '10:00', endTime: '11:00', groupName: '3A', subjectName: 'Fisica', classroom: 'Lab 1' },
  { dayOfWeek: 3, startTime: '12:15', endTime: '13:15', groupName: '4C', subjectName: 'Robotica', classroom: 'Taller 1' },
  { dayOfWeek: 3, startTime: '15:00', endTime: '16:00', groupName: '2B', subjectName: 'Refuerzo', classroom: 'Aula 6' },
  { dayOfWeek: 4, startTime: '08:00', endTime: '09:00', groupName: '2C', subjectName: 'Matematicas', classroom: 'Aula 2' },
  { dayOfWeek: 4, startTime: '09:00', endTime: '10:00', groupName: '3C', subjectName: 'Fisica', classroom: 'Lab 1' },
  { dayOfWeek: 4, startTime: '10:30', endTime: '11:30', groupName: '1B', subjectName: 'Matematicas', classroom: 'Aula 4' },
  { dayOfWeek: 4, startTime: '12:30', endTime: '13:30', groupName: '4B', subjectName: 'Proyecto', classroom: 'Aula Multi' },
  { dayOfWeek: 4, startTime: '16:00', endTime: '17:00', groupName: '1C', subjectName: 'Refuerzo', classroom: 'Aula 1' },
  { dayOfWeek: 5, startTime: '08:00', endTime: '09:00', groupName: '4A', subjectName: 'Tecnologia', classroom: 'Taller 2' },
  { dayOfWeek: 5, startTime: '09:00', endTime: '10:00', groupName: '2A', subjectName: 'Fisica', classroom: 'Lab 1' },
  { dayOfWeek: 5, startTime: '10:30', endTime: '11:30', groupName: '3B', subjectName: 'Tutoria', classroom: 'Aula 5' },
  { dayOfWeek: 5, startTime: '12:15', endTime: '13:15', groupName: '1A', subjectName: 'Matematicas', classroom: 'Aula 3' },
  { dayOfWeek: 5, startTime: '15:00', endTime: '16:00', groupName: '4C', subjectName: 'Proyecto', classroom: 'Aula Multi' },
];

function createCalendarValidationError(field, message) {
  const error = new Error(message);
  error.isValidationError = true;
  error.field = field;
  return error;
}

function toDateKey(value) {
  if (!value) {
    return '';
  }

  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const day = String(value.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const rawValue = String(value);

  if (/^\d{4}-\d{2}-\d{2}T/.test(rawValue)) {
    return rawValue.slice(0, 10);
  }

  return rawValue.length >= 10 ? rawValue.slice(0, 10) : rawValue;
}

function toDateFromKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const [year, month, day] = value.split('-').map((token) => Number.parseInt(token, 10));
  const parsedDate = new Date(year, month - 1, day);

  if (
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.getFullYear() !== year ||
    parsedDate.getMonth() !== month - 1 ||
    parsedDate.getDate() !== day
  ) {
    return null;
  }

  return parsedDate;
}

function addDays(date, amount) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + amount);
  return nextDate;
}

function getDateRangeKeys(startDate, endDate) {
  const startKey = toDateKey(startDate);
  const endKey = toDateKey(endDate);
  const dayKeys = [];
  let cursor = toDateFromKey(startKey);
  const limit = toDateFromKey(endKey);

  while (cursor && limit && cursor <= limit) {
    dayKeys.push(toDateKey(cursor));
    cursor = addDays(cursor, 1);
  }

  return dayKeys;
}

function normalizeGeneralEvent(event) {
  return {
    id: event.id,
    source: 'global',
    title: event.title,
    description: event.description || '',
    eventDate: toDateKey(event.event_date),
    startTime: event.start_time,
    endTime: event.end_time,
    categoryOrType: event.event_type,
    categoryLabel: 'Centro',
    location: event.location || '',
    isEditable: false,
    detailUrl: `/calendario/agenda/centro/${event.id}`,
  };
}

function normalizePersonalEvent(event) {
  return {
    id: event.id,
    source: 'personal',
    title: event.title,
    description: event.description || '',
    eventDate: toDateKey(event.event_date),
    startTime: event.start_time,
    endTime: event.end_time,
    categoryOrType: event.category || '',
    categoryLabel: event.category || 'Personal',
    location: '',
    isEditable: true,
    detailUrl: `/calendario/agenda/eventos/${event.id}`,
  };
}

function sortNormalizedEvents(items) {
  return [...items].sort((first, second) => {
    const firstValue = `${first.eventDate || ''} ${first.startTime || ''} ${String(first.id)}`;
    const secondValue = `${second.eventDate || ''} ${second.startTime || ''} ${String(second.id)}`;
    return firstValue.localeCompare(secondValue);
  });
}

function normalizeAgendaSourceFilter(value) {
  const source = typeof value === 'string' ? value.toLowerCase() : 'all';
  return AGENDA_SOURCE_FILTERS.includes(source) ? source : 'all';
}

function normalizeGlobalTypeFilter(value) {
  if (typeof value !== 'string') {
    return '';
  }

  return GENERAL_EVENT_TYPES.includes(value) ? value : '';
}

function normalizeCalendarDefaultView(value) {
  return value === 'week' ? 'week' : 'month';
}

function getDefaultCalendarPreferences() {
  return {
    showGlobalEvents: true,
    defaultView: 'month',
  };
}

function readBooleanCalendarPreference(value) {
  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'number') {
    return value !== 0;
  }

  if (typeof value === 'string') {
    const normalizedValue = value.trim().toLowerCase();

    if (['1', 'true', 'on'].includes(normalizedValue)) {
      return true;
    }

    if (['0', 'false', 'off'].includes(normalizedValue)) {
      return false;
    }
  }

  return undefined;
}

function buildCalendarPreferenceUpdate(input = {}) {
  const updates = {};
  const showGlobalEvents =
    readBooleanCalendarPreference(input.showGlobalEvents) ?? readBooleanCalendarPreference(input.show_global_events);
  const rawDefaultView =
    typeof input.defaultView === 'string'
      ? input.defaultView
      : typeof input.default_view === 'string'
        ? input.default_view
        : undefined;

  if (typeof showGlobalEvents === 'boolean') {
    updates.showGlobalEvents = showGlobalEvents;
  }

  if (typeof rawDefaultView === 'string') {
    updates.defaultView = normalizeCalendarDefaultView(rawDefaultView);
  }

  return updates;
}

function mergeCalendarPreferences(...sources) {
  const preferences = { ...getDefaultCalendarPreferences() };

  for (const source of sources) {
    const updates = buildCalendarPreferenceUpdate(source);

    if (typeof updates.showGlobalEvents === 'boolean') {
      preferences.showGlobalEvents = updates.showGlobalEvents;
    }

    if (typeof updates.defaultView === 'string') {
      preferences.defaultView = updates.defaultView;
    }
  }

  return preferences;
}

function isMissingCalendarPreferencesTableError(error) {
  return error && error.code === '42P01' && /user_calendar_preferences/i.test(String(error.message || ''));
}

function groupScheduleBlocksByDay(blocks) {
  const initial = WEEK_DAYS.reduce((accumulator, day) => {
    accumulator[day] = [];
    return accumulator;
  }, {});

  for (const block of blocks) {
    if (!initial[block.day_of_week]) {
      initial[block.day_of_week] = [];
    }

    initial[block.day_of_week].push(block);
  }

  return initial;
}

function timeStringToMinutes(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const matchedTime = value.trim().match(/^(\d{2}):(\d{2})(?::\d{2})?$/);

  if (!matchedTime) {
    return null;
  }

  const hours = Number.parseInt(matchedTime[1], 10);
  const minutes = Number.parseInt(matchedTime[2], 10);

  if (!Number.isInteger(hours) || !Number.isInteger(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }

  return hours * 60 + minutes;
}

function normalizeScheduleTimeLabel(value) {
  return typeof value === 'string' ? value.trim().slice(0, 5) : '';
}

function eventsOverlap(firstEvent, secondEvent) {
  if (!firstEvent || !secondEvent) {
    return false;
  }

  if (toDateKey(firstEvent.eventDate || firstEvent.event_date) !== toDateKey(secondEvent.eventDate || secondEvent.event_date)) {
    return false;
  }

  const firstStart = timeStringToMinutes(firstEvent.startTime || firstEvent.start_time);
  const firstEnd = timeStringToMinutes(firstEvent.endTime || firstEvent.end_time);
  const secondStart = timeStringToMinutes(secondEvent.startTime || secondEvent.start_time);
  const secondEnd = timeStringToMinutes(secondEvent.endTime || secondEvent.end_time);

  if ([firstStart, firstEnd, secondStart, secondEnd].some((value) => value === null)) {
    return false;
  }

  return firstStart < secondEnd && secondStart < firstEnd;
}

async function assertNoPersonalEventConflict(data, currentUser, excludeEventId = null) {
  const personalEvents = await personalEventModel.listPersonalEvents(currentUser.id);
  const conflictingEvent = personalEvents.find((event) => {
    if (excludeEventId && Number(event.id) === Number(excludeEventId)) {
      return false;
    }

    return eventsOverlap(data, event);
  });

  if (conflictingEvent) {
    throw createCalendarValidationError('startTime', 'Ya existe un evento personal solapado en esa franja horaria.');
  }
}

async function assertNoGeneralEventConflict(data, excludeEventId = null) {
  const generalEvents = await generalEventModel.listGeneralEvents();
  const conflictingEvent = generalEvents.find((event) => {
    if (excludeEventId && Number(event.id) === Number(excludeEventId)) {
      return false;
    }

    if (!eventsOverlap(data, event)) {
      return false;
    }

    if (data.location && event.location) {
      return String(data.location).trim().toLowerCase() === String(event.location).trim().toLowerCase();
    }

    return true;
  });

  if (conflictingEvent) {
    throw createCalendarValidationError('startTime', 'Ya existe un evento del centro incompatible en esa franja horaria.');
  }
}

function buildHourTicks() {
  const ticks = [];

  for (let hour = 0; hour < 24; hour += 1) {
    ticks.push({
      minute: hour * 60,
      label: `${String(hour).padStart(2, '0')}:00`,
    });
  }

  return ticks;
}

function buildSimulatedScheduleBlocks(userId) {
  return SCHEDULE_SIMULATED_BLOCKS.map((block, index) => ({
    id: -(index + 1),
    user_id: userId,
    day_of_week: block.dayOfWeek,
    start_time: block.startTime,
    end_time: block.endTime,
    group_name: block.groupName,
    subject_name: block.subjectName,
    classroom: block.classroom,
    teacher_name: '',
    teacher_username: '',
  }));
}

function getScheduleBlockTone(block) {
  const seed = `${block.subject_name || ''}-${block.group_name || ''}`;
  let hash = 0;

  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(index);
    hash |= 0;
  }

  const toneIndex = Math.abs(hash % 6) + 1;
  return `tone-${toneIndex}`;
}

function buildWeeklyScheduleViewModel(groupedBlocks, config = SCHEDULE_VIEW_CONFIG) {
  const viewModel = config.days.reduce((accumulator, day) => {
    const dayBlocks = groupedBlocks[day] || [];

    accumulator[day] = dayBlocks
      .map((block) => {
        const startMinute = timeStringToMinutes(block.start_time);
        let endMinute = timeStringToMinutes(block.end_time);

        if (startMinute === null || endMinute === null) {
          return null;
        }

        if (endMinute <= startMinute) {
          endMinute = startMinute + 1;
        }

        const durationMinutes = endMinute - startMinute;
        const topPx = (startMinute / config.minutesPerHour) * config.slotHeightPx;
        const rawHeight = (durationMinutes / config.minutesPerHour) * config.slotHeightPx;
        const heightPx = Math.max(config.minBlockHeightPx, rawHeight);

        return {
          id: block.id,
          dayOfWeek: day,
          startTime: normalizeScheduleTimeLabel(block.start_time),
          endTime: normalizeScheduleTimeLabel(block.end_time),
          startMinute,
          endMinute,
          durationMinutes,
          topPx,
          heightPx,
          subjectName: block.subject_name,
          groupName: block.group_name,
          classroom: block.classroom,
          teacherName: block.teacher_name || '',
          toneClass: getScheduleBlockTone(block),
        };
      })
      .filter(Boolean);

    return accumulator;
  }, {});

  return viewModel;
}

function getGeneralEventFormValues(input = {}) {
  return {
    title: typeof input.title === 'string' ? input.title.trim() : '',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    eventDate: typeof input.eventDate === 'string' ? input.eventDate : typeof input.event_date === 'string' ? input.event_date : '',
    startTime: typeof input.startTime === 'string' ? input.startTime : typeof input.start_time === 'string' ? input.start_time : '',
    endTime: typeof input.endTime === 'string' ? input.endTime : typeof input.end_time === 'string' ? input.end_time : '',
    eventType: GENERAL_EVENT_TYPES.includes(input.eventType)
      ? input.eventType
      : GENERAL_EVENT_TYPES.includes(input.event_type)
        ? input.event_type
        : 'reunion',
    location: typeof input.location === 'string' ? input.location.trim() : '',
  };
}

function getPersonalEventFormValues(input = {}) {
  return {
    title: typeof input.title === 'string' ? input.title.trim() : '',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    eventDate: typeof input.eventDate === 'string' ? input.eventDate : typeof input.event_date === 'string' ? input.event_date : '',
    startTime: typeof input.startTime === 'string' ? input.startTime : typeof input.start_time === 'string' ? input.start_time : '',
    endTime: typeof input.endTime === 'string' ? input.endTime : typeof input.end_time === 'string' ? input.end_time : '',
    category: typeof input.category === 'string' ? input.category.trim() : '',
  };
}

function getScheduleBlockFormValues(input = {}) {
  return {
    userId: typeof input.userId === 'string' ? input.userId : input.user_id ? String(input.user_id) : '',
    dayOfWeek: typeof input.dayOfWeek === 'string' ? input.dayOfWeek : input.day_of_week ? String(input.day_of_week) : '1',
    startTime: typeof input.startTime === 'string' ? input.startTime : typeof input.start_time === 'string' ? input.start_time : '',
    endTime: typeof input.endTime === 'string' ? input.endTime : typeof input.end_time === 'string' ? input.end_time : '',
    groupName: typeof input.groupName === 'string' ? input.groupName.trim() : typeof input.group_name === 'string' ? input.group_name.trim() : '',
    subjectName: typeof input.subjectName === 'string' ? input.subjectName.trim() : typeof input.subject_name === 'string' ? input.subject_name.trim() : '',
    classroom: typeof input.classroom === 'string' ? input.classroom.trim() : '',
  };
}

async function getGeneralEventById(id) {
  return generalEventModel.findGeneralEventById(id);
}

async function createGeneralEvent(data, currentUser) {
  await assertNoGeneralEventConflict(data);
  return generalEventModel.createGeneralEvent({
    ...data,
    createdBy: currentUser.id,
  });
}

async function updateGeneralEvent(id, data) {
  await assertNoGeneralEventConflict(data, id);
  return generalEventModel.updateGeneralEvent(id, data);
}

async function deleteGeneralEvent(id) {
  return generalEventModel.deleteGeneralEvent(id);
}

async function getPersonalEventById(id, userId) {
  return personalEventModel.findPersonalEventByIdForUser(id, userId);
}

async function createPersonalEvent(data, currentUser) {
  await assertNoPersonalEventConflict(data, currentUser);
  return personalEventModel.createPersonalEvent({
    ...data,
    userId: currentUser.id,
  });
}

async function updatePersonalEvent(id, userId, data) {
  await assertNoPersonalEventConflict(data, { id: userId }, id);
  return personalEventModel.updatePersonalEvent(id, userId, data);
}

async function deletePersonalEvent(id, userId) {
  return personalEventModel.deletePersonalEvent(id, userId);
}

async function getOwnScheduleData(userId, options = {}) {
  await academicService.syncAcademicConfigToAcademicWorkspace(userId);

  const [user, blocksRaw] = await Promise.all([userModel.findById(userId), scheduleModel.listScheduleBlocksByUser(userId)]);
  const shouldUseSimulated = options.forceSimulated === true;
  const blocks = shouldUseSimulated ? buildSimulatedScheduleBlocks(userId) : blocksRaw;
  const groupedBlocks = groupScheduleBlocksByDay(blocks);
  const viewConfig = { ...SCHEDULE_VIEW_CONFIG };
  const viewModel = buildWeeklyScheduleViewModel(groupedBlocks, viewConfig);
  const hourTicks = buildHourTicks();

  return {
    user,
    blocks,
    groupedBlocks,
    weekDays: WEEK_DAYS,
    viewConfig,
    viewModel,
    hourTicks,
    isSimulated: shouldUseSimulated,
  };
}

async function getScheduleManagementData(targetUserId) {
  await academicService.syncAcademicConfigToAcademicWorkspace(targetUserId);

  const [users, user, blocks] = await Promise.all([
    userModel.listActiveUsers(),
    userModel.findById(targetUserId),
    scheduleModel.listScheduleBlocksByUser(targetUserId),
  ]);

  return {
    users,
    user,
    blocks,
    groupedBlocks: groupScheduleBlocksByDay(blocks),
    weekDays: WEEK_DAYS,
  };
}

async function getScheduleBlockById(id) {
  return scheduleModel.findScheduleBlockById(id);
}

async function createScheduleBlock(data, currentUser) {
  return scheduleModel.createScheduleBlock({
    ...data,
    createdBy: currentUser.id,
  });
}

async function updateScheduleBlock(id, data) {
  return scheduleModel.updateScheduleBlock(id, data);
}

async function deleteScheduleBlock(id) {
  return scheduleModel.deleteScheduleBlock(id);
}

async function getScheduleSelectableUsers() {
  return userModel.listActiveUsers();
}

async function getUserCalendarPreferences(userId, fallbackPreferences = {}) {
  try {
    const storedPreferences = await userCalendarPreferenceModel.findByUserId(userId);
    return mergeCalendarPreferences(fallbackPreferences, storedPreferences);
  } catch (error) {
    if (isMissingCalendarPreferencesTableError(error)) {
      return mergeCalendarPreferences(fallbackPreferences);
    }

    throw error;
  }
}

async function saveUserCalendarPreferences(userId, input, fallbackPreferences = {}) {
  const currentPreferences = await getUserCalendarPreferences(userId, fallbackPreferences);
  const nextPreferences = mergeCalendarPreferences(currentPreferences, input);

  try {
    const storedPreferences = await userCalendarPreferenceModel.upsertByUserId(userId, nextPreferences);
    return mergeCalendarPreferences(storedPreferences);
  } catch (error) {
    if (isMissingCalendarPreferencesTableError(error)) {
      return nextPreferences;
    }

    throw error;
  }
}

function getAgendaDefaultStartDate() {
  return new Date();
}

async function getUnifiedAgendaData(userId, options = {}) {
  const includeGlobal = options.includeGlobal !== false;
  const agendaView = options.view === 'month' ? 'month' : 'week';
  const sourceFilter = normalizeAgendaSourceFilter(options.source);
  const globalTypeFilter = normalizeGlobalTypeFilter(options.globalType);
  const startDate = options.startDate instanceof Date ? options.startDate : new Date();
  const endDate = options.endDate instanceof Date ? options.endDate : addDays(startDate, 6);
  const dayKeys = getDateRangeKeys(startDate, endDate);
  const rangeStartKey = dayKeys[0] || toDateKey(startDate);
  const rangeEndKey = dayKeys[dayKeys.length - 1] || toDateKey(endDate);

  const [personalEventsRaw, generalEventsRaw] = await Promise.all([
    personalEventModel.listPersonalEvents(userId),
    includeGlobal ? generalEventModel.listGeneralEvents() : Promise.resolve([]),
  ]);

  const personalEvents = personalEventsRaw
    .map(normalizePersonalEvent)
    .filter((event) => event.eventDate >= rangeStartKey && event.eventDate <= rangeEndKey);

  const globalEvents = generalEventsRaw
    .map(normalizeGeneralEvent)
    .filter((event) => event.eventDate >= rangeStartKey && event.eventDate <= rangeEndKey)
    .filter((event) => !globalTypeFilter || event.categoryOrType === globalTypeFilter);

  const filteredPersonalEvents = sourceFilter === 'global' ? [] : personalEvents;
  const filteredGlobalEvents = sourceFilter === 'personal' ? [] : globalEvents;
  const events = sortNormalizedEvents([...filteredPersonalEvents, ...filteredGlobalEvents]);
  const eventsByDay = dayKeys.reduce((accumulator, key) => {
    accumulator[key] = [];
    return accumulator;
  }, {});

  for (const event of events) {
    if (!eventsByDay[event.eventDate]) {
      eventsByDay[event.eventDate] = [];
    }

    eventsByDay[event.eventDate].push(event);
  }

  return {
    startDate,
    endDate,
    dayKeys,
    events,
    eventsByDay,
    counts: {
      total: events.length,
      personal: filteredPersonalEvents.length,
      global: filteredGlobalEvents.length,
    },
    filtersApplied: {
      view: agendaView,
      source: sourceFilter,
      globalType: globalTypeFilter,
      includeGlobal,
    },
  };
}

async function getCalendarOverviewData(userId, options = {}) {
  const includeGlobal = options.includeGlobal !== false;
  const today = new Date();
  const todayKey = toDateKey(today);
  const endDate = addDays(today, 6);

  const [agendaData, upcomingGlobalEventsRaw, scheduleData] = await Promise.all([
    getUnifiedAgendaData(userId, {
      includeGlobal,
      startDate: today,
      endDate,
    }),
    generalEventModel.getUpcomingGeneralEvents(5),
    getOwnScheduleData(userId),
  ]);

  const dayOfWeek = today.getDay();
  const mondayBasedDay = dayOfWeek === 0 ? 7 : dayOfWeek;
  const todayScheduleBlocks = (scheduleData.groupedBlocks[mondayBasedDay] || []).map((block) => ({
    ...block,
    eventDate: todayKey,
  }));

  return {
    todayKey,
    todayEvents: agendaData.eventsByDay[todayKey] || [],
    weekEvents: agendaData.events,
    upcomingGlobalEvents: upcomingGlobalEventsRaw.map(normalizeGeneralEvent),
    todayScheduleBlocks,
  };
}

module.exports = {
  GENERAL_EVENT_TYPES,
  CALENDAR_DEFAULT_VIEW_OPTIONS,
  WEEK_DAYS,
  getGeneralEventFormValues,
  getPersonalEventFormValues,
  getScheduleBlockFormValues,
  getGeneralEventById,
  createGeneralEvent,
  updateGeneralEvent,
  deleteGeneralEvent,
  createCalendarValidationError,
  getPersonalEventById,
  createPersonalEvent,
  updatePersonalEvent,
  deletePersonalEvent,
  getOwnScheduleData,
  getScheduleManagementData,
  getScheduleBlockById,
  createScheduleBlock,
  updateScheduleBlock,
  deleteScheduleBlock,
  getScheduleSelectableUsers,
  getUserCalendarPreferences,
  saveUserCalendarPreferences,
  getAgendaDefaultStartDate,
  getUnifiedAgendaData,
  getCalendarOverviewData,
  buildWeeklyScheduleViewModel,
  timeStringToMinutes,
};
