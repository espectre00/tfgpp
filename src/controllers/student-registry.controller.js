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

function serializeRegistryQuery(courseId, filters = {}) {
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

  if (filters.archiveVisibility && filters.archiveVisibility !== 'operativas') {
    query.set('archiveVisibility', String(filters.archiveVisibility));
  }

  if (filters.groupId) {
    query.set('groupId', String(filters.groupId));
  }

  return query.toString();
}

function buildRegistryRedirectPath(courseId, filters = {}) {
  const serialized = serializeRegistryQuery(courseId, filters);
  return serialized ? `/reg-alumnos?${serialized}` : '/reg-alumnos';
}

function buildStudentPath(studentId, courseId, filters = {}) {
  const serialized = serializeRegistryQuery(courseId, filters);
  return serialized ? `/reg-alumnos/alumnos/${studentId}?${serialized}` : `/reg-alumnos/alumnos/${studentId}`;
}

function buildStudentEditPath(studentId, courseId, filters = {}) {
  const serialized = serializeRegistryQuery(courseId, filters);
  return serialized ? `/reg-alumnos/alumnos/${studentId}/editar?${serialized}` : `/reg-alumnos/alumnos/${studentId}/editar`;
}

function buildStudentPrintPath(studentId, courseId, filters = {}) {
  const serialized = serializeRegistryQuery(courseId, filters);
  return serialized ? `/reg-alumnos/alumnos/${studentId}/imprimir?${serialized}` : `/reg-alumnos/alumnos/${studentId}/imprimir`;
}

function renderStudentNotFound(res) {
  return res.status(404).render('errors/404', {
    pageTitle: 'Alumno no encontrado',
  });
}

function buildRegistryExportFilename(courseId) {
  return `reg-alumnos-curso-${courseId}.csv`;
}

function getRegistryFilterInput(req) {
  const hasRegistryGroupFilter = Object.prototype.hasOwnProperty.call(req.body || {}, 'registryGroupId');

  return {
    ...req.query,
    ...req.body,
    groupId: hasRegistryGroupFilter ? req.body.registryGroupId || '' : req.query.groupId || req.body.groupId || '',
  };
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
  const registryQuery = serializeRegistryQuery(selectedCourseId, registryFilters);

  return res.status(statusCode).render('reg-alumnos/index', {
    pageTitle: 'Reg. Alumnos',
    ...pageData,
    registryQuery,
    studentFormValues,
    studentFormErrors,
    enrollmentValues,
    enrollmentErrors,
  });
}

async function renderStudentShowPage(res, studentId, selectedCourseId, registryFilters, statusCode = 200) {
  return renderStudentShowPageWithForm(res, studentId, selectedCourseId, registryFilters, {}, statusCode);
}

async function renderStudentShowPageWithForm(
  res,
  studentId,
  selectedCourseId,
  registryFilters,
  {
    enrollmentValues = null,
    enrollmentErrors = {},
  } = {},
  statusCode = 200
) {
  const profile = await studentRegistryService.getStudentProfile(studentId, selectedCourseId);

  if (!profile) {
    return renderStudentNotFound(res);
  }

  const effectiveCourseId =
    selectedCourseId ||
    parseId(profile.selectedCourseEnrollment?.academic_year_id) ||
    parseId(profile.activeEnrollment?.academic_year_id) ||
    parseId(profile.enrollmentHistory[0]?.academic_year_id);
  const pageData = effectiveCourseId
    ? await academicConfigService.getEnrollmentsPageData(effectiveCourseId, registryFilters)
    : {
        selectedCourse: null,
        groups: [],
      };
  const currentEnrollment = profile.selectedCourseEnrollment || profile.activeEnrollment || null;
  const fallbackEnrollmentValues = academicConfigService.getEnrollmentFormValues({
    academicYearId: effectiveCourseId || '',
    studentId,
    groupId: currentEnrollment ? currentEnrollment.group_id : '',
    enrollmentStatus: currentEnrollment && currentEnrollment.enrollment_status === 'active' ? 'moved' : 'active',
  });

  const registryBackPath = buildRegistryRedirectPath(effectiveCourseId, registryFilters);

  return res.status(statusCode).render('reg-alumnos/show', {
    pageTitle: 'Ficha de alumno',
    ...profile,
    selectedCourse: pageData.selectedCourse,
    groups: pageData.groups,
    registryFilters,
    registryBackPath,
    studentEditPath: buildStudentEditPath(studentId, effectiveCourseId, registryFilters),
    studentPrintPath: buildStudentPrintPath(studentId, effectiveCourseId, registryFilters),
    studentShowPath: buildStudentPath(studentId, effectiveCourseId, registryFilters),
    enrollmentValues: enrollmentValues || fallbackEnrollmentValues,
    enrollmentErrors,
  });
}

