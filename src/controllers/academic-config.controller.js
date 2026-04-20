const { matchedData, validationResult } = require('express-validator');

const academicConfigService = require('../services/academic-config.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parseId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function mapDbErrorToField(error) {
  const message = String((error && error.message) || '').toLowerCase();

  if (message.includes('academic_years_name_key')) {
    return { field: 'name', message: 'Ya existe un curso escolar con ese nombre.' };
  }

  if (message.includes('academic_stages_academic_year_id_code_key')) {
    return { field: 'code', message: 'Ya existe una etapa con ese codigo en el curso seleccionado.' };
  }

  if (message.includes('academic_stages_academic_year_id_name_key')) {
    return { field: 'name', message: 'Ya existe una etapa con ese nombre en el curso seleccionado.' };
  }

  if (message.includes('academic_levels_academic_year_id_code_key')) {
    return { field: 'code', message: 'Ya existe un nivel con ese codigo en el curso seleccionado.' };
  }

  if (message.includes('academic_levels_stage_id_name_key')) {
    return { field: 'name', message: 'Ya existe un nivel con ese nombre en la etapa seleccionada.' };
  }

  if (message.includes('academic_config_groups_level_id_name_key')) {
    return { field: 'name', message: 'Ya existe un grupo con ese nombre en el nivel seleccionado.' };
  }

  if (message.includes('academic_catalog_subjects_code_key')) {
    return { field: 'code', message: 'Ya existe una asignatura con ese codigo.' };
  }

  if (message.includes('academic_catalog_subjects_name_key')) {
    return { field: 'name', message: 'Ya existe una asignatura con ese nombre.' };
  }

  if (message.includes('academic_subject_offerings_academic_year_id_level_id_subject_i_key')) {
    return { field: 'subjectId', message: 'Esa asignatura ya esta ofertada para el nivel en este curso.' };
  }

  if (message.includes('academic_group_subjects_academic_year_id_group_id_subject_id_key')) {
    return { field: 'subjectId', message: 'Esa asignatura ya esta registrada para el grupo en este curso.' };
  }

  if (
    message.includes('academic_teacher_assignments_academic_year_id_group_subject_id_key') ||
    message.includes('academic_teacher_assignments_academic_year_id_group_subject_key')
  ) {
    return { field: 'teacherId', message: 'Ese docente ya esta asignado a la combinacion grupo-asignatura.' };
  }

  if (message.includes('idx_academic_teacher_assignments_main_unique')) {
    return { field: 'assignmentRole', message: 'Esa combinacion grupo-asignatura ya tiene docente principal.' };
  }

  if (message.includes('idx_academic_group_tutorships_active_unique')) {
    return { field: 'groupId', message: 'Ese grupo ya tiene una tutoria activa en este curso.' };
  }

  if (message.includes('idx_academic_student_enrollments_active_unique')) {
    return { field: 'studentId', message: 'El alumno ya tiene una matricula activa en este curso.' };
  }

  if (message.includes('academic_time_slots_academic_year_id_label_key')) {
    return { field: 'label', message: 'Ya existe una franja con esa etiqueta en el curso seleccionado.' };
  }

  if (message.includes('academic_time_slots_academic_year_id_slot_order_key')) {
    return { field: 'slotOrder', message: 'Ya existe una franja con ese orden en el curso seleccionado.' };
  }

  if (
    message.includes('academic_time_slots_academic_year_id_start_time_end_t_key') ||
    message.includes('academic_time_slots_academic_year_id_start_time_end_time_key')
  ) {
    return { field: 'startTime', message: 'Ya existe una franja con ese tramo horario en el curso seleccionado.' };
  }

  if (message.includes('academic_school_days_academic_year_id_day_of_week_key')) {
    return { field: 'dayOfWeek', message: 'Ese dia ya existe para el curso seleccionado.' };
  }

  if (message.includes('academic_classrooms_code_key')) {
    return { field: 'code', message: 'Ya existe un aula con ese codigo.' };
  }

  if (
    message.includes('academic_timetable_sessions_academic_year_id_group_subject_id_day_') ||
    message.includes('academic_timetable_sessions_academic_year_id_group_subject_id_day_of_week_time_slot_id_key')
  ) {
    return { field: 'groupSubjectId', message: 'Ese grupo-asignatura ya tiene sesion en ese dia y franja.' };
  }

  if (
    message.includes('academic_timetable_sessions_academic_year_id_teacher_assignm') ||
    message.includes('academic_timetable_sessions_academic_year_id_teacher_assignment_id_day_of_week_time_slot_id_key')
  ) {
    return { field: 'teacherAssignmentId', message: 'Ese docente ya tiene una sesion en ese dia y franja.' };
  }

  return null;
}

