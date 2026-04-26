const academicConfigModel = require('../models/academic-config.model');
const partModel = require('../models/part.model');

const PART_TYPES = ['conducta', 'convivencia', 'retraso', 'tareas', 'otro'];
const PART_STATUSES = ['pendiente', 'revisado', 'cerrado'];
const PART_TYPE_LABELS = {
  conducta: 'Conducta',
  convivencia: 'Convivencia',
  retraso: 'Retraso',
  tareas: 'Tareas',
  otro: 'Otro',
};
const PART_STATUS_LABELS = {
  pendiente: 'Pendiente',
  revisado: 'Revisado',
  cerrado: 'Cerrado',
};
const PART_FIELD_LABELS = {
  studentId: 'Alumno',
  assignmentId: 'Contexto academico',
  incidentDate: 'Fecha del parte',
  partType: 'Tipo',
  title: 'Titulo',
  description: 'Descripcion',
  measuresTaken: 'Medidas adoptadas',
};

function parseNullableId(value) {
  const parsedValue = Number.parseInt(String(value || ''), 10);
  return Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : null;
}

function normalizePartsFilters(query = {}) {
  const status = PART_STATUSES.includes(query.status) ? query.status : '';
  const partType = PART_TYPES.includes(query.partType) ? query.partType : '';
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 120) : '';

  return {
    status,
    partType,
    search,
  };
}

function getPartFormValues(input = {}) {
  return {
    studentId:
      typeof input.studentId === 'string'
        ? input.studentId
        : input.studentId != null
          ? String(input.studentId)
        : input.student_id != null
          ? String(input.student_id)
          : '',
    assignmentId:
      typeof input.assignmentId === 'string'
        ? input.assignmentId
        : input.assignmentId != null
          ? String(input.assignmentId)
        : typeof input.classId === 'string'
          ? input.classId
          : input.assignment_id != null
            ? String(input.assignment_id)
            : '',
    incidentDate:
      typeof input.incidentDate === 'string'
        ? input.incidentDate
        : typeof input.incident_date === 'string'
          ? input.incident_date
          : '',
    partType:
      typeof input.partType === 'string'
        ? input.partType.trim()
        : typeof input.part_type === 'string'
          ? input.part_type.trim()
          : 'conducta',
    title: typeof input.title === 'string' ? input.title.trim() : '',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    measuresTaken:
      typeof input.measuresTaken === 'string'
        ? input.measuresTaken.trim()
        : typeof input.measures_taken === 'string'
          ? input.measures_taken.trim()
          : '',
  };
}

function buildStudentFullName(student) {
  return `${String(student && student.first_name || '').trim()} ${String(student && student.last_name || '').trim()}`.trim();
}

function buildAssignmentLabel(assignment) {
  if (!assignment) {
    return 'Sin contexto academico';
  }

  const groupLabel = `${String(assignment.level_name || '').trim()} ${String(assignment.section_name || '').trim()}`.trim();
  const subjectLabel = String(assignment.subject_name || '').trim();

  if (!groupLabel && !subjectLabel) {
    return 'Sin contexto academico';
  }

  if (!groupLabel) {
    return subjectLabel;
  }

  if (!subjectLabel) {
    return groupLabel;
  }

  return `${groupLabel} - ${subjectLabel}`;
}

function canCreatePart(currentUser) {
  return Boolean(currentUser && ['admin', 'profesor'].includes(currentUser.role));
}

function canViewPart(currentUser, part) {
  if (!currentUser || !part) {
    return false;
  }

  if (currentUser.role === 'admin' || currentUser.role === 'secretaria') {
    return true;
  }

  return Number(currentUser.id) === Number(part.created_by);
}

function canEditPart(currentUser, part) {
  if (!currentUser || !part) {
    return false;
  }

  if (currentUser.role === 'admin') {
    return true;
  }

  return currentUser.role === 'profesor' && Number(currentUser.id) === Number(part.created_by) && part.status === 'pendiente';
}

function canChangePartStatus(currentUser) {
  return Boolean(currentUser && ['admin', 'secretaria'].includes(currentUser.role));
}