async function renderStudentPrintPage(res, studentId, selectedCourseId, registryFilters, statusCode = 200) {
  const profile = await studentRegistryService.getStudentProfile(studentId, selectedCourseId);

  if (!profile) {
    return renderStudentNotFound(res);
  }

  const effectiveCourseId =
    selectedCourseId ||
    parseId(profile.selectedCourseEnrollment?.academic_year_id) ||
    parseId(profile.activeEnrollment?.academic_year_id) ||
    parseId(profile.enrollmentHistory[0]?.academic_year_id);
  const pageData = effectiveCourseId
    ? await academicConfigService.getEnrollmentsPageData(effectiveCourseId, registryFilters)
    : {
        selectedCourse: null,
      };

  const currentEnrollment = profile.selectedCourseEnrollment || profile.activeEnrollment || null;

  return res.status(statusCode).render('reg-alumnos/print', {
    layout: false,
    pageTitle: 'Ficha de alumno imprimible',
    ...profile,
    selectedCourse: pageData.selectedCourse,
    currentEnrollment,
    registryFilters,
    registryBackPath: buildRegistryRedirectPath(effectiveCourseId, registryFilters),
    studentShowPath: buildStudentPath(studentId, effectiveCourseId, registryFilters),
  });
}

async function renderStudentEditPage(
  res,
  studentId,
  selectedCourseId,
  registryFilters,
  { values, fieldErrors } = {},
  statusCode = 200
) {
  const profile = await studentRegistryService.getStudentProfile(studentId, selectedCourseId);

  if (!profile) {
    return renderStudentNotFound(res);
  }

  const registryBackPath = buildRegistryRedirectPath(selectedCourseId, registryFilters);

  return res.status(statusCode).render('reg-alumnos/edit', {
    pageTitle: 'Editar alumno',
    ...profile,
    registryFilters,
    values: values || studentRegistryService.getStudentFormValues(profile.student),
    fieldErrors: fieldErrors || {},
    registryBackPath,
    studentShowPath: buildStudentPath(studentId, selectedCourseId, registryFilters),
  });
}

async function showRegistry(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(getRegistryFilterInput(req));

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

async function exportRegistryCsv(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.query);

    if (!selectedCourseId) {
      req.flash('error', 'Selecciona un curso antes de exportar el listado.');
      return res.redirect('/reg-alumnos');
    }

    const pageData = await academicConfigService.getEnrollmentsPageData(selectedCourseId, registryFilters);

    if (!pageData.selectedCourse) {
      req.flash('error', 'El curso seleccionado no existe o ya no esta disponible.');
      return res.redirect('/reg-alumnos');
    }

    const csv = studentRegistryService.buildStudentRegistryCsv(pageData.selectedCourse, pageData.enrollments);

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${buildRegistryExportFilename(pageData.selectedCourse.id)}"`);
    return res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    return next(error);
  }
}

