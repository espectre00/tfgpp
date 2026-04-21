const { matchedData, validationResult } = require('express-validator');

const academicConfigService = require('../services/academic-config.service');
const studentRegistryService = require('../services/student-registry.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parseId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function isValidationError(error) {
  return Boolean(error && error.isValidationError);
}

function buildRegistryRedirectPath(courseId, filters = {}) {
  const query = new URLSearchParams();

  if (courseId) {
    query.set('courseId', String(courseId));
  }

  if (filters.search) {
    query.set('search', String(filters.search));
  }

  if (filters.status) {
    query.set('status', String(filters.status));
  }

  if (filters.groupId) {
    query.set('groupId', String(filters.groupId));
  }

  const serialized = query.toString();
  return serialized ? `/reg-alumnos?${serialized}` : '/reg-alumnos';
}

async function renderRegistryPage(
  res,
  selectedCourseId,
  registryFilters = studentRegistryService.normalizeStudentRegistryFilters({}),
  {
    studentFormValues = studentRegistryService.getStudentFormValues({ academicYearId: selectedCourseId || '' }),
    studentFormErrors = {},
    enrollmentValues = academicConfigService.getEnrollmentFormValues({ academicYearId: selectedCourseId || '' }),
    enrollmentErrors = {},
  } = {},
  statusCode = 200
) {
  const pageData = await academicConfigService.getEnrollmentsPageData(selectedCourseId, registryFilters);

  return res.status(statusCode).render('reg-alumnos/index', {
    pageTitle: 'Reg. Alumnos',
    ...pageData,
    studentFormValues,
    studentFormErrors,
    enrollmentValues,
    enrollmentErrors,
  });
}

async function showRegistry(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.query);

    return renderRegistryPage(
      res,
      selectedCourseId,
      registryFilters,
      {
        studentFormValues: studentRegistryService.getStudentFormValues({ academicYearId: selectedCourseId || '' }),
        studentFormErrors: {},
        enrollmentValues: academicConfigService.getEnrollmentFormValues({ academicYearId: selectedCourseId || '' }),
        enrollmentErrors: {},
      }
    );
  } catch (error) {
    return next(error);
  }
}

async function createStudent(req, res, next) {
  try {
    const values = studentRegistryService.getStudentFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.query);

    if (!validation.isEmpty()) {
      return renderRegistryPage(
        res,
        selectedCourseId,
        registryFilters,
        {
          studentFormValues: values,
          studentFormErrors: getFieldErrors(req),
          enrollmentValues: academicConfigService.getEnrollmentFormValues({ academicYearId: selectedCourseId || '' }),
          enrollmentErrors: {},
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    await studentRegistryService.createStudentWithEnrollment(data);
    req.flash('success', 'Alumno registrado y asignado correctamente.');
    return res.redirect(`/reg-alumnos?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.query);

    if (isValidationError(error)) {
      return renderRegistryPage(
        res,
        selectedCourseId,
        registryFilters,
        {
          studentFormValues: studentRegistryService.getStudentFormValues(req.body),
          studentFormErrors: {
            [error.field]: { msg: error.message },
          },
          enrollmentValues: academicConfigService.getEnrollmentFormValues({ academicYearId: selectedCourseId || '' }),
          enrollmentErrors: {},
        },
        422
      );
    }

    return next(error);
  }
}

async function createEnrollment(req, res, next) {
  try {
    const values = academicConfigService.getEnrollmentFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.query);

    if (!validation.isEmpty()) {
      return renderRegistryPage(
        res,
        selectedCourseId,
        registryFilters,
        {
          studentFormValues: studentRegistryService.getStudentFormValues({ academicYearId: selectedCourseId || '' }),
          studentFormErrors: {},
          enrollmentValues: values,
          enrollmentErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createEnrollment(data);
    req.flash('success', 'Registro de alumno guardado correctamente.');
    return res.redirect(`/reg-alumnos?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.query);

    if (isValidationError(error)) {
      return renderRegistryPage(
        res,
        selectedCourseId,
        registryFilters,
        {
          studentFormValues: studentRegistryService.getStudentFormValues({ academicYearId: selectedCourseId || '' }),
          studentFormErrors: {},
          enrollmentValues: academicConfigService.getEnrollmentFormValues(req.body),
          enrollmentErrors: {
            [error.field]: { msg: error.message },
          },
        },
        422
      );
    }

    return next(error);
  }
}

async function deleteStudent(req, res, next) {
  try {
    const selectedCourseId = parseId(req.body.courseId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.body);
    const studentId = parseId(req.params.studentId);
    const validation = validationResult(req);

    if (!validation.isEmpty() || !studentId) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar el alumno.');
      return res.redirect(buildRegistryRedirectPath(selectedCourseId, registryFilters));
    }

    const student = await studentRegistryService.deleteStudent(studentId, selectedCourseId);
    req.flash('success', `Alumno eliminado correctamente: ${student.first_name} ${student.last_name}.`);
    return res.redirect(buildRegistryRedirectPath(selectedCourseId, registryFilters));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      const selectedCourseId = parseId(req.body.courseId || req.query.courseId);
      const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.body);
      return res.redirect(buildRegistryRedirectPath(selectedCourseId, registryFilters));
    }

    return next(error);
  }
}

module.exports = {
  showRegistry,
  createStudent,
  createEnrollment,
  deleteStudent,
};
