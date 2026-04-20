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

async function renderRegistryPage(
  res,
  selectedCourseId,
  {
    studentFormValues = studentRegistryService.getStudentFormValues({ academicYearId: selectedCourseId || '' }),
    studentFormErrors = {},
    enrollmentValues = academicConfigService.getEnrollmentFormValues({ academicYearId: selectedCourseId || '' }),
    enrollmentErrors = {},
  } = {},
  statusCode = 200
) {
  const pageData = await academicConfigService.getEnrollmentsPageData(selectedCourseId);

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

    return renderRegistryPage(
      res,
      selectedCourseId,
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

    if (!validation.isEmpty()) {
      return renderRegistryPage(
        res,
        selectedCourseId,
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

    if (isValidationError(error)) {
      return renderRegistryPage(
        res,
        selectedCourseId,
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

    if (!validation.isEmpty()) {
      return renderRegistryPage(
        res,
        selectedCourseId,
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

    if (isValidationError(error)) {
      return renderRegistryPage(
        res,
        selectedCourseId,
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

module.exports = {
  showRegistry,
  createStudent,
  createEnrollment,
};
