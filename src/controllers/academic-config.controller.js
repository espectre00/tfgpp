const { matchedData, validationResult } = require('express-validator');

const academicConfigService = require('../services/academic-config.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function wantsJson(req) {
  return req.xhr || req.headers.accept === 'application/json' || String(req.headers.accept || '').includes('application/json');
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

function normalizeTeachingSection(value) {
  const normalizedValue = typeof value === 'string' ? value.trim() : '';

  if (normalizedValue === 'assignments' || normalizedValue === 'tutorships') {
    return normalizedValue;
  }

  return 'group-subjects';
}

function normalizeSubjectsSection(value) {
  const normalizedValue = typeof value === 'string' ? value.trim() : '';

  if (normalizedValue === 'offerings') {
    return normalizedValue;
  }

  return 'catalog';
}

function normalizeStructureSection(value) {
  const normalizedValue = typeof value === 'string' ? value.trim() : '';

  if (normalizedValue === 'levels' || normalizedValue === 'groups') {
    return normalizedValue;
  }

  return 'stages';
}

function buildStructureSectionUrl(courseId, section) {
  const normalizedSection = normalizeStructureSection(section);
  const normalizedCourseId = parseId(courseId);

  if (!normalizedCourseId) {
    return `/admin/config-academica/estructura?section=${normalizedSection}`;
  }

  return `/admin/config-academica/estructura?courseId=${normalizedCourseId}&section=${normalizedSection}`;
}

function buildSubjectsSectionUrl(courseId, section) {
  const normalizedSection = normalizeSubjectsSection(section);
  const normalizedCourseId = parseId(courseId);

  if (!normalizedCourseId) {
    return `/admin/config-academica/asignaturas?section=${normalizedSection}`;
  }

  return `/admin/config-academica/asignaturas?courseId=${normalizedCourseId}&section=${normalizedSection}`;
}

function buildTeachingSectionUrl(courseId, section) {
  const normalizedSection = normalizeTeachingSection(section);
  const normalizedCourseId = parseId(courseId);

  if (!normalizedCourseId) {
    return `/admin/config-academica/docencia?section=${normalizedSection}`;
  }

  return `/admin/config-academica/docencia?courseId=${normalizedCourseId}&section=${normalizedSection}`;
}

function normalizeTimetableSection(value) {
  const normalizedValue = typeof value === 'string' ? value.trim() : '';

  if (normalizedValue === 'days' || normalizedValue === 'classrooms' || normalizedValue === 'sessions') {
    return normalizedValue;
  }

  return 'slots';
}

function buildTimetableSectionUrl(courseId, section, extraQuery = '') {
  const normalizedSection = normalizeTimetableSection(section);
  const normalizedCourseId = parseId(courseId);
  const params = [];

  if (normalizedCourseId) {
    params.push(`courseId=${normalizedCourseId}`);
  }

  params.push(`section=${normalizedSection}`);

  if (extraQuery) {
    params.push(extraQuery.replace(/^&+|\?+/g, ''));
  }

  return `/admin/config-academica/horarios?${params.join('&')}`;
}

async function setAcademicConfigFlow(res, currentStepKey, selectedCourse) {
  res.locals.academicConfigFlow = await academicConfigService.getAcademicConfigFlow(currentStepKey, selectedCourse || null);
}

async function listAcademicYears(req, res, next) {
  try {
    const pageData = await academicConfigService.getCoursesPageData(req.query);
    await setAcademicConfigFlow(res, 'course', pageData.selectedCourse);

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
    await setAcademicConfigFlow(res, 'home', pageData.selectedCourse);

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
    await setAcademicConfigFlow(res, 'course', pageData.selectedCourse);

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
    await setAcademicConfigFlow(res, 'course', pageData.selectedCourse);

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

async function deleteAcademicYear(req, res, next) {
  const selectedCourseId = parseId(req.params.courseId || req.body.academicYearId || req.query.courseId);

  try {
    const validation = validationResult(req);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar el curso.');
      return res.redirect('/admin/config-academica/cursos');
    }

    const data = matchedData(req, { locations: ['params'] });
    const courseId = Number(data.courseId);

    await academicConfigService.deleteAcademicYear(courseId, req.session.user.id);
    req.flash('success', 'Curso eliminado correctamente.');
    return res.redirect('/admin/config-academica/cursos');
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(`/admin/config-academica/cursos${selectedCourseId ? `?courseId=${selectedCourseId}` : ''}`);
    }

    return next(error);
  }
}

async function showStructure(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const activeStructureSection = normalizeStructureSection(req.query.section);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'structure', structureData.selectedCourse);

    return res.render('academic-config/structure-index', {
      pageTitle: 'Configuracion academica - Estructura',
      ...structureData,
      activeStructureSection,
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
  const activeStructureSection = 'stages';

  try {
    const values = academicConfigService.getStageFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'structure', structureData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        activeStructureSection,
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
    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'structure', structureData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        activeStructureSection,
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
        activeStructureSection,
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
  const activeStructureSection = 'levels';

  try {
    const values = academicConfigService.getLevelFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'structure', structureData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        activeStructureSection,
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
    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'structure', structureData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        activeStructureSection,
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
        activeStructureSection,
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
  const activeStructureSection = 'groups';

  try {
    const values = academicConfigService.getGroupFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'structure', structureData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        activeStructureSection,
        stageValues: academicConfigService.getStageFormValues(req.body),
        stageErrors: {},
        levelValues: academicConfigService.getLevelFormValues(req.body),
        levelErrors: {},
        groupValues: values,
        groupErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await academicConfigService.createGroup(data);
    const inheritedCount = Number(result && result.inheritedGroupSubjectsCount ? result.inheritedGroupSubjectsCount : 0);

    if (inheritedCount > 0) {
      req.flash(
        'success',
        `Grupo creado correctamente. Se heredaron ${inheritedCount} combinaciones grupo-asignatura desde la oferta por nivel.`
      );
    } else {
      req.flash('success', 'Grupo creado correctamente.');
    }

    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);
    const structureData = await academicConfigService.getStructurePageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'structure', structureData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/structure-index', {
        pageTitle: 'Configuracion academica - Estructura',
        ...structureData,
        activeStructureSection,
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
        activeStructureSection,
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
    const activeSubjectsSection = normalizeSubjectsSection(req.query.section);
    const pageData = await academicConfigService.getSubjectsPageData({
      ...req.query,
      courseId: selectedCourseId,
    });
    await setAcademicConfigFlow(res, 'subjects', pageData.selectedCourse);

    return res.render('academic-config/subjects-index', {
      pageTitle: 'Configuracion academica - Asignaturas',
      ...pageData,
      activeSubjectsSection,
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
  const activeSubjectsSection = 'catalog';

  try {
    const values = academicConfigService.getSubjectFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.query.courseId || req.body.academicYearId);
    const pageData = await academicConfigService.getSubjectsPageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'subjects', pageData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/subjects-index', {
        pageTitle: 'Configuracion academica - Asignaturas',
        ...pageData,
        activeSubjectsSection,
        subjectValues: values,
        subjectErrors: getFieldErrors(req),
        offeringValues: academicConfigService.getOfferingFormValues(req.body),
        offeringErrors: {},
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createSubject(data);
    req.flash('success', 'Asignatura creada correctamente.');

    return res.redirect(buildSubjectsSectionUrl(selectedCourseId, activeSubjectsSection));
  } catch (error) {
    const selectedCourseId = parseId(req.query.courseId || req.body.academicYearId);
    const pageData = await academicConfigService.getSubjectsPageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'subjects', pageData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/subjects-index', {
        pageTitle: 'Configuracion academica - Asignaturas',
        ...pageData,
        activeSubjectsSection,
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
        activeSubjectsSection,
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
  const activeSubjectsSection = 'offerings';

  try {
    const values = academicConfigService.getOfferingFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getSubjectsPageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'subjects', pageData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/subjects-index', {
        pageTitle: 'Configuracion academica - Asignaturas',
        ...pageData,
        activeSubjectsSection,
        subjectValues: academicConfigService.getSubjectFormValues(req.body),
        subjectErrors: {},
        offeringValues: values,
        offeringErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await academicConfigService.createSubjectOffering(data);
    const propagatedCount = Number(result && result.propagatedGroupSubjectsCount ? result.propagatedGroupSubjectsCount : 0);

    if (propagatedCount > 0) {
      req.flash(
        'success',
        `Oferta de asignatura registrada correctamente. Se crearon ${propagatedCount} combinaciones grupo-asignatura automaticamente.`
      );
    } else {
      req.flash('success', 'Oferta de asignatura registrada correctamente.');
    }

    return res.redirect(buildSubjectsSectionUrl(data.academicYearId, activeSubjectsSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getSubjectsPageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'subjects', pageData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/subjects-index', {
        pageTitle: 'Configuracion academica - Asignaturas',
        ...pageData,
        activeSubjectsSection,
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
        activeSubjectsSection,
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
    const activeTeachingSection = normalizeTeachingSection(req.query.section);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'teaching', pageData.selectedCourse);

    return res.render('academic-config/teaching-index', {
      pageTitle: 'Configuracion academica - Docencia',
      ...pageData,
      activeTeachingSection,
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
  const activeTeachingSection = 'group-subjects';

  try {
    const values = academicConfigService.getGroupSubjectFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'teaching', pageData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        activeTeachingSection,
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
    return res.redirect(buildTeachingSectionUrl(data.academicYearId, activeTeachingSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'teaching', pageData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        activeTeachingSection,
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
        activeTeachingSection,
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
  const activeTeachingSection = 'assignments';

  try {
    const values = academicConfigService.getTeacherAssignmentFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'teaching', pageData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        activeTeachingSection,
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
    return res.redirect(buildTeachingSectionUrl(data.academicYearId, activeTeachingSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'teaching', pageData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        activeTeachingSection,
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
        activeTeachingSection,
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
  const activeTeachingSection = 'tutorships';

  try {
    const values = academicConfigService.getTutorshipFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'teaching', pageData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        activeTeachingSection,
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
    return res.redirect(buildTeachingSectionUrl(data.academicYearId, activeTeachingSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'teaching', pageData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/teaching-index', {
        pageTitle: 'Configuracion academica - Docencia',
        ...pageData,
        activeTeachingSection,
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
        activeTeachingSection,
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
    await setAcademicConfigFlow(res, 'enrollments', pageData.selectedCourse);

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
    await setAcademicConfigFlow(res, 'enrollments', pageData.selectedCourse);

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
    await setAcademicConfigFlow(res, 'enrollments', pageData.selectedCourse);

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
    const activeTimetableSection = normalizeTimetableSection(req.query.section);
    const pageData = await academicConfigService.getTimetablePageData({
      ...req.query,
      courseId: selectedCourseId,
    });
    await setAcademicConfigFlow(res, 'timetable', pageData.selectedCourse);

    return res.render('academic-config/timetable-index', {
      pageTitle: 'Configuracion academica - Horarios',
      ...pageData,
      activeTimetableSection,
      timeSlotValues: academicConfigService.getTimeSlotFormValues({ academicYearId: selectedCourseId || '' }),
      timeSlotErrors: {},
      schoolDayValues: academicConfigService.getSchoolDayFormValues({ academicYearId: selectedCourseId || '' }),
      schoolDayErrors: {},
      classroomValues: academicConfigService.getClassroomFormValues(),
      classroomErrors: {},
      timetableSessionValues: academicConfigService.getTimetableSessionFormValues({ academicYearId: selectedCourseId || '' }),
      timetableSessionErrors: {},
      timetableGridCellValues: academicConfigService.getTimetableGridCellFormValues({
        academicYearId: selectedCourseId || '',
        groupId: pageData.selectedGroup ? pageData.selectedGroup.id : '',
      }),
      timetableGridCellErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function createTimeSlot(req, res, next) {
  const activeTimetableSection = 'slots';

  try {
    const values = academicConfigService.getTimeSlotFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'timetable', pageData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        activeTimetableSection,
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
    return res.redirect(buildTimetableSectionUrl(data.academicYearId, activeTimetableSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'timetable', pageData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        activeTimetableSection,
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
        activeTimetableSection,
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
  const activeTimetableSection = 'days';

  try {
    const values = academicConfigService.getSchoolDayFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'timetable', pageData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        activeTimetableSection,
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
    return res.redirect(buildTimetableSectionUrl(data.academicYearId, activeTimetableSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'timetable', pageData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        activeTimetableSection,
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
        activeTimetableSection,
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
  const activeTimetableSection = 'classrooms';

  try {
    const values = academicConfigService.getClassroomFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'timetable', pageData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        activeTimetableSection,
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
    return res.redirect(buildTimetableSectionUrl(selectedCourseId, activeTimetableSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'timetable', pageData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        activeTimetableSection,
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
        activeTimetableSection,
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
  const activeTimetableSection = 'sessions';

  try {
    const values = academicConfigService.getTimetableSessionFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'timetable', pageData.selectedCourse);

    if (!validation.isEmpty()) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        activeTimetableSection,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
        schoolDayValues: academicConfigService.getSchoolDayFormValues(req.body),
        schoolDayErrors: {},
        classroomValues: academicConfigService.getClassroomFormValues(req.body),
        classroomErrors: {},
        timetableSessionValues: values,
        timetableSessionErrors: getFieldErrors(req),
        timetableGridCellValues: academicConfigService.getTimetableGridCellFormValues(req.body),
        timetableGridCellErrors: {},
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createTimetableSession(data, req.session.user.id);
    req.flash('success', 'Sesion de horario creada correctamente.');
    return res.redirect(buildTimetableSectionUrl(data.academicYearId, activeTimetableSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getTimetablePageData({ ...req.query, courseId: selectedCourseId });
    await setAcademicConfigFlow(res, 'timetable', pageData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        activeTimetableSection,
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
        timetableGridCellValues: academicConfigService.getTimetableGridCellFormValues(req.body),
        timetableGridCellErrors: {
          [error.field]: { msg: error.message },
        },
      });
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return res.status(422).render('academic-config/timetable-index', {
        pageTitle: 'Configuracion academica - Horarios',
        ...pageData,
        activeTimetableSection,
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
        timetableGridCellValues: academicConfigService.getTimetableGridCellFormValues(req.body),
        timetableGridCellErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
      });
    }

    return next(error);
  }
}

async function upsertTimetableGridCell(req, res, next) {
  try {
    const validation = validationResult(req);
    const fallbackGroupId = parseId(req.body.groupId || req.query.groupId);
    const fallbackUrl = buildTimetableSectionUrl(
      req.body.academicYearId || req.query.courseId,
      'sessions',
      fallbackGroupId ? `groupId=${fallbackGroupId}` : ''
    );

    if (!validation.isEmpty()) {
      const fieldErrors = getFieldErrors(req);

      if (wantsJson(req)) {
        return res.status(422).json({
          ok: false,
          fieldErrors,
          error: Object.values(fieldErrors)[0]?.msg || 'No se pudo guardar la celda del horario.',
        });
      }

      req.flash('error', Object.values(fieldErrors)[0]?.msg || 'No se pudo guardar la celda del horario.');
      return res.redirect(fallbackUrl);
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await academicConfigService.upsertTimetableGridCell(data, req.session.user.id);

    if (wantsJson(req)) {
      return res.json({
        ok: true,
        action: result.action,
        message: result.action === 'updated' ? 'Sesion actualizada correctamente.' : 'Sesion creada correctamente.',
      });
    }

    req.flash('success', result.action === 'updated' ? 'Sesion actualizada correctamente.' : 'Sesion creada correctamente.');
    return res.redirect(buildTimetableSectionUrl(data.academicYearId, 'sessions', `groupId=${data.groupId}`));
  } catch (error) {
    if (isValidationError(error)) {
      if (wantsJson(req)) {
        return res.status(422).json({
          ok: false,
          fieldErrors: {
            [error.field]: { msg: error.message },
          },
          error: error.message,
        });
      }

      req.flash('error', error.message);
      return res.redirect(fallbackUrl);
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      if (wantsJson(req)) {
        return res.status(422).json({
          ok: false,
          fieldErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          error: dbConflict.message,
        });
      }

      req.flash('error', dbConflict.message);
      return res.redirect(fallbackUrl);
    }

    return next(error);
  }
}

async function deleteTimetableGridCell(req, res, next) {
  try {
    const validation = validationResult(req);
    const fallbackGroupId = parseId(req.body.groupId || req.query.groupId);
    const fallbackUrl = buildTimetableSectionUrl(
      req.body.academicYearId || req.query.courseId,
      'sessions',
      fallbackGroupId ? `groupId=${fallbackGroupId}` : ''
    );

    if (!validation.isEmpty()) {
      const fieldErrors = getFieldErrors(req);

      if (wantsJson(req)) {
        return res.status(422).json({
          ok: false,
          fieldErrors,
          error: Object.values(fieldErrors)[0]?.msg || 'No se pudo eliminar la sesion.',
        });
      }

      req.flash('error', Object.values(fieldErrors)[0]?.msg || 'No se pudo eliminar la sesion.');
      return res.redirect(fallbackUrl);
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await academicConfigService.deleteTimetableGridCell(data);

    if (wantsJson(req)) {
      return res.json({
        ok: true,
        deleted: result.deleted,
        message: result.deleted ? 'Sesion eliminada correctamente.' : 'No habia sesion registrada en esa celda.',
      });
    }

    req.flash('success', result.deleted ? 'Sesion eliminada correctamente.' : 'No habia sesion registrada en esa celda.');
    return res.redirect(buildTimetableSectionUrl(data.academicYearId, 'sessions', `groupId=${data.groupId}`));
  } catch (error) {
    if (isValidationError(error)) {
      if (wantsJson(req)) {
        return res.status(422).json({
          ok: false,
          fieldErrors: {
            [error.field]: { msg: error.message },
          },
          error: error.message,
        });
      }

      req.flash('error', error.message);
      return res.redirect(fallbackUrl);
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
    await setAcademicConfigFlow(res, 'conflicts', pageData.selectedCourse);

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
    await setAcademicConfigFlow(res, 'checklist', pageData.selectedCourse);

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
    await setAcademicConfigFlow(res, 'checklist', pageData.selectedCourse);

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
  deleteAcademicYear,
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
  upsertTimetableGridCell,
  deleteTimetableGridCell,
  recalculateConflicts,
  showConflicts,
  updateConflictStatus,
  showChecklist,
  recalculateChecklist,
  publishAcademicYear,
  closeAcademicYear,
  showAudit,
};
