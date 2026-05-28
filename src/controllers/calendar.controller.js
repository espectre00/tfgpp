const calendarService = require('../services/calendar.service');
const { viewHelpers } = require('../config/view-helpers');

const AGENDA_PREFERENCES_KEY = 'calendarAgendaPreferences';

function getSessionAgendaPreferences(req) {
  const rawPreferences = req.session[AGENDA_PREFERENCES_KEY] || {};

  return {
    showGlobalEvents: rawPreferences.showGlobalEvents !== false,
    defaultView: rawPreferences.defaultView === 'week' ? 'week' : 'month',
  };
}

async function getAgendaPreferences(req) {
  const preferences = await calendarService.getUserCalendarPreferences(req.session.user.id, getSessionAgendaPreferences(req));
  req.session[AGENDA_PREFERENCES_KEY] = preferences;
  return preferences;
}

async function setAgendaPreferences(req, preferences) {
  const nextPreferences = await calendarService.saveUserCalendarPreferences(
    req.session.user.id,
    preferences,
    getSessionAgendaPreferences(req)
  );
  req.session[AGENDA_PREFERENCES_KEY] = nextPreferences;
  return nextPreferences;
}

function parseDateKey(value) {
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

function normalizeSourceFilter(value) {
  const source = typeof value === 'string' ? value.toLowerCase() : 'all';
  return ['all', 'personal', 'global'].includes(source) ? source : 'all';
}

function normalizeGlobalTypeFilter(value) {
  if (typeof value !== 'string' || !calendarService.GENERAL_EVENT_TYPES.includes(value)) {
    return '';
  }

  return value;
}

function normalizeAgendaView(value) {
  return value === 'week' ? 'week' : 'month';
}

function resolveAgendaView(value, defaultView) {
  if (value === 'week' || value === 'month') {
    return value;
  }

  return normalizeAgendaView(defaultView);
}

function getAgendaPreferenceUpdates(body = {}) {
  const updates = {};

  if (Object.prototype.hasOwnProperty.call(body, 'showGlobalEvents')) {
    const rawToggleValue = Array.isArray(body.showGlobalEvents)
      ? body.showGlobalEvents[body.showGlobalEvents.length - 1]
      : body.showGlobalEvents;
    updates.showGlobalEvents = ['1', 'true', 'on'].includes(String(rawToggleValue || '').toLowerCase());
  }

  if (Object.prototype.hasOwnProperty.call(body, 'defaultView')) {
    updates.defaultView = normalizeAgendaView(body.defaultView);
  }

  return updates;
}

function requestExpectsJson(req) {
  return req.is('application/json') || (req.get('accept') || '').includes('application/json');
}

function capitalize(value) {
  if (!value) {
    return '';
  }

  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function buildAgendaQuery(params = {}) {
  const query = new URLSearchParams();

  if (params.view === 'week') {
    query.set('view', 'week');
  }

  if (params.start) {
    query.set('start', params.start);
  }

  if (params.day) {
    query.set('day', params.day);
  }

  if (params.source && params.source !== 'all') {
    query.set('source', params.source);
  }

  if (params.globalType) {
    query.set('globalType', params.globalType);
  }

  return query.toString();
}

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date, amount) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + amount);
  return nextDate;
}

function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function shiftMonthDay(date, amount) {
  const targetMonthStart = new Date(date.getFullYear(), date.getMonth() + amount, 1);
  const targetMonthEnd = new Date(targetMonthStart.getFullYear(), targetMonthStart.getMonth() + 1, 0);
  const day = Math.min(date.getDate(), targetMonthEnd.getDate());
  return new Date(targetMonthStart.getFullYear(), targetMonthStart.getMonth(), day);
}

function getStartOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function getEndOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function getMondayBasedDay(date) {
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

function getMonthGridStart(monthStartDate) {
  return addDays(monthStartDate, -(getMondayBasedDay(monthStartDate) - 1));
}

function getStartOfWeek(date) {
  return addDays(date, -(getMondayBasedDay(date) - 1));
}

function parseDateValue(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }

  if (typeof value !== 'string') {
    return null;
  }

  const normalizedValue = value.trim();

  if (!normalizedValue) {
    return null;
  }

  const matchedDateKey = normalizedValue.match(/^(\d{4}-\d{2}-\d{2})/);

  if (matchedDateKey) {
    return parseDateKey(matchedDateKey[1]);
  }

  const parsedDate = new Date(normalizedValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return new Date(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate());
}

function formatAgendaDayLabel(dayKey) {
  const date = parseDateKey(dayKey);

  if (!date) {
    return '';
  }

  return capitalize(
    new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date)
  );
}