function isValidationError(error) {
  return Boolean(error && error.isValidationError);
}

async function listAcademicYears(req, res, next) {
  try {
    const pageData = await academicConfigService.getCoursesPageData(req.query);

    return res.render('academic-config/years-index', {
      pageTitle: 'Configuracion academica - Curso escolar',
      ...pageData,
      createValues: academicConfigService.getCourseFormValues(),
      createErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function showConfigHome(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const pageData = await academicConfigService.getConfigHomePageData(selectedCourseId);

    return res.render('academic-config/home-index', {
      pageTitle: 'Configuracion academica',
      ...pageData,
    });
  } catch (error) {
    return next(error);
  }
}

async function createAcademicYear(req, res, next) {
  try {
    const values = academicConfigService.getCourseFormValues(req.body);
    const validation = validationResult(req);
    const pageData = await academicConfigService.getCoursesPageData(req.query);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/years-index', {
        pageTitle: 'Configuracion academica - Curso escolar',
        ...pageData,
        createValues: values,
        createErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });

    if (new Date(data.endDate) < new Date(data.startDate)) {
      return res.status(422).render('academic-config/years-index', {
        pageTitle: 'Configuracion academica - Curso escolar',
        ...pageData,
        createValues: values,
        createErrors: {
          endDate: {
            msg: 'La fecha de fin no puede ser anterior a la fecha de inicio.',
          },
        },
      });
    }

    await academicConfigService.createAcademicYear(data, req.session.user.id);
    req.flash('success', 'Curso escolar creado correctamente.');
    return res.redirect('/admin/config-academica/cursos');
  } catch (error) {
    const pageData = await academicConfigService.getCoursesPageData(req.query);
    const values = academicConfigService.getCourseFormValues(req.body);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/years-index', {
        pageTitle: 'Configuracion academica - Curso escolar',
        ...pageData,
        createValues: values,
        createErrors: {
          [error.field]: { msg: error.message },
        },
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/years-index', {
        pageTitle: 'Configuracion academica - Curso escolar',
        ...pageData,
        createValues: values,
        createErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
      });
    }

    return next(error);
  }
}

async function showStructure(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);

    return res.render('academic-config/structure-index', {
      pageTitle: 'Configuracion academica - Estructura',
      ...structureData,
      stageValues: academicConfigService.getStageFormValues({ academicYearId: selectedCourseId || '' }),
      stageErrors: {},
      levelValues: academicConfigService.getLevelFormValues({ academicYearId: selectedCourseId || '' }),
      levelErrors: {},
      groupValues: academicConfigService.getGroupFormValues({ academicYearId: selectedCourseId || '' }),
      groupErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function createStage(req, res, next) {
  try {
    const values = academicConfigService.getStageFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        stageValues: values,
        stageErrors: getFieldErrors(req),
        levelValues: academicConfigService.getLevelFormValues(req.body),
        levelErrors: {},
        groupValues: academicConfigService.getGroupFormValues(req.body),
        groupErrors: {},
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createStage(data);
    req.flash('success', 'Etapa creada correctamente.');
    return res.redirect(`/admin/config-academica/estructura?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        stageValues: academicConfigService.getStageFormValues(req.body),
        stageErrors: {
          [error.field]: { msg: error.message },
        },
        levelValues: academicConfigService.getLevelFormValues(req.body),
        levelErrors: {},
        groupValues: academicConfigService.getGroupFormValues(req.body),
        groupErrors: {},
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        stageValues: academicConfigService.getStageFormValues(req.body),
        stageErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
        levelValues: academicConfigService.getLevelFormValues(req.body),
        levelErrors: {},
        groupValues: academicConfigService.getGroupFormValues(req.body),
        groupErrors: {},
      });
    }

    return next(error);
  }
}

async function createLevel(req, res, next) {
  try {
    const values = academicConfigService.getLevelFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        stageValues: academicConfigService.getStageFormValues(req.body),
        stageErrors: {},
        levelValues: values,
        levelErrors: getFieldErrors(req),
        groupValues: academicConfigService.getGroupFormValues(req.body),
        groupErrors: {},
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createLevel(data);
    req.flash('success', 'Nivel creado correctamente.');
    return res.redirect(`/admin/config-academica/estructura?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        stageValues: academicConfigService.getStageFormValues(req.body),
        stageErrors: {},
        levelValues: academicConfigService.getLevelFormValues(req.body),
        levelErrors: {
          [error.field]: { msg: error.message },
        },
        groupValues: academicConfigService.getGroupFormValues(req.body),
        groupErrors: {},
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        stageValues: academicConfigService.getStageFormValues(req.body),
        stageErrors: {},
        levelValues: academicConfigService.getLevelFormValues(req.body),
        levelErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
        groupValues: academicConfigService.getGroupFormValues(req.body),
        groupErrors: {},
      });
    }

    return next(error);
  }
}

