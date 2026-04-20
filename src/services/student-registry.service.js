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
    enrollmentStatus: data.enrollmentStatus,
    startDate: data.startDate,
    endDate: data.endDate || null,
  });

  return student;
}

module.exports = {
  getStudentFormValues,
  createStudentWithEnrollment,
};