function formatEventTimeLabel(event) {
  if (event.startTime && event.endTime) {
    return `${event.startTime} - ${event.endTime}`;
  }

  if (event.startTime) {
    return event.startTime;
  }

  return 'Todo el día';
}

function normalizeQuickEventScope(value, isAdmin) {
  if (value === 'global') {
    return 'global';
  }

  return 'personal';
}

function getEventViewUrl(event) {
  return event.detailUrl;
}

function getEventEditUrl(event, currentUserRole) {
  if (event.source === 'personal') {
    return `/calendario/agenda/eventos/${event.id}/editar`;
  }

  if (event.source === 'global' && currentUserRole === 'admin') {
    return `/calendario/agenda/centro/${event.id}/editar`;
  }

  return '';
}

function canEditEvent(event, currentUserRole) {
  return Boolean(getEventEditUrl(event, currentUserRole));
}

function formatEventDateLabel(event) {
  const date = parseDateKey(event.eventDate);

  if (!date) {
    return '';
  }

  return capitalize(
    new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date)
  );
}

function normalizeCreatedPersonalEvent(event) {
  return {
    id: event.id,
    source: 'personal',
    title: event.title,
    description: event.description || '',
    eventDate: String(event.event_date || event.eventDate || '').slice(0, 10),
    startTime: event.start_time || event.startTime || '',
    endTime: event.end_time || event.endTime || '',
    categoryOrType: event.category || '',
    categoryLabel: event.category || 'Personal',
    location: '',
    detailUrl: `/calendario/agenda/eventos/${event.id}`,
  };
}

function normalizeCreatedGeneralEvent(event) {
  return {
    id: event.id,
    source: 'global',
    title: event.title,
    description: event.description || '',
    eventDate: String(event.event_date || event.eventDate || '').slice(0, 10),
    startTime: event.start_time || event.startTime || '',
    endTime: event.end_time || event.endTime || '',
    categoryOrType: event.event_type || event.eventType || '',
    categoryLabel: 'Centro',
    location: event.location || '',
    detailUrl: `/calendario/agenda/centro/${event.id}`,
  };
}

function validateQuickEventPayload(body, currentUserRole) {
  const isAdmin = currentUserRole === 'admin';
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const scope = normalizeQuickEventScope(body.scope, isAdmin);
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const eventDate = typeof body.eventDate === 'string' ? body.eventDate.trim() : '';
  const startTime = typeof body.startTime === 'string' ? body.startTime.trim() : '';
  const endTime = typeof body.endTime === 'string' ? body.endTime.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const eventType = typeof body.eventType === 'string' ? body.eventType.trim() : '';
  const location = typeof body.location === 'string' ? body.location.trim() : '';
  const fieldErrors = {};

  if (!title) {
    fieldErrors.title = 'Debes indicar un título.';
  } else if (title.length < 4 || title.length > 140) {
    fieldErrors.title = 'El título debe tener entre 4 y 140 caracteres.';
  }

  if (!parseDateKey(eventDate)) {
    fieldErrors.eventDate = 'Debes indicar una fecha válida.';
  }

  if (!/^\d{2}:\d{2}$/.test(startTime)) {
    fieldErrors.startTime = 'Debes indicar una hora de inicio válida.';
  }

  if (!/^\d{2}:\d{2}$/.test(endTime)) {
    fieldErrors.endTime = 'Debes indicar una hora de fin válida.';
  } else if (/^\d{2}:\d{2}$/.test(startTime) && endTime <= startTime) {
    fieldErrors.endTime = 'La hora de fin debe ser posterior a la hora de inicio.';
  }

  if (description.length > 3000) {
    fieldErrors.description = 'La descripción no puede superar los 3000 caracteres.';
  }

  if (scope === 'global') {
    if (!calendarService.GENERAL_EVENT_TYPES.includes(eventType)) {
        fieldErrors.eventType = 'Debes seleccionar un tipo de evento válido.';
    }

    if (location.length > 160) {
      fieldErrors.location = 'La ubicación no puede superar los 160 caracteres.';
    }
  } else if (category.length > 120) {
      fieldErrors.category = 'La categoría no puede superar los 120 caracteres.';
  }

  return {
    isValid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    data:
      scope === 'global'
        ? {
            scope,
            title,
            description: description || title,
            eventDate,
            startTime,
            endTime,
            eventType: calendarService.GENERAL_EVENT_TYPES.includes(eventType)
              ? eventType
              : calendarService.GENERAL_EVENT_TYPES[0],
            location,
          }
        : {
            scope,
            title,
            description,
            eventDate,
            startTime,
            endTime,
            category,
          },
  };
}