async function createGroup(req, res, next) {
  try {
    const values = academicConfigService.getGroupFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        stageValues: academicConfigService.getStageFormValues(req.body),
        stageErrors: {},
        levelValues: academicConfigService.getLevelFormValues(req.body),
        levelErrors: {},
        groupValues: values,
        groupErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createGroup(data);
    req.flash('success', 'Grupo creado correctamente.');
    return res.redirect(`/admin/config-academica/estructura?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        stageValues: academicConfigService.getStageFormValues(req.body),
        stageErrors: {},
        levelValues: academicConfigService.getLevelFormValues(req.body),
        levelErrors: {},
        groupValues: academicConfigService.getGroupFormValues(req.body),
        groupErrors: {
          [error.field]: { msg: error.message },
        },
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        stageValues: academicConfigService.getStageFormValues(req.body),
        stageErrors: {},
        levelValues: academicConfigService.getLevelFormValues(req.body),
        levelErrors: {},
        groupValues: academicConfigService.getGroupFormValues(req.body),
        groupErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
      });
    }

    return next(error);
  }
}

async function showSubjects(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const pageData = await academicConfigService.getSubjectsPageData({
      ...req.query,
      courseId: selectedCourseId,
    });

    return res.render('academic-config/subjects-index', {
      pageTitle: 'Configuracion academica - Asignaturas',
      ...pageData,
      subjectValues: academicConfigService.getSubjectFormValues(),
      subjectErrors: {},
      offeringValues: academicConfigService.getOfferingFormValues({ academicYearId: selectedCourseId || '' }),
      offeringErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function createSubject(req, res, next) {
  try {
    const values = academicConfigService.getSubjectFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.query.courseId || req.body.academicYearId);
    const pageData = await academicConfigService.getSubjectsPageData({ ...req.query, courseId: selectedCourseId });

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/subjects-index', {
        pageTitle: 'Configuracion academica - Asignaturas',
        ...pageData,
        subjectValues: values,
        subjectErrors: getFieldErrors(req),
        offeringValues: academicConfigService.getOfferingFormValues(req.body),
        offeringErrors: {},
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createSubject(data);
    req.flash('success', 'Asignatura creada correctamente.');

    const courseQuery = selectedCourseId ? `?courseId=${selectedCourseId}` : '';
    return res.redirect(`/admin/config-academica/asignaturas${courseQuery}`);
  } catch (error) {
    const selectedCourseId = parseId(req.query.courseId || req.body.academicYearId);
    const pageData = await academicConfigService.getSubjectsPageData({ ...req.query, courseId: selectedCourseId });

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/subjects-index', {
        pageTitle: 'Configuracion academica - Asignaturas',
        ...pageData,
        subjectValues: academicConfigService.getSubjectFormValues(req.body),
        subjectErrors: {
          [error.field]: { msg: error.message },
        },
        offeringValues: academicConfigService.getOfferingFormValues(req.body),
        offeringErrors: {},
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/subjects-index', {
        pageTitle: 'Configuracion academica - Asignaturas',
        ...pageData,
        subjectValues: academicConfigService.getSubjectFormValues(req.body),
        subjectErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
        offeringValues: academicConfigService.getOfferingFormValues(req.body),
        offeringErrors: {},
      });
    }

    return next(error);
  }
}

async function createSubjectOffering(req, res, next) {
  try {
    const values = academicConfigService.getOfferingFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getSubjectsPageData({ ...req.query, courseId: selectedCourseId });

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/subjects-index', {
        pageTitle: 'Configuracion academica - Asignaturas',
        ...pageData,
        subjectValues: academicConfigService.getSubjectFormValues(req.body),
        subjectErrors: {},
        offeringValues: values,
        offeringErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createSubjectOffering(data);
    req.flash('success', 'Oferta de asignatura registrada correctamente.');
    return res.redirect(`/admin/config-academica/asignaturas?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getSubjectsPageData({ ...req.query, courseId: selectedCourseId });

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/subjects-index', {
        pageTitle: 'Configuracion academica - Asignaturas',
        ...pageData,
        subjectValues: academicConfigService.getSubjectFormValues(req.body),
        subjectErrors: {},
        offeringValues: academicConfigService.getOfferingFormValues(req.body),
        offeringErrors: {
          [error.field]: { msg: error.message },
        },
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/subjects-index', {
        pageTitle: 'Configuracion academica - Asignaturas',
        ...pageData,
        subjectValues: academicConfigService.getSubjectFormValues(req.body),
        subjectErrors: {},
        offeringValues: academicConfigService.getOfferingFormValues(req.body),
        offeringErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
      });
    }

    return next(error);
  }
}