function getChangedFieldLabels(currentPart, nextValues) {
  return Object.entries(PART_FIELD_LABELS).reduce((labels, [field, label]) => {
    const currentValue =
      field === 'measuresTaken'
        ? currentPart.measures_taken
        : field === 'partType'
          ? currentPart.part_type
          : field === 'incidentDate'
            ? currentPart.incident_date
            : field === 'studentId'
              ? currentPart.student_id
              : field === 'assignmentId'
                ? currentPart.assignment_id
                : currentPart[field];
    const nextValue = field === 'studentId' || field === 'assignmentId' ? parseNullableId(nextValues[field]) : nextValues[field];

    if (String(currentValue || '') !== String(nextValue || '')) {
      labels.push(label);
    }

    return labels;
  }, []);
}

function getPartStatusLabel(status) {
  return PART_STATUS_LABELS[status] || String(status || '').trim();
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

function formatHistorySummary(entry) {
  const actorName = entry.actor_name || 'Sistema';

  if (entry.action_key === 'created') {
    return `${actorName} registro el parte.`;
  }

  if (entry.action_key === 'updated') {
    return `${actorName} actualizo el contenido del parte.`;
  }

  if (entry.action_key === 'status_changed') {
    return `${actorName} cambio la tramitacion de ${getPartStatusLabel(entry.from_status)} a ${getPartStatusLabel(entry.to_status)}.`;
  }

  return `${actorName} registro una accion sobre el parte.`;
}

function formatHistoryDetail(entry) {
  const payload = safeParseJson(entry.payload_json);

  if (entry.action_key === 'updated') {
    const changedFields = Array.isArray(payload && payload.changedFields) ? payload.changedFields : [];
    return changedFields.length ? `Campos modificados: ${changedFields.join(', ')}.` : null;
  }

  return null;
}

function formatPartHistoryEntry(entry) {
  return {
    id: entry.id,
    createdAt: entry.created_at,
    actorName: entry.actor_name || 'Sistema',
    actorUsername: entry.actor_username || null,
    actionKey: entry.action_key,
    summary: formatHistorySummary(entry),
    detail: formatHistoryDetail(entry),
  };
}

function mapPartRow(part) {
  return {
    ...part,
    studentFullName: `${part.student_first_name} ${part.student_last_name}`.trim(),
    assignmentLabel: buildAssignmentLabel({
      level_name: part.assignment_group_level_name,
      section_name: part.assignment_group_section_name,
      subject_name: part.assignment_subject_name,
    }),
  };
}

async function getPartListData(query, currentUser) {
  const filters = normalizePartsFilters(query);
  const [stats, parts] = await Promise.all([
    partModel.getPartStats(filters, currentUser),
    partModel.listParts(filters, currentUser),
  ]);

  return {
    filters,
    stats: {
      total: Number(stats && stats.total) || 0,
      pendingCount: Number(stats && stats.pending_count) || 0,
      reviewedCount: Number(stats && stats.reviewed_count) || 0,
      closedCount: Number(stats && stats.closed_count) || 0,
    },
    parts: parts.map((part) => mapPartRow(part)),
  };
}

async function getPartById(partId) {
  const part = await partModel.findPartById(partId);
  return part ? mapPartRow(part) : null;
}

async function getPartHistory(partId) {
  const entries = await partModel.listPartHistory(partId);
  return entries.map((entry) => formatPartHistoryEntry(entry));
}

async function getPartFormData(currentUser, input = {}) {
  const [students, assignmentOptions] = await Promise.all([
    academicConfigModel.listStudents({ archiveVisibility: 'operativas' }),
    partModel.listAssignmentOptions(currentUser),
  ]);

  const values = getPartFormValues(input);
  const assignmentId = parseNullableId(values.assignmentId);
  const studentId = parseNullableId(values.studentId);
  const assignmentLabel = assignmentId
    ? buildAssignmentLabel(assignmentOptions.find((option) => Number(option.id) === assignmentId) || null)
    : 'Sin contexto academico';
  const selectedStudent = studentId ? students.find((student) => Number(student.id) === studentId) || null : null;

  return {
    values,
    students,
    assignmentOptions,
    selectedStudent,
    assignmentLabel,
    canCreate: canCreatePart(currentUser),
  };
}

async function validatePartAccessContext(data, currentUser) {
  const normalizedStudentId = parseNullableId(data.studentId);
  const normalizedAssignmentId = parseNullableId(data.assignmentId);

  const student = normalizedStudentId ? await academicConfigModel.findStudentById(normalizedStudentId) : null;
  if (!student) {
    return { field: 'studentId', message: 'Debes seleccionar un alumno valido.' };
  }

  if (currentUser.role === 'profesor') {
    if (!normalizedAssignmentId) {
      return { field: 'assignmentId', message: 'Debes seleccionar un contexto academico valido.' };
    }

    const assignment = await partModel.findAssignmentOptionById(normalizedAssignmentId);
    if (!assignment || Number(assignment.teacher_id) !== Number(currentUser.id)) {
      return { field: 'assignmentId', message: 'Solo puedes registrar partes en tus clases activas.' };
    }

    const studentBelongs = await partModel.studentBelongsToAssignment(normalizedAssignmentId, normalizedStudentId);
    if (!studentBelongs) {
      return { field: 'studentId', message: 'El alumno seleccionado no pertenece a la clase indicada.' };
    }
  } else if (normalizedAssignmentId) {
    const assignment = await partModel.findAssignmentOptionById(normalizedAssignmentId);
    if (!assignment) {
      return { field: 'assignmentId', message: 'El contexto academico seleccionado no existe.' };
    }
  }

  return null;
}

async function createPart(data, currentUser) {
  const values = getPartFormValues(data);
  const accessError = await validatePartAccessContext(values, currentUser);

  if (accessError) {
    const error = new Error(accessError.message);
    error.isValidationError = true;
    error.field = accessError.field;
    throw error;
  }

  return partModel.createPart({
    studentId: parseNullableId(values.studentId),
    assignmentId: parseNullableId(values.assignmentId),
    createdBy: currentUser.id,
    incidentDate: values.incidentDate,
    partType: values.partType,
    title: values.title,
    description: values.description,
    measuresTaken: values.measuresTaken,
    historyEntry: {
      actionKey: 'created',
      actorUserId: currentUser.id,
      toStatus: 'pendiente',
      payloadJson: {
        source: 'ui',
      },
    },
  });
}

async function updatePart(partId, data, currentUser, currentPart) {
  const values = getPartFormValues(data);
  const accessError = await validatePartAccessContext(values, currentUser);

  if (accessError) {
    const error = new Error(accessError.message);
    error.isValidationError = true;
    error.field = accessError.field;
    throw error;
  }

  const changedFields = getChangedFieldLabels(currentPart, values);
  if (!changedFields.length) {
    return currentPart;
  }

  return partModel.updatePart(
    partId,
    {
      studentId: parseNullableId(values.studentId),
      assignmentId: parseNullableId(values.assignmentId),
      incidentDate: values.incidentDate,
      partType: values.partType,
      title: values.title,
      description: values.description,
      measuresTaken: values.measuresTaken,
    },
    {
      actionKey: 'updated',
      actorUserId: currentUser.id,
      payloadJson: {
        changedFields,
      },
    }
  );
}

async function changePartStatus(partId, status, currentUser, currentPart) {
  if (currentPart.status === status) {
    return currentPart;
  }

  return partModel.updatePartStatus(partId, status, currentUser.id, currentPart, {
    actionKey: 'status_changed',
    actorUserId: currentUser.id,
    fromStatus: currentPart.status,
    toStatus: status,
  });
}

async function getPendingPartsCount(currentUser) {
  if (!currentUser || !['admin', 'secretaria'].includes(currentUser.role)) {
    return 0;
  }

  return partModel.countPendingPartsForAttentionRoles();
}

async function getPendingPartsForNotifications(currentUser, limit = 3) {
  if (!currentUser || !['admin', 'secretaria'].includes(currentUser.role)) {
    return [];
  }

  const rows = await partModel.listPendingParts(limit);
  return rows.map((part) => mapPartRow(part));
}

module.exports = {
  PART_TYPES,
  PART_STATUSES,
  PART_TYPE_LABELS,
  PART_STATUS_LABELS,
  normalizePartsFilters,
  getPartFormValues,
  buildStudentFullName,
  buildAssignmentLabel,
  canCreatePart,
  canViewPart,
  canEditPart,
  canChangePartStatus,
  getPartListData,
  getPartById,
  getPartHistory,
  getPartFormData,
  createPart,
  updatePart,
  changePartStatus,
  getPendingPartsCount,
  getPendingPartsForNotifications,
};
