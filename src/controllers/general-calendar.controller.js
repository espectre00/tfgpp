const { matchedData, validationResult } = require('express-validator');

const calendarService = require('../services/calendar.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parseId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function renderNotFound(res) {
  return res.status(404).render('errors/404', {
    pageTitle: 'Evento no encontrado',
  });
}

async function listGeneralCalendar(req, res, next) {
  try {
    const { events, upcomingEvents } = await calendarService.getGeneralCalendarData();

    return res.render('calendar/general/index', {
      pageTitle: 'Calendario general',
      section: 'general',
      events,
      upcomingEvents,
    });
  } catch (error) {
    return next(error);
  }
}

function showNewGeneralEvent(req, res) {
  return res.render('calendar/general/new', {
    pageTitle: 'Nuevo evento general',
    section: 'general',
    values: calendarService.getGeneralEventFormValues(),
    fieldErrors: {},
    eventTypeOptions: calendarService.GENERAL_EVENT_TYPES,
  });
}

async function createGeneralEvent(req, res, next) {
  try {
    const errors = validationResult(req);
    const values = calendarService.getGeneralEventFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('calendar/general/new', {
        pageTitle: 'Nuevo evento general',
        section: 'general',
        values,
        fieldErrors: getFieldErrors(req),
        eventTypeOptions: calendarService.GENERAL_EVENT_TYPES,
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const event = await calendarService.createGeneralEvent(data, req.session.user);

    req.flash('success', 'El evento general se ha creado correctamente.');
    return res.redirect(`/calendario/general/${event.id}`);
  } catch (error) {
    return next(error);
  }
}

async function showGeneralEvent(req, res, next) {
  try {
    const eventId = parseId(req.params.id);

    if (!eventId) {
      return renderNotFound(res);
    }

    const event = await calendarService.getGeneralEventById(eventId);

    if (!event) {
      return renderNotFound(res);
    }

    return res.render('calendar/general/show', {
      pageTitle: 'Detalle de evento general',
      section: 'general',
      event,
    });
  } catch (error) {
    return next(error);
  }
}

async function showEditGeneralEvent(req, res, next) {
  try {
    const eventId = parseId(req.params.id);

    if (!eventId) {
      return renderNotFound(res);
    }

    const event = await calendarService.getGeneralEventById(eventId);

    if (!event) {
      return renderNotFound(res);
    }

    return res.render('calendar/general/edit', {
      pageTitle: 'Editar evento general',
      section: 'general',
      event,
      values: calendarService.getGeneralEventFormValues(event),
      fieldErrors: {},
      eventTypeOptions: calendarService.GENERAL_EVENT_TYPES,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateGeneralEvent(req, res, next) {
  try {
    const eventId = parseId(req.params.id);

    if (!eventId) {
      return renderNotFound(res);
    }

    const event = await calendarService.getGeneralEventById(eventId);

    if (!event) {
      return renderNotFound(res);
    }

    const errors = validationResult(req);
    const values = calendarService.getGeneralEventFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('calendar/general/edit', {
        pageTitle: 'Editar evento general',
        section: 'general',
        event,
        values,
        fieldErrors: getFieldErrors(req),
        eventTypeOptions: calendarService.GENERAL_EVENT_TYPES,
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await calendarService.updateGeneralEvent(eventId, data);

    req.flash('success', 'El evento general se ha actualizado correctamente.');
    return res.redirect(`/calendario/general/${eventId}`);
  } catch (error) {
    return next(error);
  }
}

async function deleteGeneralEvent(req, res, next) {
  try {
    const eventId = parseId(req.params.id);

    if (!eventId) {
      return renderNotFound(res);
    }

    const event = await calendarService.getGeneralEventById(eventId);

    if (!event) {
      return renderNotFound(res);
    }

    await calendarService.deleteGeneralEvent(eventId);

    req.flash('success', 'El evento general se ha eliminado correctamente.');
    return res.redirect('/calendario/general');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listGeneralCalendar,
  showNewGeneralEvent,
  createGeneralEvent,
  showGeneralEvent,
  showEditGeneralEvent,
  updateGeneralEvent,
  deleteGeneralEvent,
};