async function showTeaching(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);

    return res.render('academic-config/teaching-index', {
      pageTitle: 'Configuracion academica - Docencia',
      ...pageData,
      groupSubjectValues: academicConfigService.getGroupSubjectFormValues({ academicYearId: selectedCourseId || '' }),
      groupSubjectErrors: {},
      teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues({ academicYearId: selectedCourseId || '' }),
      teacherAssignmentErrors: {},
      tutorshipValues: academicConfigService.getTutorshipFormValues({ academicYearId: selectedCourseId || '' }),
      tutorshipErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function createGroupSubject(req, res, next) {
  try {
    const values = academicConfigService.getGroupSubjectFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        groupSubjectValues: values,
        groupSubjectErrors: getFieldErrors(req),
        teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
        teacherAssignmentErrors: {},
        tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        tutorshipErrors: {},
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createGroupSubject(data);
    req.flash('success', 'Combinacion grupo-asignatura creada correctamente.');
    return res.redirect(`/admin/config-academica/docencia?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
        groupSubjectErrors: {
          [error.field]: { msg: error.message },
        },
        teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
        teacherAssignmentErrors: {},
        tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        tutorshipErrors: {},
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
        groupSubjectErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
        teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
        teacherAssignmentErrors: {},
        tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        tutorshipErrors: {},
      });
    }

    return next(error);
  }
}

async function createTeacherAssignment(req, res, next) {
  try {
    const values = academicConfigService.getTeacherAssignmentFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
        groupSubjectErrors: {},
        teacherAssignmentValues: values,
        teacherAssignmentErrors: getFieldErrors(req),
        tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        tutorshipErrors: {},
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createTeacherAssignment(data);
    req.flash('success', 'Asignacion docente registrada correctamente.');
    return res.redirect(`/admin/config-academica/docencia?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
        groupSubjectErrors: {},
        teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
        teacherAssignmentErrors: {
          [error.field]: { msg: error.message },
        },
        tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        tutorshipErrors: {},
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
        groupSubjectErrors: {},
        teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
        teacherAssignmentErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
        tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        tutorshipErrors: {},
      });
    }

    return next(error);
  }
}

async function createTutorship(req, res, next) {
  try {
    const values = academicConfigService.getTutorshipFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
        groupSubjectErrors: {},
        teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
        teacherAssignmentErrors: {},
        tutorshipValues: values,
        tutorshipErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createTutorship(data);
    req.flash('success', 'Tutoria de grupo registrada correctamente.');
    return res.redirect(`/admin/config-academica/docencia?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
        groupSubjectErrors: {},
        teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
        teacherAssignmentErrors: {},
        tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        tutorshipErrors: {
          [error.field]: { msg: error.message },
        },
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
        groupSubjectErrors: {},
        teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
        teacherAssignmentErrors: {},
        tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        tutorshipErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
      });
    }

    return next(error);
  }
}

async function showEnrollments(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const pageData = await academicConfigService.getEnrollmentsPageData(selectedCourseId);

    return res.render('academic-config/enrollments-index', {
      pageTitle: 'Configuracion academica - Matriculas',
      ...pageData,
      enrollmentValues: academicConfigService.getEnrollmentFormValues({ academicYearId: selectedCourseId || '' }),
      enrollmentErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function createEnrollment(req, res, next) {
  try {
    const values = academicConfigService.getEnrollmentFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getEnrollmentsPageData(selectedCourseId);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/enrollments-index', {
        pageTitle: 'Configuracion academica - Matriculas',
        ...pageData,
        enrollmentValues: values,
        enrollmentErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createEnrollment(data);
    req.flash('success', 'Matricula registrada correctamente.');
    return res.redirect(`/admin/config-academica/matriculas?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getEnrollmentsPageData(selectedCourseId);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/enrollments-index', {
        pageTitle: 'Configuracion academica - Matriculas',
        ...pageData,
        enrollmentValues: academicConfigService.getEnrollmentFormValues(req.body),
        enrollmentErrors: {
          [error.field]: { msg: error.message },
        },
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/enrollments-index', {
        pageTitle: 'Configuracion academica - Matriculas',
        ...pageData,
        enrollmentValues: academicConfigService.getEnrollmentFormValues(req.body),
        enrollmentErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
      });
    }

    return next(error);
  }
}

