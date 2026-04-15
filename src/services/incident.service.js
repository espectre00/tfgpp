const incidentModel = require('../models/incident.model');

const INCIDENT_PRIORITIES = ['baja', 'media', 'alta'];
const INCIDENT_STATUSES = ['abierta', 'en_proceso', 'resuelta'];

function normalizeIncidentFilters(query = {}) {
  const status = INCIDENT_STATUSES.includes(query.status) ? query.status : '';
  const priority = INCIDENT_PRIORITIES.includes(query.priority) ? query.priority : '';
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 120) : '';

  return {
    status,
    priority,
    search,
  };
}

function getIncidentFormValues(input = {}) {
  return {
    title: typeof input.title === 'string' ? input.title.trim() : '',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    location: typeof input.location === 'string' ? input.location.trim() : '',
    priority: INCIDENT_PRIORITIES.includes(input.priority) ? input.priority : 'media',
  };
}

async function getIncidentListData(query) {
  const filters = normalizeIncidentFilters(query);

  const [stats, incidents] = await Promise.all([
    incidentModel.getIncidentStats(),
    incidentModel.listIncidents(filters),
  ]);

  return {
    filters,
    stats: {
      total: stats.total || 0,
      openCount: stats.openCount || 0,
      inProgressCount: stats.inProgressCount || 0,
      resolvedCount: stats.resolvedCount || 0,
    },
    incidents,
  };
}

async function getIncidentById(id) {
  return incidentModel.findIncidentById(id);
}

async function createIncident(data, currentUser) {
  const values = getIncidentFormValues(data);

  return incidentModel.createIncident({
    ...values,
    createdBy: currentUser.id,
  });
}

async function updateIncident(id, data) {
  const values = getIncidentFormValues(data);
  return incidentModel.updateIncident(id, values);
}

async function changeIncidentStatus(id, status) {
  return incidentModel.updateIncidentStatus(id, status);
}

module.exports = {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  normalizeIncidentFilters,
  getIncidentFormValues,
  getIncidentListData,
  getIncidentById,
  createIncident,
  updateIncident,
  changeIncidentStatus,
};
