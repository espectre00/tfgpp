const academicConfigModel = require('../models/academic-config.model');
const academicConfigService = require('./academic-config.service');

const REGISTRY_MOVEMENT_LABELS = {
  created: 'Alta inicial',
  withdrawn: 'Baja',
  moved: 'Traslado',
  archived: 'Archivado',
  reactivated: 'Reactivacion',
  updated: 'Actualizacion',
};

function createValidationError(field, message) {
  const error = new Error(message);
  error.isValidationError = true;
  error.field = field;
  return error;
}

function normalizeDocumentId(value) {
  const normalizedValue = String(value || '').trim().toUpperCase();
  return normalizedValue || null;
}

function parseId(value) {
  const id = Number.parseInt(String(value || ''), 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function getStudentFormValues(input = {}) {
  return {
    firstName:
      typeof input.firstName === 'string'
        ? input.firstName.trim()
        : typeof input.first_name === 'string'
          ? input.first_name.trim()
          : '',
    lastName:
      typeof input.lastName === 'string'
        ? input.lastName.trim()
        : typeof input.last_name === 'string'
          ? input.last_name.trim()
          : '',
    birthDate:
      typeof input.birthDate === 'string'
        ? input.birthDate
        : typeof input.birth_date === 'string'
          ? input.birth_date
          : '',
    documentId:
      typeof input.documentId === 'string'
        ? input.documentId.trim().toUpperCase()
        : typeof input.document_id === 'string'
          ? input.document_id.trim().toUpperCase()
          : '',
    contactPhone:
      typeof input.contactPhone === 'string'
        ? input.contactPhone.trim()
        : typeof input.contact_phone === 'string'
          ? input.contact_phone.trim()
          : '',
    contactEmail:
      typeof input.contactEmail === 'string'
        ? input.contactEmail.trim()
        : typeof input.contact_email === 'string'
          ? input.contact_email.trim()
          : '',
    notes: typeof input.notes === 'string' ? input.notes.trim() : '',
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    groupId: typeof input.groupId === 'string' ? input.groupId : input.group_id != null ? String(input.group_id) : '',
    enrollmentStatus:
      typeof input.enrollmentStatus === 'string'
        ? input.enrollmentStatus.trim()
        : typeof input.enrollment_status === 'string'
          ? input.enrollment_status.trim()
          : 'active',
    startDate:
      typeof input.startDate === 'string'
        ? input.startDate
        : typeof input.start_date === 'string'
          ? input.start_date
          : '',
    endDate: typeof input.endDate === 'string' ? input.endDate : typeof input.end_date === 'string' ? input.end_date : '',
    movementReason:
      typeof input.movementReason === 'string'
        ? input.movementReason.trim()
        : typeof input.reason === 'string'
          ? input.reason.trim()
          : '',
    movementObservations:
      typeof input.movementObservations === 'string'
        ? input.movementObservations.trim()
        : typeof input.observations === 'string'
          ? input.observations.trim()
          : '',
  };
}

function normalizeStudentRegistryFilters(input = {}) {
  const search = typeof input.search === 'string' ? input.search.trim().slice(0, 120) : '';
  const status = ['active', 'withdrawn', 'moved'].includes(String(input.status || '').trim())
    ? String(input.status).trim()
    : '';
  const archiveVisibility = ['operativas', 'archivadas', 'todas'].includes(String(input.archiveVisibility || '').trim())
    ? String(input.archiveVisibility).trim()
    : 'operativas';
  const groupId = Number.parseInt(String(input.groupId || ''), 10);

  return {
    search,
    status,
    archiveVisibility,
    groupId: Number.isInteger(groupId) && groupId > 0 ? groupId : null,
  };
}

function formatEnrollmentStatusLabel(status) {
  if (status === 'active') {
    return 'Activa';
  }

  if (status === 'withdrawn') {
    return 'Baja';
  }

  if (status === 'moved') {
    return 'Traslado';
  }

  return status || '';
}

function formatArchiveLabel(isArchived) {
  return isArchived ? 'Archivada' : 'Operativa';
}

function getRegistryMovementFormValues(input = {}) {
  return {
    movementReason:
      typeof input.movementReason === 'string'
        ? input.movementReason.trim()
        : typeof input.reason === 'string'
          ? input.reason.trim()
          : '',
    movementObservations:
      typeof input.movementObservations === 'string'
        ? input.movementObservations.trim()
        : typeof input.observations === 'string'
          ? input.observations.trim()
          : '',
  };
}

function getRegistryMovementTypeLabel(movementType) {
  return REGISTRY_MOVEMENT_LABELS[movementType] || movementType || '-';
}

function buildMovementGroupLabel(prefix, row) {
  const stageName = row[`${prefix}_stage_name`];
  const levelName = row[`${prefix}_level_name`];
  const groupName = row[`${prefix}_group_name`];
  return [stageName, levelName, groupName].filter(Boolean).join(' - ');
}

function parseMovementPayload(payloadJson) {
  if (!payloadJson) {
    return null;
  }

  try {
    return typeof payloadJson === 'string' ? JSON.parse(payloadJson) : payloadJson;
  } catch (error) {
    return null;
  }
}

function normalizeRegistryMovement(row = {}) {
  return {
    id: row.id,
    studentId: row.student_id,
    enrollmentId: row.enrollment_id,
    actorUserId: row.actor_user_id,
    actorName: row.actor_name || 'Sistema',
    movementType: row.movement_type,
    movementTypeLabel: getRegistryMovementTypeLabel(row.movement_type),
    fromStatus: row.from_status || null,
    toStatus: row.to_status || null,
    fromAcademicYearName: row.from_academic_year_name || null,
    toAcademicYearName: row.to_academic_year_name || null,
    fromGroupLabel: buildMovementGroupLabel('from', row),
    toGroupLabel: buildMovementGroupLabel('to', row),
    reason: row.reason || null,
    observations: row.observations || null,
    payload: parseMovementPayload(row.payload_json),
    createdAt: row.created_at,
  };
}

async function createStudentRegistryMovement(data) {
  return academicConfigModel.createStudentRegistryMovement(data);
}

function formatExportDate(value) {
  if (!value) {
    return '';
  }

  const normalizedValue = String(value);
  const isoDateMatch = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (isoDateMatch) {
    return `${isoDateMatch[3]}/${isoDateMatch[2]}/${isoDateMatch[1]}`;
  }

  const parsedDate = new Date(normalizedValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return normalizedValue;
  }

  return `${String(parsedDate.getDate()).padStart(2, '0')}/${String(parsedDate.getMonth() + 1).padStart(2, '0')}/${parsedDate.getFullYear()}`;
}

function escapeCsvCell(value) {
  const normalizedValue = value == null ? '' : String(value);

  if (!/[",\n\r]/.test(normalizedValue)) {
    return normalizedValue;
  }

  return `"${normalizedValue.replace(/"/g, '""')}"`;
}

function buildStudentRegistryCsv(selectedCourse, enrollments = []) {
  const rows = [
    [
      'Alumno',
      'Documento',
      'Telefono',
      'Email',
      'Curso',
      'Clase / Grupo',
      'Estado matricula',
      'Estado ficha',
      'Fecha inicio',
      'Fecha fin',
    ],
    ...enrollments.map((row) => [
      `${row.last_name || ''}, ${row.first_name || ''}`.replace(/^,\s*/, '').trim(),
      row.document_id || '',
      row.contact_phone || '',
      row.contact_email || '',
      selectedCourse ? selectedCourse.name || '' : '',
      [row.stage_name, row.level_name, row.group_name].filter(Boolean).join(' - '),
      formatEnrollmentStatusLabel(row.enrollment_status),
      formatArchiveLabel(row.is_archived),
      formatExportDate(row.start_date),
      formatExportDate(row.end_date),
    ]),
  ];

  return rows.map((columns) => columns.map(escapeCsvCell).join(',')).join('\r\n');
}

async function createStudentWithEnrollment(data, actorUserId = null) {
  const documentId = normalizeDocumentId(data.documentId);

  if (documentId) {
    const existingStudent = await academicConfigModel.findStudentByDocumentId(documentId);

    if (existingStudent) {
      throw createValidationError('documentId', 'Ya existe un alumno registrado con ese documento.');
    }
  }

  const student = await academicConfigModel.createStudent({
    firstName: data.firstName,
    lastName: data.lastName,
    birthDate: data.birthDate || null,
    documentId,
    contactPhone: data.contactPhone || null,
    contactEmail: data.contactEmail || null,
    notes: data.notes || null,
  });

  await academicConfigService.createEnrollment({
    academicYearId: data.academicYearId,
    studentId: student.id,
    groupId: data.groupId,
    enrollmentStatus: 'active',
    startDate: data.startDate,
    endDate: data.endDate || null,
  });

  const enrollment = await academicConfigModel.findActiveEnrollmentByYearStudent(Number(data.academicYearId), Number(student.id));

  await createStudentRegistryMovement({
    studentId: student.id,
    enrollmentId: enrollment ? enrollment.id : null,
    actorUserId,
    movementType: 'created',
    fromStatus: null,
    toStatus: 'active',
    fromGroupId: null,
    toGroupId: Number(data.groupId),
    fromAcademicYearId: null,
    toAcademicYearId: Number(data.academicYearId),
    reason: data.movementReason || 'Alta inicial del alumno en el sistema.',
    observations: data.movementObservations || data.notes || null,
    payloadJson: {
      studentSnapshot: {
        firstName: data.firstName,
        lastName: data.lastName,
        documentId,
        contactPhone: data.contactPhone || null,
        contactEmail: data.contactEmail || null,
      },
      enrollmentSnapshot: {
        academicYearId: Number(data.academicYearId),
        groupId: Number(data.groupId),
        startDate: data.startDate,
        endDate: data.endDate || null,
      },
    },
  });

  return student;
}

async function getStudentProfile(studentId, selectedCourseId = null) {
  const numericStudentId = Number(studentId);
  const [student, courses, enrollmentHistory, registryMovements] = await Promise.all([
    academicConfigModel.findStudentById(numericStudentId),
    academicConfigModel.listAcademicYears({}),
    academicConfigModel.listAcademicStudentEnrollmentsByStudent(numericStudentId),
    academicConfigModel.listStudentRegistryMovementsByStudent(numericStudentId),
  ]);

  if (!student) {
    return null;
  }

  const resolvedCourseId = parseId(selectedCourseId);
  const selectedCourse = resolvedCourseId ? courses.find((course) => Number(course.id) === resolvedCourseId) || null : null;
  const activeEnrollment = enrollmentHistory.find((row) => row.enrollment_status === 'active') || null;
  const selectedCourseEnrollment = selectedCourse
    ? enrollmentHistory.find((row) => Number(row.academic_year_id) === Number(selectedCourse.id)) || null
    : null;

  return {
    student,
    courses,
    selectedCourse,
    activeEnrollment,
    selectedCourseEnrollment,
    enrollmentHistory,
    registryMovements: registryMovements.map((row) => normalizeRegistryMovement(row)),
  };
}

async function updateStudent(studentId, data) {
  const numericStudentId = Number(studentId);
  const student = await academicConfigModel.findStudentById(numericStudentId);

  if (!student) {
    throw createValidationError('studentId', 'El alumno seleccionado no existe.');
  }

  if (student.is_archived) {
    throw createValidationError('studentId', 'Ficha archivada en modo solo lectura.');
  }

  const documentId = normalizeDocumentId(data.documentId);

  if (documentId) {
    const existingStudent = await academicConfigModel.findStudentByDocumentId(documentId);

    if (existingStudent && Number(existingStudent.id) !== numericStudentId) {
      throw createValidationError('documentId', 'Ya existe un alumno registrado con ese documento.');
    }
  }

  return academicConfigModel.updateStudent(numericStudentId, {
    firstName: data.firstName,
    lastName: data.lastName,
    birthDate: data.birthDate || null,
    documentId,
    contactPhone: data.contactPhone || null,
    contactEmail: data.contactEmail || null,
    notes: data.notes || null,
  });
}

async function archiveStudent(studentId, academicYearId, archivedByUserId = null, options = {}) {
  const numericStudentId = Number(studentId);
  const numericAcademicYearId = Number(academicYearId);
  const [student, academicYear] = await Promise.all([
    academicConfigModel.findStudentById(numericStudentId),
    academicConfigModel.findAcademicYearById(numericAcademicYearId),
  ]);

  if (!student) {
    throw createValidationError('studentId', 'El alumno seleccionado no existe.');
  }

  if (!academicYear) {
    throw createValidationError('courseId', 'El curso seleccionado no existe.');
  }

  if (student.is_archived) {
    return student;
  }

  const [activeEnrollment, enrollment] = await Promise.all([
    academicConfigModel.findActiveEnrollmentByYearStudent(numericAcademicYearId, numericStudentId),
    academicConfigModel.findEnrollmentByYearStudent(numericAcademicYearId, numericStudentId),
  ]);

  if (!enrollment) {
    throw createValidationError('studentId', 'El alumno seleccionado no pertenece al curso indicado.');
  }

  if (activeEnrollment) {
    throw createValidationError('studentId', 'No puedes archivar una ficha con matrícula activa');
  }

  if (!['withdrawn', 'moved'].includes(String(enrollment.enrollment_status || '').trim())) {
    throw createValidationError('studentId', 'Primero registra baja o traslado');
  }

  const archivedStudent = await academicConfigModel.archiveStudent(numericStudentId, archivedByUserId);

  await createStudentRegistryMovement({
    studentId: numericStudentId,
    enrollmentId: enrollment ? enrollment.id : null,
    actorUserId: archivedByUserId,
    movementType: 'archived',
    fromStatus: enrollment ? enrollment.enrollment_status : null,
    toStatus: enrollment ? enrollment.enrollment_status : null,
    fromGroupId: enrollment ? enrollment.group_id : null,
    toGroupId: enrollment ? enrollment.group_id : null,
    fromAcademicYearId: numericAcademicYearId,
    toAcademicYearId: numericAcademicYearId,
    reason: options.reason || 'Archivado administrativo de la ficha.',
    observations: options.observations || null,
    payloadJson: {
      archivedAt: archivedStudent.archived_at || null,
      studentSnapshot: {
        firstName: archivedStudent.first_name,
        lastName: archivedStudent.last_name,
        documentId: archivedStudent.document_id || null,
      },
    },
  });

  return archivedStudent;
}

async function reactivateStudent(studentId, actorUserId = null, options = {}) {
  const numericStudentId = Number(studentId);
  const student = await academicConfigModel.findStudentById(numericStudentId);

  if (!student) {
    throw createValidationError('studentId', 'El alumno seleccionado no existe.');
  }

  if (!student.is_archived) {
    return student;
  }

  const reactivatedStudent = await academicConfigModel.reactivateStudent(numericStudentId);
  const latestEnrollment = (await academicConfigModel.listAcademicStudentEnrollmentsByStudent(numericStudentId))[0] || null;

  await createStudentRegistryMovement({
    studentId: numericStudentId,
    enrollmentId: latestEnrollment ? latestEnrollment.id : null,
    actorUserId,
    movementType: 'reactivated',
    fromStatus: latestEnrollment ? latestEnrollment.enrollment_status : null,
    toStatus: latestEnrollment ? latestEnrollment.enrollment_status : null,
    fromGroupId: latestEnrollment ? latestEnrollment.group_id : null,
    toGroupId: latestEnrollment ? latestEnrollment.group_id : null,
    fromAcademicYearId: latestEnrollment ? latestEnrollment.academic_year_id : null,
    toAcademicYearId: latestEnrollment ? latestEnrollment.academic_year_id : null,
    reason: options.reason || 'Reactivacion administrativa de la ficha.',
    observations: options.observations || null,
    payloadJson: {
      reactivatedAt: reactivatedStudent.updated_at || null,
      studentSnapshot: {
        firstName: reactivatedStudent.first_name,
        lastName: reactivatedStudent.last_name,
        documentId: reactivatedStudent.document_id || null,
      },
    },
  });

  return reactivatedStudent;
}

async function createStudentEnrollmentMovement(data, actorUserId = null) {
  const academicYearId = Number(data.academicYearId);
  const studentId = Number(data.studentId);
  const groupId = Number(data.groupId);
  const [beforeStudent, beforeActiveEnrollment] = await Promise.all([
    academicConfigModel.findStudentById(studentId),
    academicConfigModel.findActiveEnrollmentByYearStudent(academicYearId, studentId),
  ]);

  const result = await academicConfigService.createEnrollment(data);
  const normalizedStatus = String(data.enrollmentStatus || '').trim() || 'active';
  const movementType = normalizedStatus === 'moved' ? 'moved' : normalizedStatus === 'withdrawn' ? 'withdrawn' : 'created';
  const targetEnrollment = normalizedStatus === 'moved'
    ? await academicConfigModel.findActiveEnrollmentByYearStudent(academicYearId, studentId)
    : result;

  await createStudentRegistryMovement({
    studentId,
    enrollmentId: targetEnrollment ? targetEnrollment.id : result && result.id ? result.id : null,
    actorUserId,
    movementType,
    fromStatus: beforeActiveEnrollment ? beforeActiveEnrollment.enrollment_status : null,
    toStatus: normalizedStatus === 'moved' ? 'active' : normalizedStatus,
    fromGroupId: beforeActiveEnrollment ? beforeActiveEnrollment.group_id : null,
    toGroupId: normalizedStatus === 'withdrawn' ? beforeActiveEnrollment?.group_id || groupId : groupId,
    fromAcademicYearId: beforeActiveEnrollment ? beforeActiveEnrollment.academic_year_id : null,
    toAcademicYearId: academicYearId,
    reason: data.movementReason || null,
    observations: data.movementObservations || null,
    payloadJson: {
      operation: normalizedStatus,
      studentSnapshot: beforeStudent
        ? {
            firstName: beforeStudent.first_name,
            lastName: beforeStudent.last_name,
            documentId: beforeStudent.document_id || null,
          }
        : null,
      beforeEnrollment: beforeActiveEnrollment
        ? {
            id: beforeActiveEnrollment.id,
            status: beforeActiveEnrollment.enrollment_status,
            groupId: beforeActiveEnrollment.group_id,
            academicYearId: beforeActiveEnrollment.academic_year_id,
            startDate: beforeActiveEnrollment.start_date,
            endDate: beforeActiveEnrollment.end_date,
          }
        : null,
      afterEnrollment: targetEnrollment
        ? {
            id: targetEnrollment.id,
            status: targetEnrollment.enrollment_status,
            groupId: targetEnrollment.group_id,
            academicYearId: targetEnrollment.academic_year_id,
            startDate: targetEnrollment.start_date,
            endDate: targetEnrollment.end_date,
          }
        : null,
    },
  });

  return result;
}

module.exports = {
  normalizeStudentRegistryFilters,
  getStudentFormValues,
  getRegistryMovementFormValues,
  buildStudentRegistryCsv,
  createStudentWithEnrollment,
  createStudentEnrollmentMovement,
  getRegistryMovementTypeLabel,
  getStudentProfile,
  updateStudent,
  archiveStudent,
  reactivateStudent,
};
