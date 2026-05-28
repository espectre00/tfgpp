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

function showNewGeneralEvent(req, res) {
  return res.render('calendar/general/new', {
    pageTitle: 'Nuevo evento del centro',
    section: 'agenda',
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
        pageTitle: 'Nuevo evento del centro',
        section: 'agenda',
        values,
        fieldErrors: getFieldErrors(req),
        eventTypeOptions: calendarService.GENERAL_EVENT_TYPES,
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const event = await calendarService.createGeneralEvent(data, req.session.user);

    req.flash('success', 'El evento del centro se ha creado correctamente.');
    return res.redirect(`/calendario/agenda/centro/${event.id}`);
  } catch (error) {
    if (error && error.isValidationError) {
      return res.status(422).render('calendar/general/new', {
        pageTitle: 'Nuevo evento del centro',
        section: 'agenda',
        values: calendarService.getGeneralEventFormValues(req.body),
        fieldErrors: {
          [error.field]: { msg: error.message },
        },
        eventTypeOptions: calendarService.GENERAL_EVENT_TYPES,
      });
    }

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
      pageTitle: 'Detalle de evento del centro',
      section: 'agenda',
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
      pageTitle: 'Editar evento del centro',
      section: 'agenda',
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
  let event = null;

  try {
    const eventId = parseId(req.params.id);

    if (!eventId) {
      return renderNotFound(res);
    }

    event = await calendarService.getGeneralEventById(eventId);

    if (!event) {
      return renderNotFound(res);
    }

    const errors = validationResult(req);
    const values = calendarService.getGeneralEventFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('calendar/general/edit', {
        pageTitle: 'Editar evento del centro',
        section: 'agenda',
        event,
        values,
        fieldErrors: getFieldErrors(req),
        eventTypeOptions: calendarService.GENERAL_EVENT_TYPES,
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await calendarService.updateGeneralEvent(eventId, data);

    req.flash('success', 'El evento del centro se ha actualizado correctamente.');
    return res.redirect(`/calendario/agenda/centro/${eventId}`);
  } catch (error) {
    if (error && error.isValidationError) {
      return res.status(422).render('calendar/general/edit', {
        pageTitle: 'Editar evento del centro',
        section: 'agenda',
        event,
        values: calendarService.getGeneralEventFormValues(req.body),
        fieldErrors: {
          [error.field]: { msg: error.message },
        },
        eventTypeOptions: calendarService.GENERAL_EVENT_TYPES,
      });
    }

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

    req.flash('success', 'El evento del centro se ha eliminado correctamente.');
    return res.redirect('/calendario/agenda');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  showNewGeneralEvent,
  createGeneralEvent,
  showGeneralEvent,
  showEditGeneralEvent,
  updateGeneralEvent,
  deleteGeneralEvent,
};
