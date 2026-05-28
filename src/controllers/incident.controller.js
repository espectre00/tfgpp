const { matchedData, validationResult } = require('express-validator');

const incidentService = require('../services/incident.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parseIncidentId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function renderIncidentNotFound(res) {
  return res.status(404).render('errors/404', {
    pageTitle: 'Incidencia no encontrada',
  });
}

function denyIncidentEdit(req, res, incidentId, incident) {
  const message =
    incident && incident.status === 'resuelta'
      ? 'Solo administración puede editar una incidencia resuelta.'
      : 'Solo la persona que la registró o administración pueden editar esta incidencia.';

  req.flash('error', message);
  return res.redirect(`/incidencias/${incidentId}`);
}

function denyIncidentStatusChange(req, res, incidentId) {
  req.flash('error', 'Solo administración puede cambiar el estado de una incidencia.');
  return res.redirect(`/incidencias/${incidentId}`);
}

function denyIncidentAssignment(req, res, incidentId) {
  req.flash('error', 'Solo administración puede asignar responsable a una incidencia.');
  return res.redirect(`/incidencias/${incidentId}`);
}

function getStatusOptions() {
  return incidentService.INCIDENT_STATUSES;
}

function getPriorityOptions() {
  return incidentService.INCIDENT_PRIORITIES;
}

async function listIncidents(req, res, next) {
  try {
    const { filters, stats, incidents, assignableUsers } = await incidentService.getIncidentListData(req.query);

    res.render('incidents/index', {
      pageTitle: 'Incidencias',
      incidents,
      filters,
      stats,
      assignableUsers,
      statusOptions: getStatusOptions(),
      priorityOptions: getPriorityOptions(),
    });
  } catch (error) {
    next(error);
  }
}

function showNewIncident(req, res) {
  res.render('incidents/new', {
    pageTitle: 'Nueva incidencia',
    values: incidentService.getIncidentFormValues(),
    fieldErrors: {},
    priorityOptions: getPriorityOptions(),
  });
}