async function createStudent(req, res, next) {
  try {
    const values = studentRegistryService.getStudentFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(getRegistryFilterInput(req));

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
    await studentRegistryService.createStudentWithEnrollment(data, req.session.user.id);
    req.flash('success', 'Alumno registrado y asignado correctamente.');
    return res.redirect(`/reg-alumnos?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(getRegistryFilterInput(req));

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
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(getRegistryFilterInput(req));
    const shouldReturnToStudent = ['1', 'true', 'on'].includes(String(req.body.returnToStudent || '').toLowerCase());
    const studentId = parseId(req.body.studentId);

    if (!validation.isEmpty()) {
      if (shouldReturnToStudent && studentId) {
        return renderStudentShowPageWithForm(
          res,
          studentId,
          selectedCourseId,
          registryFilters,
          {
            enrollmentValues: values,
            enrollmentErrors: getFieldErrors(req),
          },
          422
        );
      }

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
    await studentRegistryService.createStudentEnrollmentMovement(data, req.session.user.id);
    req.flash('success', 'Registro de alumno guardado correctamente.');

    if (shouldReturnToStudent && studentId) {
      return res.redirect(buildStudentPath(studentId, selectedCourseId, registryFilters));
    }

    return res.redirect(`/reg-alumnos?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(getRegistryFilterInput(req));
    const shouldReturnToStudent = ['1', 'true', 'on'].includes(String(req.body.returnToStudent || '').toLowerCase());
    const studentId = parseId(req.body.studentId);

    if (isValidationError(error)) {
      if (shouldReturnToStudent && studentId) {
        return renderStudentShowPageWithForm(
          res,
          studentId,
          selectedCourseId,
          registryFilters,
          {
            enrollmentValues: academicConfigService.getEnrollmentFormValues(req.body),
            enrollmentErrors: {
              [error.field]: { msg: error.message },
            },
          },
          422
        );
      }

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

async function showStudent(req, res, next) {
  try {
    const studentId = parseId(req.params.studentId);
    const selectedCourseId = parseId(req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.query);

    if (!studentId) {
      return renderStudentNotFound(res);
    }

    return renderStudentShowPageWithForm(res, studentId, selectedCourseId, registryFilters);
  } catch (error) {
    return next(error);
  }
}

async function printStudent(req, res, next) {
  try {
    const studentId = parseId(req.params.studentId);
    const selectedCourseId = parseId(req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.query);

    if (!studentId) {
      return renderStudentNotFound(res);
    }

    return renderStudentPrintPage(res, studentId, selectedCourseId, registryFilters);
  } catch (error) {
    return next(error);
  }
}

async function showEditStudent(req, res, next) {
  try {
    const studentId = parseId(req.params.studentId);
    const selectedCourseId = parseId(req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.query);

    if (!studentId) {
      return renderStudentNotFound(res);
    }

    return renderStudentEditPage(res, studentId, selectedCourseId, registryFilters);
  } catch (error) {
    return next(error);
  }
}

async function updateStudent(req, res, next) {
  try {
    const studentId = parseId(req.params.studentId);
    const selectedCourseId = parseId(req.body.courseId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(getRegistryFilterInput(req));
    const validation = validationResult(req);
    const values = studentRegistryService.getStudentFormValues(req.body);

    if (!studentId) {
      return renderStudentNotFound(res);
    }

    if (!validation.isEmpty()) {
      return renderStudentEditPage(
        res,
        studentId,
        selectedCourseId,
        registryFilters,
        {
          values,
          fieldErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    await studentRegistryService.updateStudent(studentId, data);
    req.flash('success', 'La ficha del alumno se ha actualizado correctamente.');
    return res.redirect(buildStudentPath(studentId, selectedCourseId, registryFilters));
  } catch (error) {
    const studentId = parseId(req.params.studentId);
    const selectedCourseId = parseId(req.body.courseId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(getRegistryFilterInput(req));

    if (isValidationError(error) && studentId) {
      return renderStudentEditPage(
        res,
        studentId,
        selectedCourseId,
        registryFilters,
        {
          values: studentRegistryService.getStudentFormValues(req.body),
          fieldErrors: {
            [error.field]: { msg: error.message },
          },
        },
        422
      );
    }

    return next(error);
  }
}

async function archiveStudent(req, res, next) {
  try {
    const selectedCourseId = parseId(req.body.courseId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.body);
    const studentId = parseId(req.params.studentId);
    const validation = validationResult(req);
    const shouldReturnToStudent = ['1', 'true', 'on'].includes(String(req.body.returnToStudent || '').toLowerCase());

    if (!validation.isEmpty() || !studentId) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo archivar la ficha.');
      if (shouldReturnToStudent && studentId) {
        return res.redirect(buildStudentPath(studentId, selectedCourseId, registryFilters));
      }

      return res.redirect(buildRegistryRedirectPath(selectedCourseId, registryFilters));
    }

    const student = await studentRegistryService.archiveStudent(studentId, selectedCourseId, req.session.user.id, {
      reason: typeof req.body.movementReason === 'string' ? req.body.movementReason.trim() : '',
      observations: typeof req.body.movementObservations === 'string' ? req.body.movementObservations.trim() : '',
    });
    req.flash('success', `Ficha archivada correctamente: ${student.first_name} ${student.last_name}.`);

    if (shouldReturnToStudent) {
      return res.redirect(buildStudentPath(studentId, selectedCourseId, registryFilters));
    }

    return res.redirect(buildRegistryRedirectPath(selectedCourseId, registryFilters));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      const selectedCourseId = parseId(req.body.courseId || req.query.courseId);
      const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.body);
      const studentId = parseId(req.params.studentId);
      const shouldReturnToStudent = ['1', 'true', 'on'].includes(String(req.body.returnToStudent || '').toLowerCase());

      if (shouldReturnToStudent && studentId) {
        return res.redirect(buildStudentPath(studentId, selectedCourseId, registryFilters));
      }

      return res.redirect(buildRegistryRedirectPath(selectedCourseId, registryFilters));
    }

    return next(error);
  }
}

async function reactivateStudent(req, res, next) {
  try {
    const selectedCourseId = parseId(req.body.courseId || req.query.courseId);
    const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.body);
    const studentId = parseId(req.params.studentId);
    const validation = validationResult(req);
    const shouldReturnToStudent = ['1', 'true', 'on'].includes(String(req.body.returnToStudent || '').toLowerCase());

    if (!validation.isEmpty() || !studentId) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo reactivar la ficha.');
      if (shouldReturnToStudent && studentId) {
        return res.redirect(buildStudentPath(studentId, selectedCourseId, registryFilters));
      }

      return res.redirect(buildRegistryRedirectPath(selectedCourseId, registryFilters));
    }

    const student = await studentRegistryService.reactivateStudent(studentId, req.session.user.id, {
      reason: typeof req.body.movementReason === 'string' ? req.body.movementReason.trim() : '',
      observations: typeof req.body.movementObservations === 'string' ? req.body.movementObservations.trim() : '',
    });
    req.flash('success', `Ficha reactivada correctamente: ${student.first_name} ${student.last_name}.`);

    if (shouldReturnToStudent) {
      return res.redirect(buildStudentPath(studentId, selectedCourseId, registryFilters));
    }

    return res.redirect(buildRegistryRedirectPath(selectedCourseId, registryFilters));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      const selectedCourseId = parseId(req.body.courseId || req.query.courseId);
      const registryFilters = studentRegistryService.normalizeStudentRegistryFilters(req.body);
      const studentId = parseId(req.params.studentId);
      const shouldReturnToStudent = ['1', 'true', 'on'].includes(String(req.body.returnToStudent || '').toLowerCase());

      if (shouldReturnToStudent && studentId) {
        return res.redirect(buildStudentPath(studentId, selectedCourseId, registryFilters));
      }

      return res.redirect(buildRegistryRedirectPath(selectedCourseId, registryFilters));
    }

    return next(error);
  }
}

module.exports = {
  showRegistry,
  exportRegistryCsv,
  createStudent,
  createEnrollment,
  showStudent,
  printStudent,
  showEditStudent,
  updateStudent,
  archiveStudent,
  reactivateStudent,
};
