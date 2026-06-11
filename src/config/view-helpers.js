const { getRoleBadgeClass, getRoleLabel, getRoleShortLabel } = require('./roles');

const STATUS_LABELS = {
  abierta: 'Abierta',
  en_proceso: 'En proceso',
  resuelta: 'Resuelta',
};

const PRIORITY_LABELS = {
  urgente: 'Urgente',
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
};

const PART_STATUS_LABELS = {
  pendiente: 'Pendiente',
  revisado: 'Revisado',
  cerrado: 'Cerrado',
};

const PART_TYPE_LABELS = {
  conducta: 'Conducta',
  convivencia: 'Convivencia',
  retraso: 'Retraso',
  tareas: 'Tareas',
  otro: 'Otro',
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

function formatDateOnly(value) {
  if (!value) {
    return '-';
  }

  const date = new Date(value);

  return new Intl.DateTimeFormat('es-ES', {
    dateStyle: 'medium',
  }).format(date);
}

function getGmtPlusOneDate(value) {
  if (value instanceof Date) {
    return value;
  }

  const rawValue = String(value || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawValue)) {
    return new Date(`${rawValue}T00:00:00+01:00`);
  }

  return new Date(rawValue);
}

function formatAttendanceSessionDate(value) {
  if (!value) {
    return '-';
  }

  const date = getGmtPlusOneDate(value);

  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  const parts = new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Etc/GMT-1',
    weekday: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    hourCycle: 'h23',
  }).formatToParts(date);
  const getPart = (type) => (parts.find((part) => part.type === type) || {}).value || '';

  return `${getPart('weekday')} ${getPart('day')} ${getPart('hour')}:${getPart('minute')}`.trim();
}

function getStatusLabel(status) {
  return STATUS_LABELS[status] || status;
}

function getPriorityLabel(priority) {
  return PRIORITY_LABELS[priority] || priority;
}

function getPartStatusLabel(status) {
  return PART_STATUS_LABELS[status] || status;
}

function getPartTypeLabel(partType) {
  return PART_TYPE_LABELS[partType] || partType;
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
    formatAttendanceSessionDate,
    formatDateOnly,
    getStatusLabel,
    getPriorityLabel,
    getPartStatusLabel,
    getPartTypeLabel,
    getCalendarEventTypeLabel,
    getWeekdayLabel,
    getRoleLabel,
    getRoleShortLabel,
    getRoleBadgeClass,
  },
};