function buildFullCalendarEvent(event, currentUserRole) {
  const hasStartTime = typeof event.startTime === 'string' && event.startTime;
  const hasEndTime = typeof event.endTime === 'string' && event.endTime;
  const sourceLabel = event.source === 'global' ? 'Centro' : 'Personal';
  const categoryLabel =
    event.source === 'global'
      ? viewHelpers.getCalendarEventTypeLabel(event.categoryOrType)
      : event.categoryLabel || 'Personal';
  const viewUrl = getEventViewUrl(event);
  const editUrl = getEventEditUrl(event, currentUserRole);
  const calendarEvent = {
    id: `${event.source}-${event.id}`,
    title: event.title,
    start: hasStartTime ? `${event.eventDate}T${event.startTime}` : event.eventDate,
    allDay: !hasStartTime,
    url: viewUrl,
    classNames: ['calendar-feed-event', `is-${event.source}`],
    extendedProps: {
      detailUrl: viewUrl,
      viewUrl,
      editUrl,
      canEdit: canEditEvent(event, currentUserRole),
      source: event.source,
      sourceLabel,
      description: event.description || '',
      location: event.location || '',
      categoryLabel,
      dateLabel: formatEventDateLabel(event),
      timeLabel: formatEventTimeLabel(event),
    },
  };

  if (hasStartTime && hasEndTime) {
    calendarEvent.end = `${event.eventDate}T${event.endTime}`;
  }

  return calendarEvent;
}

async function showCalendarOverview(req, res, next) {
  try {
    const preferences = await getAgendaPreferences(req);
    const data = await calendarService.getCalendarOverviewData(req.session.user.id, {
      includeGlobal: preferences.showGlobalEvents,
    });

    return res.render('calendar/index', {
      pageTitle: 'Calendario',
      section: 'overview',
      includeGlobalEvents: preferences.showGlobalEvents,
      agendaDefaultView: preferences.defaultView,
      todayKey: data.todayKey,
      todayEvents: data.todayEvents,
      weekEvents: data.weekEvents,
      upcomingGlobalEvents: data.upcomingGlobalEvents,
      todayScheduleBlocks: data.todayScheduleBlocks,
    });
  } catch (error) {
    return next(error);
  }
}

