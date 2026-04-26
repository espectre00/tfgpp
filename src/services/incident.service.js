const incidentModel = require('../models/incident.model');
const userModel = require('../models/user.model');

const INCIDENT_PRIORITIES = ['baja', 'media', 'alta'];
const INCIDENT_STATUSES = ['abierta', 'en_proceso', 'resuelta'];
const INCIDENT_ASSIGNABLE_ROLES = ['admin', 'profesor'];
const INCIDENT_FIELD_LABELS = {
  title: 'Titulo',
  description: 'Descripcion',
  location: 'Ubicacion',
  priority: 'Prioridad',
};
const INCIDENT_STATUS_LABELS = {
  abierta: 'Abierta',
  en_proceso: 'En proceso',
  resuelta: 'Resuelta',
};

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

function parseNullableId(value) {
  const parsedValue = Number.parseInt(value, 10);
  return Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : null;
}

function safeParseJson(value) {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value);
  } catch (error) {
    return null;
  }
}

function getIncidentStatusLabel(status) {
  return INCIDENT_STATUS_LABELS[status] || String(status || '').trim();
}

function isIncidentCreator(currentUser, incident) {
  if (!currentUser || !incident) {
    return false;
  }

  return Number(currentUser.id) === Number(incident.created_by);
}

function canEditIncident(currentUser, incident) {
  if (!currentUser || !incident) {
    return false;
  }

  if (currentUser.role === 'admin') {
    return true;
  }

  return isIncidentCreator(currentUser, incident) && incident.status !== 'resuelta';
}

function canChangeIncidentStatus(currentUser) {
  return Boolean(currentUser && currentUser.role === 'admin');
}

function canAssignIncident(currentUser) {
  return Boolean(currentUser && currentUser.role === 'admin');
}

function isAssignableIncidentUser(user) {
  return Boolean(
    user &&
      user.is_active &&
      INCIDENT_ASSIGNABLE_ROLES.includes(user.role)
  );
}

function getChangedFieldLabels(currentIncident, nextValues) {
  return Object.entries(INCIDENT_FIELD_LABELS).reduce((labels, [field, label]) => {
    if (String(currentIncident[field] || '') !== String(nextValues[field] || '')) {
      labels.push(label);
    }

    return labels;
  }, []);
}

function formatHistorySummary(entry, payload) {
  const actorName = entry.actor_name || 'Sistema';

  if (entry.action_key === 'created') {
    if (entry.to_assigned_to_name) {
      return `${actorName} registro la incidencia y la asigno a ${entry.to_assigned_to_name}.`;
    }

    return `${actorName} registro la incidencia.`;
  }

  if (entry.action_key === 'updated') {
    return `${actorName} actualizo los datos generales de la incidencia.`;
  }

  if (entry.action_key === 'status_changed') {
    return `${actorName} cambio el estado de ${getIncidentStatusLabel(entry.from_status)} a ${getIncidentStatusLabel(entry.to_status)}.`;
  }

  if (entry.action_key === 'assigned') {
    if (entry.from_assigned_to_name && entry.to_assigned_to_name) {
      return `${actorName} reasigno la incidencia de ${entry.from_assigned_to_name} a ${entry.to_assigned_to_name}.`;
    }

    if (entry.to_assigned_to_name) {
      return `${actorName} asigno la incidencia a ${entry.to_assigned_to_name}.`;
    }

    if (entry.from_assigned_to_name) {
      return `${actorName} dejo la incidencia sin responsable asignado.`;
    }
  }

  if (payload && payload.note) {
    return payload.note;
  }

  return `${actorName} registro una accion sobre la incidencia.`;
}

function formatHistoryDetail(entry, payload) {
  if (entry.action_key === 'updated') {
    const changedFields = Array.isArray(payload && payload.changedFields) ? payload.changedFields : [];
    return changedFields.length ? `Campos modificados: ${changedFields.join(', ')}.` : null;
  }

  if (entry.action_key === 'created') {
    const details = [];

    if (entry.to_status) {
      details.push(`Estado inicial: ${getIncidentStatusLabel(entry.to_status)}.`);
    }

    if (payload && payload.source === 'migration_backfill') {
      details.push('Evento base generado al incorporar el historial al modulo.');
    }

    return details.length ? details.join(' ') : null;
  }

  return null;
}