async function createIncident(req, res, next) {
  try {
    const errors = validationResult(req);
    const values = incidentService.getIncidentFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('incidents/new', {
        pageTitle: 'Nueva incidencia',
        values,
        fieldErrors: getFieldErrors(req),
        priorityOptions: getPriorityOptions(),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const incident = await incidentService.createIncident(data, req.session.user);

    req.flash('success', 'La incidencia se ha registrado correctamente.');
    return res.redirect(`/incidencias/${incident.id}`);
  } catch (error) {
    return next(error);
  }
}

async function showIncident(req, res, next) {
  try {
    const incidentId = parseIncidentId(req.params.id);

    if (!incidentId) {
      return renderIncidentNotFound(res);
    }

    const incident = await incidentService.getIncidentById(incidentId);

    if (!incident) {
      return renderIncidentNotFound(res);
    }

    const canAssign = incidentService.canAssignIncident(req.session.user);
    const [historyEntries, assignableUsers] = await Promise.all([
      incidentService.getIncidentHistory(incidentId),
      canAssign ? incidentService.getAssignableUsers() : Promise.resolve([]),
    ]);

    return res.render('incidents/show', {
      pageTitle: 'Detalle de incidencia',
      incident,
      historyEntries,
      assignableUsers,
      statusOptions: getStatusOptions(),
      canEdit: incidentService.canEditIncident(req.session.user, incident),
      canChangeStatus: incidentService.canChangeIncidentStatus(req.session.user),
      canAssign,
    });
  } catch (error) {
    return next(error);
  }
}

async function showEditIncident(req, res, next) {
  try {
    const incidentId = parseIncidentId(req.params.id);

    if (!incidentId) {
      return renderIncidentNotFound(res);
    }

    const incident = await incidentService.getIncidentById(incidentId);

    if (!incident) {
      return renderIncidentNotFound(res);
    }

    if (!incidentService.canEditIncident(req.session.user, incident)) {
      return denyIncidentEdit(req, res, incidentId, incident);
    }

    return res.render('incidents/edit', {
      pageTitle: 'Editar incidencia',
      incident,
      values: incidentService.getIncidentFormValues(incident),
      fieldErrors: {},
      priorityOptions: getPriorityOptions(),
    });
  } catch (error) {
    return next(error);
  }
}

async function updateIncident(req, res, next) {
  try {
    const incidentId = parseIncidentId(req.params.id);

    if (!incidentId) {
      return renderIncidentNotFound(res);
    }

    const incident = await incidentService.getIncidentById(incidentId);

    if (!incident) {
      return renderIncidentNotFound(res);
    }

    if (!incidentService.canEditIncident(req.session.user, incident)) {
      return denyIncidentEdit(req, res, incidentId, incident);
    }

    const errors = validationResult(req);
    const values = incidentService.getIncidentFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('incidents/edit', {
        pageTitle: 'Editar incidencia',
        incident,
        values,
        fieldErrors: getFieldErrors(req),
        priorityOptions: getPriorityOptions(),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await incidentService.updateIncident(incidentId, data, req.session.user, incident);

    req.flash('success', 'La incidencia se ha actualizado correctamente.');
    return res.redirect(`/incidencias/${incidentId}`);
  } catch (error) {
    return next(error);
  }
}

async function updateIncidentStatus(req, res, next) {
  try {
    const incidentId = parseIncidentId(req.params.id);

    if (!incidentId) {
      return renderIncidentNotFound(res);
    }

    const incident = await incidentService.getIncidentById(incidentId);

    if (!incident) {
      return renderIncidentNotFound(res);
    }

    if (!incidentService.canChangeIncidentStatus(req.session.user, incident)) {
      return denyIncidentStatusChange(req, res, incidentId);
    }

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        req.flash('error', 'El estado seleccionado no es válido.');
      return res.redirect(`/incidencias/${incidentId}`);
    }

    const data = matchedData(req, { locations: ['body'] });
    await incidentService.changeIncidentStatus(incidentId, data.status, req.session.user, incident);

    req.flash('success', 'El estado de la incidencia se ha actualizado.');
    return res.redirect(`/incidencias/${incidentId}`);
  } catch (error) {
    return next(error);
  }
}

async function updateIncidentAssignment(req, res, next) {
  try {
    const incidentId = parseIncidentId(req.params.id);

    if (!incidentId) {
      return renderIncidentNotFound(res);
    }

    const incident = await incidentService.getIncidentById(incidentId);

    if (!incident) {
      return renderIncidentNotFound(res);
    }

    if (!incidentService.canAssignIncident(req.session.user)) {
      return denyIncidentAssignment(req, res, incidentId);
    }

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        req.flash('error', 'El responsable seleccionado no es válido.');
      return res.redirect(`/incidencias/${incidentId}`);
    }

    const data = matchedData(req, { locations: ['body'] });
    const assignedTo = Object.prototype.hasOwnProperty.call(data, 'assignedTo') ? data.assignedTo : null;

    if (assignedTo) {
      const assignee = await incidentService.findAssignableUserById(assignedTo);

      if (!assignee) {
        req.flash('error', 'La persona responsable debe ser un usuario activo de administración o profesorado.');
        return res.redirect(`/incidencias/${incidentId}`);
      }
    }

    await incidentService.changeIncidentAssignment(incidentId, assignedTo, req.session.user, incident);

    req.flash('success', assignedTo ? 'La incidencia ya tiene responsable asignado.' : 'La incidencia ha quedado sin responsable asignado.');
    return res.redirect(`/incidencias/${incidentId}`);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listIncidents,
  showNewIncident,
  createIncident,
  showIncident,
  showEditIncident,
  updateIncident,
  updateIncidentStatus,
  updateIncidentAssignment,
};
