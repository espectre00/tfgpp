const academicConfigModel = require('../models/academic-config.model');
const academicConfigService = require('./academic-config.service');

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

async function createStudentWithEnrollment(data) {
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

  return student;
}

async function getStudentProfile(studentId, selectedCourseId = null) {
  const numericStudentId = Number(studentId);
  const [student, courses, enrollmentHistory] = await Promise.all([
    academicConfigModel.findStudentById(numericStudentId),
    academicConfigModel.listAcademicYears({}),
    academicConfigModel.listAcademicStudentEnrollmentsByStudent(numericStudentId),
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

async function archiveStudent(studentId, academicYearId, archivedByUserId = null) {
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

  return academicConfigModel.archiveStudent(numericStudentId, archivedByUserId);
}

async function reactivateStudent(studentId) {
  const numericStudentId = Number(studentId);
  const student = await academicConfigModel.findStudentById(numericStudentId);

  if (!student) {
    throw createValidationError('studentId', 'El alumno seleccionado no existe.');
  }

  if (!student.is_archived) {
    return student;
  }

  return academicConfigModel.reactivateStudent(numericStudentId);
}

module.exports = {
  normalizeStudentRegistryFilters,
  getStudentFormValues,
  buildStudentRegistryCsv,
  createStudentWithEnrollment,
  getStudentProfile,
  updateStudent,
  archiveStudent,
  reactivateStudent,
};