function formatIncidentHistoryEntry(entry) {
  const payload = safeParseJson(entry.payload_json);

  return {
    id: entry.id,
    createdAt: entry.created_at,
    actorName: entry.actor_name || 'Sistema',
    actorUsername: entry.actor_username || null,
    actionKey: entry.action_key,
    summary: formatHistorySummary(entry, payload),
    detail: formatHistoryDetail(entry, payload),
  };
}

async function getIncidentListData(query) {
  const filters = normalizeIncidentFilters(query);

  const [stats, incidents] = await Promise.all([
    incidentModel.getIncidentStats(),
    incidentModel.listIncidents(filters),
  ]);

  const openCount = Number(stats.openCount ?? stats.opencount) || 0;
  const inProgressCount = Number(stats.inProgressCount ?? stats.inprogresscount) || 0;
  const resolvedCount = Number(stats.resolvedCount ?? stats.resolvedcount) || 0;
  const total = Number(stats.total) || 0;

  return {
    filters,
    stats: {
      total,
      openCount,
      inProgressCount,
      resolvedCount,
    },
    incidents,
  };
}

async function getIncidentStatsSummary() {
  const stats = await incidentModel.getIncidentStats();
  const openCount = Number(stats.openCount ?? stats.opencount) || 0;
  const inProgressCount = Number(stats.inProgressCount ?? stats.inprogresscount) || 0;
  const resolvedCount = Number(stats.resolvedCount ?? stats.resolvedcount) || 0;
  const total = Number(stats.total) || 0;

  return {
    total,
    openCount,
    inProgressCount,
    resolvedCount,
    activeCount: openCount + inProgressCount,
  };
}

async function getIncidentById(id) {
  return incidentModel.findIncidentById(id);
}

async function getIncidentHistory(id) {
  const entries = await incidentModel.listIncidentHistory(id);
  return entries.map((entry) => formatIncidentHistoryEntry(entry));
}

async function getAssignableUsers() {
  const users = await userModel.listActiveUsers();
  return users.filter((user) => isAssignableIncidentUser(user));
}

async function findAssignableUserById(userId) {
  const normalizedUserId = parseNullableId(userId);

  if (!normalizedUserId) {
    return null;
  }

  const user = await userModel.findById(normalizedUserId);

  if (!isAssignableIncidentUser(user)) {
    return null;
  }

  return user;
}

async function createIncident(data, currentUser) {
  const values = getIncidentFormValues(data);

  return incidentModel.createIncident({
    ...values,
    createdBy: currentUser.id,
    historyEntry: {
      actionKey: 'created',
      actorUserId: currentUser.id,
      toStatus: 'abierta',
      payloadJson: {
        source: 'ui',
      },
    },
  });
}

async function updateIncident(id, data, currentUser, currentIncident) {
  const values = getIncidentFormValues(data);
  const changedFields = getChangedFieldLabels(currentIncident, values);

  if (!changedFields.length) {
    return currentIncident;
  }

  return incidentModel.updateIncident(id, values, {
    actionKey: 'updated',
    actorUserId: currentUser.id,
    payloadJson: {
      changedFields,
    },
  });
}

async function changeIncidentStatus(id, status, currentUser, currentIncident) {
  if (currentIncident.status === status) {
    return currentIncident;
  }

  return incidentModel.updateIncidentStatus(id, status, {
    actionKey: 'status_changed',
    actorUserId: currentUser.id,
    fromStatus: currentIncident.status,
    toStatus: status,
  });
}

async function changeIncidentAssignment(id, assignedTo, currentUser, currentIncident) {
  const nextAssignedTo = parseNullableId(assignedTo);
  const currentAssignedTo = parseNullableId(currentIncident.assigned_to);

  if (currentAssignedTo === nextAssignedTo) {
    return currentIncident;
  }

  return incidentModel.updateIncidentAssignment(id, nextAssignedTo, {
    actionKey: 'assigned',
    actorUserId: currentUser.id,
    fromAssignedTo: currentAssignedTo,
    toAssignedTo: nextAssignedTo,
  });
}

module.exports = {
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
  normalizeIncidentFilters,
  getIncidentFormValues,
  isIncidentCreator,
  canEditIncident,
  canChangeIncidentStatus,
  canAssignIncident,
  isAssignableIncidentUser,
  getIncidentHistory,
  getAssignableUsers,
  findAssignableUserById,
  getIncidentStatsSummary,
  getIncidentListData,
  getIncidentById,
  createIncident,
  updateIncident,
  changeIncidentStatus,
  changeIncidentAssignment,
};
