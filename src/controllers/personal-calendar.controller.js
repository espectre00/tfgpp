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
    pageTitle: 'Evento personal no encontrado',
  });
}

function showNewPersonalEvent(req, res) {
  return res.render('calendar/personal/new', {
    pageTitle: 'Nuevo evento personal',
    section: 'agenda',
    values: calendarService.getPersonalEventFormValues(),
    fieldErrors: {},
  });
}

async function createPersonalEvent(req, res, next) {
  try {
    const errors = validationResult(req);
    const values = calendarService.getPersonalEventFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('calendar/personal/new', {
        pageTitle: 'Nuevo evento personal',
        section: 'agenda',
        values,
        fieldErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const event = await calendarService.createPersonalEvent(data, req.session.user);

    req.flash('success', 'El evento personal se ha creado correctamente.');
    return res.redirect(`/calendario/agenda/eventos/${event.id}`);
  } catch (error) {
    if (error && error.isValidationError) {
      return res.status(422).render('calendar/personal/new', {
        pageTitle: 'Nuevo evento personal',
        section: 'agenda',
        values: calendarService.getPersonalEventFormValues(req.body),
        fieldErrors: {
          [error.field]: { msg: error.message },
        },
      });
    }

    return next(error);
  }
}

async function showPersonalEvent(req, res, next) {
  try {
    const eventId = parseId(req.params.id);

    if (!eventId) {
      return renderNotFound(res);
    }

    const event = await calendarService.getPersonalEventById(eventId, req.session.user.id);

    if (!event) {
      return renderNotFound(res);
    }

    return res.render('calendar/personal/show', {
      pageTitle: 'Detalle de evento personal',
      section: 'agenda',
      event,
    });
  } catch (error) {
    return next(error);
  }
}

async function showEditPersonalEvent(req, res, next) {
  try {
    const eventId = parseId(req.params.id);

    if (!eventId) {
      return renderNotFound(res);
    }

    const event = await calendarService.getPersonalEventById(eventId, req.session.user.id);

    if (!event) {
      return renderNotFound(res);
    }

    return res.render('calendar/personal/edit', {
      pageTitle: 'Editar evento personal',
      section: 'agenda',
      event,
      values: calendarService.getPersonalEventFormValues(event),
      fieldErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function updatePersonalEvent(req, res, next) {
  let event = null;

  try {
    const eventId = parseId(req.params.id);

    if (!eventId) {
      return renderNotFound(res);
    }

    event = await calendarService.getPersonalEventById(eventId, req.session.user.id);

    if (!event) {
      return renderNotFound(res);
    }

    const errors = validationResult(req);
    const values = calendarService.getPersonalEventFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('calendar/personal/edit', {
        pageTitle: 'Editar evento personal',
        section: 'agenda',
        event,
        values,
        fieldErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await calendarService.updatePersonalEvent(eventId, req.session.user.id, data);

    req.flash('success', 'El evento personal se ha actualizado correctamente.');
    return res.redirect(`/calendario/agenda/eventos/${eventId}`);
  } catch (error) {
    if (error && error.isValidationError) {
      return res.status(422).render('calendar/personal/edit', {
        pageTitle: 'Editar evento personal',
        section: 'agenda',
        event,
        values: calendarService.getPersonalEventFormValues(req.body),
        fieldErrors: {
          [error.field]: { msg: error.message },
        },
      });
    }

    return next(error);
  }
}

async function deletePersonalEvent(req, res, next) {
  try {
    const eventId = parseId(req.params.id);

    if (!eventId) {
      return renderNotFound(res);
    }

    const event = await calendarService.getPersonalEventById(eventId, req.session.user.id);

    if (!event) {
      return renderNotFound(res);
    }

    await calendarService.deletePersonalEvent(eventId, req.session.user.id);

    req.flash('success', 'El evento personal se ha eliminado correctamente.');
    return res.redirect('/calendario/agenda');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  showNewPersonalEvent,
  createPersonalEvent,
  showPersonalEvent,
  showEditPersonalEvent,
  updatePersonalEvent,
  deletePersonalEvent,
};
