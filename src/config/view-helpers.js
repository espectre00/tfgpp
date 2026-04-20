const { getRoleBadgeClass, getRoleLabel, getRoleShortLabel } = require('./roles');

const STATUS_LABELS = {
  abierta: 'Abierta',
  en_proceso: 'En proceso',
  resuelta: 'Resuelta',
};

const PRIORITY_LABELS = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
};

const CALENDAR_EVENT_TYPE_LABELS = {
  reunion: 'Reunion',
  guardia: 'Guardia',
  evaluacion: 'Evaluacion',
  evento_centro: 'Evento del centro',
  sustitucion: 'Sustitucion',
  aviso_importante: 'Aviso importante',
  reserva_espacio: 'Reserva de espacio',
};

const WEEKDAY_LABELS = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miercoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sabado',
  7: 'Domingo',
};

function formatDate(value) {
  if (!value) {
    return '-';
  }

  const date = new Date(value);

  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function getStatusLabel(status) {
  return STATUS_LABELS[status] || status;
}

function getPriorityLabel(priority) {
  return PRIORITY_LABELS[priority] || priority;
}

function getCalendarEventTypeLabel(type) {
  return CALENDAR_EVENT_TYPE_LABELS[type] || type;
}

function getWeekdayLabel(day) {
  return WEEKDAY_LABELS[day] || day;
}

module.exports = {
  viewHelpers: {
    formatDate,
    getStatusLabel,
    getPriorityLabel,
    getCalendarEventTypeLabel,
    getWeekdayLabel,
    getRoleLabel,
    getRoleShortLabel,
    getRoleBadgeClass,
  },
};