async function showTimetable(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({
      ...req.query,
      courseId: selectedCourseId,
    });

    return res.render('academic-config/timetable-index', {
      pageTitle: 'Configuracion academica - Horarios',
      ...pageData,
      timeSlotValues: academicConfigService.getTimeSlotFormValues({ academicYearId: selectedCourseId || '' }),
      timeSlotErrors: {},
      schoolDayValues: academicConfigService.getSchoolDayFormValues({ academicYearId: selectedCourseId || '' }),
      schoolDayErrors: {},
      classroomValues: academicConfigService.getClassroomFormValues(),
      classroomErrors: {},
      timetableSessionValues: academicConfigService.getTimetableSessionFormValues({ academicYearId: selectedCourseId || '' }),
      timetableSessionErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function createTimeSlot(req, res, next) {
  try {
    const values = academicConfigService.getTimeSlotFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: values,
        timeSlotErrors: getFieldErrors(req),
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {},
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {},
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {},
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createTimeSlot(data);
    req.flash('success', 'Franja horaria creada correctamente.');
    return res.redirect(`/admin/config-academica/horarios?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {
          [error.field]: { msg: error.message },
        },
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {},
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {},
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {},
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {},
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {},
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {},
      });
    }

    return next(error);
  }
}

async function upsertSchoolDay(req, res, next) {
  try {
    const values = academicConfigService.getSchoolDayFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
        schoolDayValues: values,
        schoolDayErrors: getFieldErrors(req),
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {},
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {},
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.upsertSchoolDay(data);
    req.flash('success', 'Dia lectivo actualizado correctamente.');
    return res.redirect(`/admin/config-academica/horarios?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {
          [error.field]: { msg: error.message },
        },
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {},
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {},
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {},
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {},
      });
    }

    return next(error);
  }
}

async function createClassroom(req, res, next) {
  try {
    const values = academicConfigService.getClassroomFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {},
        classroomValues: values,
        classroomErrors: getFieldErrors(req),
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {},
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createClassroom(data);
    req.flash('success', 'Aula creada correctamente.');

    const query = selectedCourseId ? `?courseId=${selectedCourseId}` : '';
    return res.redirect(`/admin/config-academica/horarios${query}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {},
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {
          [error.field]: { msg: error.message },
        },
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {},
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {},
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {},
      });
    }

    return next(error);
  }
}

async function createTimetableSession(req, res, next) {
  try {
    const values = academicConfigService.getTimetableSessionFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {},
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {},
        timetableSessionValues: values,
        timetableSessionErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createTimetableSession(data, req.session.user.id);
    req.flash('success', 'Sesion de horario creada correctamente.');
    return res.redirect(`/admin/config-academica/horarios?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {},
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {},
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {
          [error.field]: { msg: error.message },
        },
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {},
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {},
        timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        timetableSessionErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
      });
    }

    return next(error);
  }
}

async function recalculateConflicts(req, res, next) {
  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo recalcular conflictos.');
      return res.redirect(`/admin/config-academica/conflictos?courseId=${selectedCourseId || ''}`);
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await academicConfigService.detectPlanningConflictsForYear(Number(data.academicYearId), req.session.user.id);
    req.flash(
      'success',
      `Validacion completada: ${result.createdCount} conflicto(s) abierto(s) detectado(s) en ${result.processedSessions} sesion(es).`
    );
    return res.redirect(`/admin/config-academica/conflictos?courseId=${data.academicYearId}`);
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect('/admin/config-academica/conflictos');
    }

    return next(error);
  }
}

