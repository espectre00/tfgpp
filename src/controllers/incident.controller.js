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

function getStatusOptions() {
  return incidentService.INCIDENT_STATUSES;
}

function getPriorityOptions() {
  return incidentService.INCIDENT_PRIORITIES;
}

async function listIncidents(req, res, next) {
  try {
    const { filters, stats, incidents } = await incidentService.getIncidentListData(req.query);

    res.render('incidents/index', {
      pageTitle: 'Incidencias',
      incidents,
      filters,
      stats,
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

    return res.render('incidents/show', {
      pageTitle: 'Detalle de incidencia',
      incident,
      statusOptions: getStatusOptions(),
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
    await incidentService.updateIncident(incidentId, data);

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

    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      req.flash('error', 'El estado seleccionado no es valido.');
      return res.redirect(`/incidencias/${incidentId}`);
    }

    const data = matchedData(req, { locations: ['body'] });
    await incidentService.changeIncidentStatus(incidentId, data.status);

    req.flash('success', 'El estado de la incidencia se ha actualizado.');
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
};