async function showCalendarAgenda(req, res, next) {
  try {
    const preferences = await getAgendaPreferences(req);
    const agendaView = resolveAgendaView(req.query.view, preferences.defaultView);
    const anchorDate = parseDateValue(req.query.start) || calendarService.getAgendaDefaultStartDate();
    const requestedDayDate = parseDateKey(req.query.day);
    const sourceFilter = 'all';
    const globalTypeFilter = '';
    const baseDate = requestedDayDate || anchorDate;
    let currentStartDate = baseDate;
    let startDate = baseDate;
    let endDate = addDays(baseDate, 6);
    if (agendaView === 'month') {
      currentStartDate = getStartOfMonth(anchorDate);
      startDate = getMonthGridStart(currentStartDate);
      endDate = addDays(startDate, 41);
    } else {
      currentStartDate = getStartOfWeek(anchorDate);
      startDate = currentStartDate;
      endDate = addDays(startDate, 6);
    }

    const currentStartKey = toDateKey(currentStartDate);

    const agendaData = await calendarService.getUnifiedAgendaData(req.session.user.id, {
      includeGlobal: preferences.showGlobalEvents,
      startDate,
      endDate,
      source: sourceFilter,
      globalType: globalTypeFilter,
      view: agendaView,
    });

    const requestedDayKey = requestedDayDate ? toDateKey(requestedDayDate) : toDateKey(baseDate);
    const selectedDayKey = agendaData.dayKeys.includes(requestedDayKey) ? requestedDayKey : agendaData.dayKeys[0] || currentStartKey;
    const currentQuery = buildAgendaQuery({
      view: agendaView,
      start: currentStartKey,
      day: selectedDayKey,
    });

    return res.render('calendar/agenda/index', {
      pageTitle: 'Agenda',
      section: 'agenda',
      includeGlobalEvents: preferences.showGlobalEvents,
      agendaCurrentView: agendaView,
      currentStartKey,
      currentQuery,
      returnToPath: `/calendario/agenda${currentQuery ? `?${currentQuery}` : ''}`,
      agendaCalendarConfig: {
        feedUrl: '/calendario/agenda/feed',
        initialView: agendaView === 'week' ? 'timeGridWeek' : 'dayGridMonth',
        initialDate: selectedDayKey,
        initialStartKey: currentStartKey,
        includeGlobalEvents: preferences.showGlobalEvents,
        defaultView: preferences.defaultView,
        preferencesUrl: '/calendario/preferencias',
        isAdmin: req.session.user.role === 'admin',
        quickCreateUrl: '/calendario/agenda/quick-create',
        generalEventTypeOptions: calendarService.GENERAL_EVENT_TYPES.map((option) => ({
          value: option,
          label: viewHelpers.getCalendarEventTypeLabel(option),
        })),
        personalFormUrl: '/calendario/agenda/eventos/nuevo',
        generalFormUrl: '/calendario/agenda/centro/nuevo',
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function getAgendaEventsFeed(req, res, next) {
  try {
    const preferences = await getAgendaPreferences(req);
    const sourceFilter = 'all';
    const globalTypeFilter = '';
    const startDate = parseDateValue(req.query.start) || getMonthGridStart(getStartOfMonth(calendarService.getAgendaDefaultStartDate()));
    const endDateExclusive = parseDateValue(req.query.end);
    const endDate = endDateExclusive ? addDays(endDateExclusive, -1) : addDays(startDate, 41);
    const agendaData = await calendarService.getUnifiedAgendaData(req.session.user.id, {
      includeGlobal: preferences.showGlobalEvents,
      startDate,
      endDate,
      source: sourceFilter,
      globalType: globalTypeFilter,
    });

    return res.json({
      events: agendaData.events.map((event) => buildFullCalendarEvent(event, req.session.user.role)),
      counts: agendaData.counts,
    });
  } catch (error) {
    return next(error);
  }
}

async function createQuickAgendaEvent(req, res, next) {
  try {
    const validation = validateQuickEventPayload(req.body, req.session.user.role);

    if (!validation.isValid) {
      return res.status(422).json({
        ok: false,
        message: 'Revisa los datos del evento.',
        fieldErrors: validation.fieldErrors,
      });
    }

    const isGlobalEvent = validation.data.scope === 'global';

    if (isGlobalEvent && req.session.user.role !== 'admin') {
      return res.status(403).json({
        ok: false,
        message: 'No tienes permisos para crear eventos globales.',
      });
    }

    const event = isGlobalEvent
      ? await calendarService.createGeneralEvent(validation.data, req.session.user)
      : await calendarService.createPersonalEvent(validation.data, req.session.user);
    const normalizedEvent = isGlobalEvent ? normalizeCreatedGeneralEvent(event) : normalizeCreatedPersonalEvent(event);

    return res.status(201).json({
      ok: true,
      message: isGlobalEvent
        ? 'El evento del centro se ha creado correctamente.'
        : 'El evento personal se ha creado correctamente.',
      event: buildFullCalendarEvent(normalizedEvent, req.session.user.role),
    });
  } catch (error) {
    if (error && error.isValidationError) {
      return res.status(422).json({
        ok: false,
        message: error.message,
        fieldErrors: {
          [error.field]: error.message,
        },
      });
    }

    return next(error);
  }
}

async function updateAgendaPreferences(req, res, next) {
  try {
    const preferences = await setAgendaPreferences(req, getAgendaPreferenceUpdates(req.body));

    if (requestExpectsJson(req)) {
      return res.json({
        ok: true,
        preferences,
      });
    }

    const returnTo = typeof req.body.returnTo === 'string' ? req.body.returnTo : '/calendario/agenda';
    const redirectPath = returnTo.startsWith('/calendario') ? returnTo : '/calendario/agenda';

    return res.redirect(redirectPath);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  showCalendarOverview,
  showCalendarAgenda,
  getAgendaEventsFeed,
  createQuickAgendaEvent,
  updateAgendaPreferences,
};