async function showConflicts(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const pageData = await academicConfigService.getConflictsPageData({
      ...req.query,
      courseId: selectedCourseId,
    });

    return res.render('academic-config/conflicts-index', {
      pageTitle: 'Configuracion academica - Conflictos',
      ...pageData,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateConflictStatus(req, res, next) {
  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo actualizar el conflicto.');
      return res.redirect(`/admin/config-academica/conflictos?courseId=${selectedCourseId || ''}`);
    }

    const data = matchedData(req, { locations: ['body'] });
    const updatedConflict = await academicConfigService.updateConflictStatus(data, req.session.user.id);
    req.flash('success', 'Estado del conflicto actualizado.');
    const courseId = data.academicYearId || selectedCourseId || (updatedConflict && updatedConflict.academic_year_id) || '';
    return res.redirect(`/admin/config-academica/conflictos?courseId=${courseId}`);
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect('/admin/config-academica/conflictos');
    }

    return next(error);
  }
}

async function showChecklist(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const pageData = await academicConfigService.getChecklistPageData(selectedCourseId);

    return res.render('academic-config/checklist-index', {
      pageTitle: 'Configuracion academica - Checklist final',
      ...pageData,
    });
  } catch (error) {
    return next(error);
  }
}

async function recalculateChecklist(req, res, next) {
  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo recalcular el checklist.');
      return res.redirect(`/admin/config-academica/checklist?courseId=${selectedCourseId || ''}`);
    }

    const data = matchedData(req, { locations: ['body'] });
    const checkpoints = await academicConfigService.recalculateChecklistForYear(Number(data.academicYearId), req.session.user.id);
    req.flash('success', `Checklist recalculado (${checkpoints.length} bloques analizados).`);
    return res.redirect(`/admin/config-academica/checklist?courseId=${data.academicYearId}`);
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect('/admin/config-academica/checklist');
    }

    return next(error);
  }
}

async function publishAcademicYear(req, res, next) {
  const selectedCourseId = parseId(req.params.courseId || req.body.academicYearId || req.query.courseId);

  try {
    const validation = validationResult(req);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo publicar el curso.');
      return res.redirect(`/admin/config-academica/checklist?courseId=${selectedCourseId || ''}`);
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    const courseId = Number(data.courseId);

    await academicConfigService.changeAcademicYearStatus(courseId, 'published', req.session.user.id, data.reason || null);
    req.flash('success', 'Curso publicado correctamente.');
    return res.redirect(`/admin/config-academica/checklist?courseId=${courseId}`);
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(`/admin/config-academica/checklist?courseId=${selectedCourseId || ''}`);
    }

    return next(error);
  }
}

async function closeAcademicYear(req, res, next) {
  const selectedCourseId = parseId(req.params.courseId || req.body.academicYearId || req.query.courseId);

  try {
    const validation = validationResult(req);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo cerrar el curso.');
      return res.redirect(`/admin/config-academica/checklist?courseId=${selectedCourseId || ''}`);
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    const courseId = Number(data.courseId);

    await academicConfigService.changeAcademicYearStatus(courseId, 'closed', req.session.user.id, data.reason || null);
    req.flash('success', 'Curso cerrado en modo solo lectura.');
    return res.redirect(`/admin/config-academica/checklist?courseId=${courseId}`);
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(`/admin/config-academica/checklist?courseId=${selectedCourseId || ''}`);
    }

    return next(error);
  }
}

async function showAudit(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const pageData = await academicConfigService.getAuditPageData(selectedCourseId);

    return res.render('academic-config/audit-index', {
      pageTitle: 'Configuracion academica - Auditoria',
      ...pageData,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  showConfigHome,
  listAcademicYears,
  createAcademicYear,
  showStructure,
  createStage,
  createLevel,
  createGroup,
  showSubjects,
  createSubject,
  createSubjectOffering,
  showTeaching,
  createGroupSubject,
  createTeacherAssignment,
  createTutorship,
  showEnrollments,
  createEnrollment,
  showTimetable,
  createTimeSlot,
  upsertSchoolDay,
  createClassroom,
  createTimetableSession,
  recalculateConflicts,
  showConflicts,
  updateConflictStatus,
  showChecklist,
  recalculateChecklist,
  publishAcademicYear,
  closeAcademicYear,
  showAudit,
};
