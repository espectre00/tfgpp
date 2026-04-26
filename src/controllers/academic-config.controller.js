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
    return { field: 'code', message: 'Ya existe una etapa con ese código en el curso seleccionado.' };
  }

  if (message.includes('academic_stages_academic_year_id_name_key')) {
    return { field: 'name', message: 'Ya existe una etapa con ese nombre en el curso seleccionado.' };
  }

  if (message.includes('academic_levels_academic_year_id_code_key')) {
    return { field: 'code', message: 'Ya existe un nivel con ese código en el curso seleccionado.' };
  }

  if (message.includes('academic_levels_stage_id_name_key')) {
    return { field: 'name', message: 'Ya existe un nivel con ese nombre en la etapa seleccionada.' };
  }

  if (message.includes('academic_config_groups_level_id_name_key')) {
    return { field: 'name', message: 'Ya existe un grupo con ese nombre en el nivel seleccionado.' };
  }

  if (message.includes('academic_catalog_subjects_code_key')) {
    return { field: 'code', message: 'Ya existe una asignatura con ese código.' };
  }

  if (message.includes('academic_catalog_subjects_name_key')) {
    return { field: 'name', message: 'Ya existe una asignatura con ese nombre.' };
  }

  if (message.includes('academic_subject_offerings_academic_year_id_level_id_subject_i_key')) {
    return { field: 'subjectId', message: 'Esa asignatura ya está ofertada para el nivel en este curso.' };
  }

  if (message.includes('academic_group_subjects_academic_year_id_group_id_subject_id_key')) {
    return { field: 'subjectId', message: 'Esa asignatura ya está registrada para el grupo en este curso.' };
  }

  if (
    message.includes('academic_teacher_assignments_academic_year_id_group_subject_id_key') ||
    message.includes('academic_teacher_assignments_academic_year_id_group_subject_key')
  ) {
    return { field: 'teacherId', message: 'Ese docente ya está asignado a la combinación grupo-asignatura.' };
  }

  if (message.includes('idx_academic_teacher_assignments_main_unique')) {
    return { field: 'assignmentRole', message: 'Esa combinación grupo-asignatura ya tiene docente principal.' };
  }

  if (message.includes('idx_academic_group_tutorships_active_unique')) {
    return { field: 'groupId', message: 'Ese grupo ya tiene una tutoría activa en este curso.' };
  }

  if (message.includes('idx_academic_student_enrollments_active_unique')) {
    return { field: 'studentId', message: 'El alumno ya tiene una matrícula activa en este curso.' };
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

  if (message.includes('academic_classrooms_code_key')) {
    return { field: 'code', message: 'Ya existe un aula con ese código.' };
  }

  if (
    message.includes('academic_timetable_sessions_academic_year_id_group_subject_id_day_') ||
    message.includes('academic_timetable_sessions_academic_year_id_group_subject_id_day_of_week_time_slot_id_key')
  ) {
    return { field: 'groupSubjectId', message: 'Ese grupo-asignatura ya tiene sesión en ese día y franja.' };
  }

  if (
    message.includes('academic_timetable_sessions_academic_year_id_teacher_assignm') ||
    message.includes('academic_timetable_sessions_academic_year_id_teacher_assignment_id_day_of_week_time_slot_id_key')
  ) {
    return { field: 'teacherAssignmentId', message: 'Ese docente ya tiene una sesión en ese día y franja.' };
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

async function renderStructurePage(
  res,
  selectedCourseId,
  activeStructureSection,
  {
    stageValues,
    stageErrors = {},
    levelValues,
    levelErrors = {},
    groupValues,
    groupErrors = {},
    editingStageId = null,
    editingLevelId = null,
    editingGroupId = null,
  } = {},
  statusCode = 200
) {
  const structureData = await academicConfigService.getStructurePageData(selectedCourseId);
  await setAcademicConfigFlow(res, 'structure', structureData.selectedCourse);

  const editingStage = editingStageId
    ? structureData.stages.find((item) => Number(item.id) === Number(editingStageId)) || null
    : null;
  const editingLevel = editingLevelId
    ? structureData.levels.find((item) => Number(item.id) === Number(editingLevelId)) || null
    : null;
  const editingGroup = editingGroupId
    ? structureData.groups.find((item) => Number(item.id) === Number(editingGroupId)) || null
    : null;

  return res.status(statusCode).render('academic-config/structure-index', {
    pageTitle: 'Configuración académica - Estructura',
    ...structureData,
    activeStructureSection,
    editingStageId: editingStage ? Number(editingStage.id) : null,
    editingLevelId: editingLevel ? Number(editingLevel.id) : null,
    editingGroupId: editingGroup ? Number(editingGroup.id) : null,
    stageValues:
      stageValues ||
      academicConfigService.getStageFormValues(editingStage || { academicYearId: selectedCourseId || '' }),
    stageErrors,
    levelValues:
      levelValues ||
      academicConfigService.getLevelFormValues(editingLevel || { academicYearId: selectedCourseId || '' }),
    levelErrors,
    groupValues:
      groupValues ||
      academicConfigService.getGroupFormValues(editingGroup || { academicYearId: selectedCourseId || '' }),
    groupErrors,
  });
}

function buildSubjectsSectionUrl(courseId, section) {
  const normalizedSection = normalizeSubjectsSection(section);
  const normalizedCourseId = parseId(courseId);

  if (!normalizedCourseId) {
    return `/admin/config-academica/asignaturas?section=${normalizedSection}`;
  }

  return `/admin/config-academica/asignaturas?courseId=${normalizedCourseId}&section=${normalizedSection}`;
}

async function renderSubjectsPage(
  res,
  selectedCourseId,
  activeSubjectsSection,
  {
    subjectSearch = '',
    subjectValues,
    subjectErrors = {},
    offeringValues,
    offeringErrors = {},
    editingSubjectId = null,
    editingOfferingId = null,
  } = {},
  statusCode = 200
) {
  const pageData = await academicConfigService.getSubjectsPageData({ courseId: selectedCourseId, search: subjectSearch });
  await setAcademicConfigFlow(res, 'subjects', pageData.selectedCourse);

  const editingSubject = editingSubjectId
    ? pageData.subjects.find((item) => Number(item.id) === Number(editingSubjectId)) || null
    : null;
  const editingOffering = editingOfferingId
    ? pageData.offerings.find((item) => Number(item.id) === Number(editingOfferingId)) || null
    : null;

  return res.status(statusCode).render('academic-config/subjects-index', {
    pageTitle: 'Configuración académica - Asignaturas',
    ...pageData,
    activeSubjectsSection,
    editingSubjectId: editingSubject ? Number(editingSubject.id) : null,
    editingOfferingId: editingOffering ? Number(editingOffering.id) : null,
    subjectValues: subjectValues || academicConfigService.getSubjectFormValues(editingSubject || {}),
    subjectErrors,
    offeringValues:
      offeringValues ||
      academicConfigService.getOfferingFormValues(editingOffering || { academicYearId: selectedCourseId || '' }),
    offeringErrors,
  });
}

async function renderTeachingPage(
  res,
  selectedCourseId,
  activeTeachingSection,
  {
    groupSubjectValues,
    groupSubjectErrors = {},
    teacherAssignmentValues,
    teacherAssignmentErrors = {},
    tutorshipValues,
    tutorshipErrors = {},
    editingGroupSubjectId = null,
    editingTeacherAssignmentId = null,
    editingTutorshipId = null,
  } = {},
  statusCode = 200
) {
  const pageData = await academicConfigService.getTeachingPageData(selectedCourseId);
  await setAcademicConfigFlow(res, 'teaching', pageData.selectedCourse);

  const editingGroupSubject = editingGroupSubjectId
    ? pageData.groupSubjects.find((item) => Number(item.id) === Number(editingGroupSubjectId)) || null
    : null;
  const editingTeacherAssignment = editingTeacherAssignmentId
    ? pageData.teacherAssignments.find((item) => Number(item.id) === Number(editingTeacherAssignmentId)) || null
    : null;
  const editingTutorship = editingTutorshipId
    ? pageData.tutorships.find((item) => Number(item.id) === Number(editingTutorshipId)) || null
    : null;

  return res.status(statusCode).render('academic-config/teaching-index', {
    pageTitle: 'Configuración académica - Docencia',
    ...pageData,
    activeTeachingSection,
    editingGroupSubjectId: editingGroupSubject ? Number(editingGroupSubject.id) : null,
    editingTeacherAssignmentId: editingTeacherAssignment ? Number(editingTeacherAssignment.id) : null,
    editingTutorshipId: editingTutorship ? Number(editingTutorship.id) : null,
    groupSubjectValues:
      groupSubjectValues ||
      academicConfigService.getGroupSubjectFormValues(editingGroupSubject || { academicYearId: selectedCourseId || '' }),
    groupSubjectErrors,
    teacherAssignmentValues:
      teacherAssignmentValues ||
      academicConfigService.getTeacherAssignmentFormValues(editingTeacherAssignment || { academicYearId: selectedCourseId || '' }),
    teacherAssignmentErrors,
    tutorshipValues:
      tutorshipValues ||
      academicConfigService.getTutorshipFormValues(editingTutorship || { academicYearId: selectedCourseId || '' }),
    tutorshipErrors,
  });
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

  if (normalizedValue === 'classrooms' || normalizedValue === 'sessions') {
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

async function renderTimetablePage(
  res,
  selectedCourseId,
  activeTimetableSection,
  {
    timeSlotValues,
    timeSlotErrors = {},
    classroomValues,
    classroomErrors = {},
    timetableSessionValues,
    timetableSessionErrors = {},
    timetableGridCellValues,
    timetableGridCellErrors = {},
    editingTimeSlotId = null,
    editingClassroomId = null,
  } = {},
  statusCode = 200,
  extraQuery = {}
) {
  const pageData = await academicConfigService.getTimetablePageData({
    ...extraQuery,
    courseId: selectedCourseId,
  });
  await setAcademicConfigFlow(res, 'timetable', pageData.selectedCourse);

  const editingTimeSlot = editingTimeSlotId
    ? pageData.timeSlots.find((item) => Number(item.id) === Number(editingTimeSlotId)) || null
    : null;
  const editingClassroom = editingClassroomId
    ? pageData.classrooms.find((item) => Number(item.id) === Number(editingClassroomId)) || null
    : null;

  return res.status(statusCode).render('academic-config/timetable-index', {
    pageTitle: 'Configuración académica - Horarios',
    ...pageData,
    activeTimetableSection,
    editingTimeSlotId: editingTimeSlot ? Number(editingTimeSlot.id) : null,
    editingClassroomId: editingClassroom ? Number(editingClassroom.id) : null,
    timeSlotValues:
      timeSlotValues ||
      academicConfigService.getTimeSlotFormValues(editingTimeSlot || { academicYearId: selectedCourseId || '' }),
    timeSlotErrors,
    classroomValues:
      classroomValues || academicConfigService.getClassroomFormValues(editingClassroom || { academicYearId: selectedCourseId || '' }),
    classroomErrors,
    timetableSessionValues:
      timetableSessionValues || academicConfigService.getTimetableSessionFormValues({ academicYearId: selectedCourseId || '' }),
    timetableSessionErrors,
    timetableGridCellValues:
      timetableGridCellValues ||
      academicConfigService.getTimetableGridCellFormValues({
        academicYearId: selectedCourseId || '',
        groupId: pageData.selectedGroup ? pageData.selectedGroup.id : '',
      }),
    timetableGridCellErrors,
  });
}

async function setAcademicConfigFlow(res, currentStepKey, selectedCourse) {
  res.locals.academicConfigFlow = await academicConfigService.getAcademicConfigFlow(currentStepKey, selectedCourse || null);
}

async function renderCoursesPage(
  res,
  query,
  {
    courseValues = null,
    courseErrors = {},
    editingCourseId = null,
  } = {},
  statusCode = 200
) {
  const pageData = await academicConfigService.getCoursesPageData(query);
  await setAcademicConfigFlow(res, 'course', pageData.selectedCourse);
  const editingCourse = editingCourseId
    ? pageData.courses.find((item) => Number(item.id) === Number(editingCourseId)) || null
    : null;

  return res.status(statusCode).render('academic-config/years-index', {
    pageTitle: 'Configuración académica - Curso escolar',
      ...pageData,
      editingCourseId: editingCourse ? Number(editingCourse.id) : null,
      courseValues: courseValues || academicConfigService.getCourseFormValues(editingCourse || {}),
    courseErrors,
  });
}

async function listAcademicYears(req, res, next) {
  try {
    const editingCourseId = parseId(req.query.edit);
    return renderCoursesPage(
      res,
      req.query,
      {
        courseValues: editingCourseId ? null : academicConfigService.getCourseFormValues(),
        courseErrors: {},
        editingCourseId,
      }
    );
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
      pageTitle: 'Configuración académica',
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

    if (!validation.isEmpty()) {
      return renderCoursesPage(
        res,
        req.query,
        {
          courseValues: values,
          courseErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });

    if (new Date(data.endDate) < new Date(data.startDate)) {
      return renderCoursesPage(
        res,
        req.query,
        {
          courseValues: values,
          courseErrors: {
          endDate: {
            msg: 'La fecha de fin no puede ser anterior a la fecha de inicio.',
          },
        },
        },
        422
      );
    }

    await academicConfigService.createAcademicYear(data, req.session.user.id);
    req.flash('success', 'Curso escolar creado correctamente.');
    return res.redirect('/admin/config-academica/cursos');
  } catch (error) {
    const values = academicConfigService.getCourseFormValues(req.body);

    if (isValidationError(error)) {
      return renderCoursesPage(
        res,
        req.query,
        {
          courseValues: values,
          courseErrors: {
          [error.field]: { msg: error.message },
        },
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderCoursesPage(
        res,
        req.query,
        {
          courseValues: values,
          courseErrors: {
          [dbConflict.field]: { msg: dbConflict.message },
        },
        },
        422
      );
    }

    return next(error);
  }
}

async function updateAcademicYear(req, res, next) {
  try {
    const validation = validationResult(req);
    const values = academicConfigService.getCourseFormValues(req.body);
    const editingCourseId = parseId(req.params.courseId);

    if (!validation.isEmpty()) {
      return renderCoursesPage(
        res,
        req.query,
        {
          courseValues: values,
          courseErrors: getFieldErrors(req),
          editingCourseId,
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateAcademicYear(Number(data.courseId), data);
    req.flash('success', 'Curso escolar actualizado correctamente.');
    return res.redirect('/admin/config-academica/cursos');
  } catch (error) {
    const values = academicConfigService.getCourseFormValues(req.body);
    const editingCourseId = parseId(req.params.courseId);

    if (isValidationError(error)) {
      return renderCoursesPage(
        res,
        req.query,
        {
          courseValues: values,
          courseErrors: {
            [error.field]: { msg: error.message },
          },
          editingCourseId,
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderCoursesPage(
        res,
        req.query,
        {
          courseValues: values,
          courseErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          editingCourseId,
        },
        422
      );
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
    const editingStageId = activeStructureSection === 'stages' ? parseId(req.query.editStageId) : null;
    const editingLevelId = activeStructureSection === 'levels' ? parseId(req.query.editLevelId) : null;
    const editingGroupId = activeStructureSection === 'groups' ? parseId(req.query.editGroupId) : null;

    return renderStructurePage(res, selectedCourseId, activeStructureSection, {
      editingStageId,
      editingLevelId,
      editingGroupId,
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

    if (!validation.isEmpty()) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: values,
          stageErrors: getFieldErrors(req),
          levelValues: academicConfigService.getLevelFormValues(req.body),
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createStage(data);
    req.flash('success', 'Etapa creada correctamente.');
    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);

    if (isValidationError(error)) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          stageErrors: {
            [error.field]: { msg: error.message },
          },
          levelValues: academicConfigService.getLevelFormValues(req.body),
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          stageErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          levelValues: academicConfigService.getLevelFormValues(req.body),
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    return next(error);
  }
}

async function updateStage(req, res, next) {
  const activeStructureSection = 'stages';
  const editingStageId = parseId(req.params.stageId);

  try {
    const values = academicConfigService.getStageFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);

    if (!validation.isEmpty()) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          editingStageId,
          stageValues: values,
          stageErrors: getFieldErrors(req),
          levelValues: academicConfigService.getLevelFormValues(req.body),
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateStage(data);
    req.flash('success', 'Etapa actualizada correctamente.');
    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);

    if (isValidationError(error)) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          editingStageId,
          stageValues: academicConfigService.getStageFormValues(req.body),
          stageErrors: {
            [error.field]: { msg: error.message },
          },
          levelValues: academicConfigService.getLevelFormValues(req.body),
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          editingStageId,
          stageValues: academicConfigService.getStageFormValues(req.body),
          stageErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          levelValues: academicConfigService.getLevelFormValues(req.body),
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    return next(error);
  }
}

async function deleteStage(req, res, next) {
  const activeStructureSection = 'stages';

  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar la etapa.');
      return res.redirect(buildStructureSectionUrl(selectedCourseId, activeStructureSection));
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.deleteStage(data.stageId, data.academicYearId);
    req.flash('success', 'Etapa eliminada correctamente.');
    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(buildStructureSectionUrl(req.body.academicYearId, activeStructureSection));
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

    if (!validation.isEmpty()) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          levelValues: values,
          levelErrors: getFieldErrors(req),
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createLevel(data);
    req.flash('success', 'Nivel creado correctamente.');
    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);

    if (isValidationError(error)) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          levelValues: academicConfigService.getLevelFormValues(req.body),
          levelErrors: {
            [error.field]: { msg: error.message },
          },
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          levelValues: academicConfigService.getLevelFormValues(req.body),
          levelErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    return next(error);
  }
}

async function updateLevel(req, res, next) {
  const activeStructureSection = 'levels';
  const editingLevelId = parseId(req.params.levelId);

  try {
    const values = academicConfigService.getLevelFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);

    if (!validation.isEmpty()) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          editingLevelId,
          levelValues: values,
          levelErrors: getFieldErrors(req),
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateLevel(data);
    req.flash('success', 'Nivel actualizado correctamente.');
    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);

    if (isValidationError(error)) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          editingLevelId,
          levelValues: academicConfigService.getLevelFormValues(req.body),
          levelErrors: {
            [error.field]: { msg: error.message },
          },
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          editingLevelId,
          levelValues: academicConfigService.getLevelFormValues(req.body),
          levelErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          groupValues: academicConfigService.getGroupFormValues(req.body),
        },
        422
      );
    }

    return next(error);
  }
}

async function deleteLevel(req, res, next) {
  const activeStructureSection = 'levels';

  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar el nivel.');
      return res.redirect(buildStructureSectionUrl(selectedCourseId, activeStructureSection));
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.deleteLevel(data.levelId, data.academicYearId);
    req.flash('success', 'Nivel eliminado correctamente.');
    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(buildStructureSectionUrl(req.body.academicYearId, activeStructureSection));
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

    if (!validation.isEmpty()) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          levelValues: academicConfigService.getLevelFormValues(req.body),
          groupValues: values,
          groupErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await academicConfigService.createGroup(data);
    const inheritedCount = Number(result && result.inheritedGroupSubjectsCount ? result.inheritedGroupSubjectsCount : 0);

    if (inheritedCount > 0) {
      req.flash(
        'success',
        `Grupo creado correctamente. Se heredaron ${inheritedCount} combinaciónes grupo-asignatura desde la oferta por nivel.`
      );
    } else {
      req.flash('success', 'Grupo creado correctamente.');
    }

    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);

    if (isValidationError(error)) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          levelValues: academicConfigService.getLevelFormValues(req.body),
          groupValues: academicConfigService.getGroupFormValues(req.body),
          groupErrors: {
            [error.field]: { msg: error.message },
          },
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          levelValues: academicConfigService.getLevelFormValues(req.body),
          groupValues: academicConfigService.getGroupFormValues(req.body),
          groupErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
        },
        422
      );
    }

    return next(error);
  }
}

async function updateGroup(req, res, next) {
  const activeStructureSection = 'groups';
  const editingGroupId = parseId(req.params.groupId);

  try {
    const values = academicConfigService.getGroupFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);

    if (!validation.isEmpty()) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          levelValues: academicConfigService.getLevelFormValues(req.body),
          editingGroupId,
          groupValues: values,
          groupErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateGroup(data);
    req.flash('success', 'Grupo actualizado correctamente.');
    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId);

    if (isValidationError(error)) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          levelValues: academicConfigService.getLevelFormValues(req.body),
          editingGroupId,
          groupValues: academicConfigService.getGroupFormValues(req.body),
          groupErrors: {
            [error.field]: { msg: error.message },
          },
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderStructurePage(
        res,
        selectedCourseId,
        activeStructureSection,
        {
          stageValues: academicConfigService.getStageFormValues(req.body),
          levelValues: academicConfigService.getLevelFormValues(req.body),
          editingGroupId,
          groupValues: academicConfigService.getGroupFormValues(req.body),
          groupErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
        },
        422
      );
    }

    return next(error);
  }
}

async function deleteGroup(req, res, next) {
  const activeStructureSection = 'groups';

  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar el grupo.');
      return res.redirect(buildStructureSectionUrl(selectedCourseId, activeStructureSection));
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.deleteGroup(data.groupId, data.academicYearId);
    req.flash('success', 'Grupo eliminado correctamente.');
    return res.redirect(buildStructureSectionUrl(data.academicYearId, activeStructureSection));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(buildStructureSectionUrl(req.body.academicYearId, activeStructureSection));
    }

    return next(error);
  }
}

async function showSubjects(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const activeSubjectsSection = normalizeSubjectsSection(req.query.section);
    const editingSubjectId = activeSubjectsSection === 'catalog' ? parseId(req.query.editSubjectId) : null;
    const editingOfferingId = activeSubjectsSection === 'offerings' ? parseId(req.query.editOfferingId) : null;

    return renderSubjectsPage(res, selectedCourseId, activeSubjectsSection, {
      subjectSearch: req.query.search || '',
      editingSubjectId,
      editingOfferingId,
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

    if (!validation.isEmpty()) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          subjectValues: values,
          subjectErrors: getFieldErrors(req),
          offeringValues: academicConfigService.getOfferingFormValues(req.body),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createSubject(data);
    req.flash('success', 'Asignatura creada correctamente.');

    return res.redirect(buildSubjectsSectionUrl(selectedCourseId, activeSubjectsSection));
  } catch (error) {
    const selectedCourseId = parseId(req.query.courseId || req.body.academicYearId);

    if (isValidationError(error)) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          subjectValues: academicConfigService.getSubjectFormValues(req.body),
          subjectErrors: {
            [error.field]: { msg: error.message },
          },
          offeringValues: academicConfigService.getOfferingFormValues(req.body),
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          subjectValues: academicConfigService.getSubjectFormValues(req.body),
          subjectErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          offeringValues: academicConfigService.getOfferingFormValues(req.body),
        },
        422
      );
    }

    return next(error);
  }
}

async function updateSubject(req, res, next) {
  const activeSubjectsSection = 'catalog';
  const editingSubjectId = parseId(req.params.subjectId);

  try {
    const values = academicConfigService.getSubjectFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.query.courseId || req.body.academicYearId);

    if (!validation.isEmpty()) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          editingSubjectId,
          subjectValues: values,
          subjectErrors: getFieldErrors(req),
          offeringValues: academicConfigService.getOfferingFormValues(req.body),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateSubject(data);
    req.flash('success', 'Asignatura actualizada correctamente.');
    return res.redirect(buildSubjectsSectionUrl(selectedCourseId, activeSubjectsSection));
  } catch (error) {
    const selectedCourseId = parseId(req.query.courseId || req.body.academicYearId);

    if (isValidationError(error)) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          editingSubjectId,
          subjectValues: academicConfigService.getSubjectFormValues(req.body),
          subjectErrors: {
            [error.field]: { msg: error.message },
          },
          offeringValues: academicConfigService.getOfferingFormValues(req.body),
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          editingSubjectId,
          subjectValues: academicConfigService.getSubjectFormValues(req.body),
          subjectErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          offeringValues: academicConfigService.getOfferingFormValues(req.body),
        },
        422
      );
    }

    return next(error);
  }
}

async function deleteSubject(req, res, next) {
  const activeSubjectsSection = 'catalog';

  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.query.courseId || req.body.academicYearId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar la asignatura.');
      return res.redirect(buildSubjectsSectionUrl(selectedCourseId, activeSubjectsSection));
    }

    const data = matchedData(req, { locations: ['params'] });
    await academicConfigService.deleteSubject(data.subjectId);
    req.flash('success', 'Asignatura eliminada correctamente.');
    return res.redirect(buildSubjectsSectionUrl(selectedCourseId, activeSubjectsSection));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(buildSubjectsSectionUrl(req.query.courseId || req.body.academicYearId, activeSubjectsSection));
    }

    if (String(error.message || '').includes('FOREIGN KEY')) {
      req.flash('error', 'No puedes eliminar una asignatura que ya está usada en oferta anual o docencia.');
      return res.redirect(buildSubjectsSectionUrl(req.query.courseId || req.body.academicYearId, activeSubjectsSection));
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

    if (!validation.isEmpty()) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          subjectValues: academicConfigService.getSubjectFormValues(req.body),
          offeringValues: values,
          offeringErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await academicConfigService.createSubjectOffering(data);
    const propagatedCount = Number(result && result.propagatedGroupSubjectsCount ? result.propagatedGroupSubjectsCount : 0);

    if (propagatedCount > 0) {
      req.flash(
        'success',
        `Oferta de asignatura registrada correctamente. Se crearon ${propagatedCount} combinaciónes grupo-asignatura automaticamente.`
      );
    } else {
      req.flash('success', 'Oferta de asignatura registrada correctamente.');
    }

    return res.redirect(buildSubjectsSectionUrl(data.academicYearId, activeSubjectsSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (isValidationError(error)) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          subjectValues: academicConfigService.getSubjectFormValues(req.body),
          offeringValues: academicConfigService.getOfferingFormValues(req.body),
          offeringErrors: {
            [error.field]: { msg: error.message },
          },
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          subjectValues: academicConfigService.getSubjectFormValues(req.body),
          offeringValues: academicConfigService.getOfferingFormValues(req.body),
          offeringErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
        },
        422
      );
    }

    return next(error);
  }
}

async function updateSubjectOffering(req, res, next) {
  const activeSubjectsSection = 'offerings';
  const editingOfferingId = parseId(req.params.offeringId);

  try {
    const values = academicConfigService.getOfferingFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          subjectValues: academicConfigService.getSubjectFormValues(req.body),
          editingOfferingId,
          offeringValues: values,
          offeringErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateSubjectOffering(data);
    req.flash('success', 'Oferta actualizada correctamente.');
    return res.redirect(buildSubjectsSectionUrl(selectedCourseId, activeSubjectsSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (isValidationError(error)) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          subjectValues: academicConfigService.getSubjectFormValues(req.body),
          editingOfferingId,
          offeringValues: academicConfigService.getOfferingFormValues(req.body),
          offeringErrors: {
            [error.field]: { msg: error.message },
          },
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderSubjectsPage(
        res,
        selectedCourseId,
        activeSubjectsSection,
        {
          subjectSearch: req.query.search || '',
          subjectValues: academicConfigService.getSubjectFormValues(req.body),
          editingOfferingId,
          offeringValues: academicConfigService.getOfferingFormValues(req.body),
          offeringErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
        },
        422
      );
    }

    return next(error);
  }
}

async function deleteSubjectOffering(req, res, next) {
  const activeSubjectsSection = 'offerings';

  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar la oferta.');
      return res.redirect(buildSubjectsSectionUrl(selectedCourseId, activeSubjectsSection));
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.deleteSubjectOffering(data.offeringId, data.academicYearId);
    req.flash('success', 'Oferta eliminada correctamente. Las combinaciónes ya propagadas a grupos no se han modificado.');
    return res.redirect(buildSubjectsSectionUrl(selectedCourseId, activeSubjectsSection));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(buildSubjectsSectionUrl(req.body.academicYearId || req.query.courseId, activeSubjectsSection));
    }

    return next(error);
  }
}

async function showTeaching(req, res, next) {
  try {
    const selectedCourseId = parseId(req.query.courseId);
    const activeTeachingSection = normalizeTeachingSection(req.query.section);
    const editingGroupSubjectId = activeTeachingSection === 'group-subjects' ? parseId(req.query.editGroupSubjectId) : null;
    const editingTeacherAssignmentId = activeTeachingSection === 'assignments' ? parseId(req.query.editTeacherAssignmentId) : null;
    const editingTutorshipId = activeTeachingSection === 'tutorships' ? parseId(req.query.editTutorshipId) : null;

    return renderTeachingPage(res, selectedCourseId, activeTeachingSection, {
      editingGroupSubjectId,
      editingTeacherAssignmentId,
      editingTutorshipId,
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
        pageTitle: 'Configuración académica - Docencia',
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
        pageTitle: 'Configuración académica - Docencia',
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
        pageTitle: 'Configuración académica - Docencia',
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

async function updateGroupSubject(req, res, next) {
  const activeTeachingSection = 'group-subjects';
  const editingGroupSubjectId = parseId(req.params.groupSubjectId);

  try {
    const values = academicConfigService.getGroupSubjectFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      return renderTeachingPage(
        res,
        selectedCourseId,
        activeTeachingSection,
        {
          editingGroupSubjectId,
          groupSubjectValues: values,
          groupSubjectErrors: getFieldErrors(req),
          teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
          tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateGroupSubject(data);
    req.flash('success', 'Combinacion grupo-asignatura actualizada correctamente.');
    return res.redirect(buildTeachingSectionUrl(data.academicYearId, activeTeachingSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (isValidationError(error)) {
      return renderTeachingPage(
        res,
        selectedCourseId,
        activeTeachingSection,
        {
          editingGroupSubjectId,
          groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
          groupSubjectErrors: {
            [error.field]: { msg: error.message },
          },
          teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
          tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderTeachingPage(
        res,
        selectedCourseId,
        activeTeachingSection,
        {
          editingGroupSubjectId,
          groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
          groupSubjectErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
          tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        },
        422
      );
    }

    return next(error);
  }
}

async function deleteGroupSubject(req, res, next) {
  const activeTeachingSection = 'group-subjects';

  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar la combinación grupo-asignatura.');
      return res.redirect(buildTeachingSectionUrl(selectedCourseId, activeTeachingSection));
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.deleteGroupSubject(data.groupSubjectId, data.academicYearId);
    req.flash('success', 'Combinacion grupo-asignatura eliminada correctamente.');
    return res.redirect(buildTeachingSectionUrl(data.academicYearId, activeTeachingSection));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(buildTeachingSectionUrl(req.body.academicYearId || req.query.courseId, activeTeachingSection));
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
        pageTitle: 'Configuración académica - Docencia',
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
        pageTitle: 'Configuración académica - Docencia',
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
        pageTitle: 'Configuración académica - Docencia',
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

async function updateTeacherAssignment(req, res, next) {
  const activeTeachingSection = 'assignments';
  const editingTeacherAssignmentId = parseId(req.params.teacherAssignmentId);

  try {
    const values = academicConfigService.getTeacherAssignmentFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      return renderTeachingPage(
        res,
        selectedCourseId,
        activeTeachingSection,
        {
          groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
          editingTeacherAssignmentId,
          teacherAssignmentValues: values,
          teacherAssignmentErrors: getFieldErrors(req),
          tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateTeacherAssignment(data);
    req.flash('success', 'Asignacion docente actualizada correctamente.');
    return res.redirect(buildTeachingSectionUrl(data.academicYearId, activeTeachingSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (isValidationError(error)) {
      return renderTeachingPage(
        res,
        selectedCourseId,
        activeTeachingSection,
        {
          groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
          editingTeacherAssignmentId,
          teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
          teacherAssignmentErrors: {
            [error.field]: { msg: error.message },
          },
          tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderTeachingPage(
        res,
        selectedCourseId,
        activeTeachingSection,
        {
          groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
          editingTeacherAssignmentId,
          teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
          teacherAssignmentErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
        },
        422
      );
    }

    return next(error);
  }
}

async function deleteTeacherAssignment(req, res, next) {
  const activeTeachingSection = 'assignments';

  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar la asignacion docente.');
      return res.redirect(buildTeachingSectionUrl(selectedCourseId, activeTeachingSection));
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.deleteTeacherAssignment(data.teacherAssignmentId, data.academicYearId);
    req.flash('success', 'Asignacion docente eliminada correctamente.');
    return res.redirect(buildTeachingSectionUrl(data.academicYearId, activeTeachingSection));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(buildTeachingSectionUrl(req.body.academicYearId || req.query.courseId, activeTeachingSection));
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
        pageTitle: 'Configuración académica - Docencia',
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
        pageTitle: 'Configuración académica - Docencia',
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
        pageTitle: 'Configuración académica - Docencia',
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

async function updateTutorship(req, res, next) {
  const activeTeachingSection = 'tutorships';
  const editingTutorshipId = parseId(req.params.tutorshipId);

  try {
    const values = academicConfigService.getTutorshipFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      return renderTeachingPage(
        res,
        selectedCourseId,
        activeTeachingSection,
        {
          groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
          teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
          editingTutorshipId,
          tutorshipValues: values,
          tutorshipErrors: getFieldErrors(req),
        },
        422
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateTutorship(data);
    req.flash('success', 'Tutoria actualizada correctamente.');
    return res.redirect(buildTeachingSectionUrl(data.academicYearId, activeTeachingSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (isValidationError(error)) {
      return renderTeachingPage(
        res,
        selectedCourseId,
        activeTeachingSection,
        {
          groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
          teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
          editingTutorshipId,
          tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
          tutorshipErrors: {
            [error.field]: { msg: error.message },
          },
        },
        422
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderTeachingPage(
        res,
        selectedCourseId,
        activeTeachingSection,
        {
          groupSubjectValues: academicConfigService.getGroupSubjectFormValues(req.body),
          teacherAssignmentValues: academicConfigService.getTeacherAssignmentFormValues(req.body),
          editingTutorshipId,
          tutorshipValues: academicConfigService.getTutorshipFormValues(req.body),
          tutorshipErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
        },
        422
      );
    }

    return next(error);
  }
}

async function deleteTutorship(req, res, next) {
  const activeTeachingSection = 'tutorships';

  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar la tutoría.');
      return res.redirect(buildTeachingSectionUrl(selectedCourseId, activeTeachingSection));
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.deleteTutorship(data.tutorshipId, data.academicYearId);
    req.flash('success', 'Tutoria eliminada correctamente.');
    return res.redirect(buildTeachingSectionUrl(data.academicYearId, activeTeachingSection));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(buildTeachingSectionUrl(req.body.academicYearId || req.query.courseId, activeTeachingSection));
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
      pageTitle: 'Configuración académica - Matrículas',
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
        pageTitle: 'Configuración académica - Matrículas',
        ...pageData,
        enrollmentValues: values,
        enrollmentErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await academicConfigService.createEnrollment(data);
    req.flash('success', 'Matrícula registrada correctamente.');
    return res.redirect(`/admin/config-academica/matriculas?courseId=${data.academicYearId}`);
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);
    const pageData = await academicConfigService.getEnrollmentsPageData(selectedCourseId);
    await setAcademicConfigFlow(res, 'enrollments', pageData.selectedCourse);

    if (isValidationError(error)) {
      return res.status(422).render('academic-config/enrollments-index', {
        pageTitle: 'Configuración académica - Matrículas',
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
        pageTitle: 'Configuración académica - Matrículas',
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
    const editingTimeSlotId = activeTimetableSection === 'slots' ? parseId(req.query.editTimeSlotId) : null;
    const editingClassroomId = activeTimetableSection === 'classrooms' ? parseId(req.query.editClassroomId) : null;

    return renderTimetablePage(
      res,
      selectedCourseId,
      activeTimetableSection,
      {
        editingTimeSlotId,
        editingClassroomId,
      },
      200,
      req.query
    );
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
        pageTitle: 'Configuración académica - Horarios',
        ...pageData,
        activeTimetableSection,
        timeSlotValues: values,
        timeSlotErrors: getFieldErrors(req),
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
        pageTitle: 'Configuración académica - Horarios',
        ...pageData,
        activeTimetableSection,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {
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
        pageTitle: 'Configuración académica - Horarios',
        ...pageData,
        activeTimetableSection,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {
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

async function updateTimeSlot(req, res, next) {
  const activeTimetableSection = 'slots';
  const editingTimeSlotId = parseId(req.params.timeSlotId);

  try {
    const values = academicConfigService.getTimeSlotFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      return renderTimetablePage(
        res,
        selectedCourseId,
        activeTimetableSection,
        {
          editingTimeSlotId,
          timeSlotValues: values,
          timeSlotErrors: getFieldErrors(req),
          classroomValues: academicConfigService.getClassroomFormValues(req.body),
          timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        },
        422,
        req.query
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateTimeSlot(data);
    req.flash('success', 'Franja horaria actualizada correctamente.');
    return res.redirect(buildTimetableSectionUrl(data.academicYearId, activeTimetableSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (isValidationError(error)) {
      return renderTimetablePage(
        res,
        selectedCourseId,
        activeTimetableSection,
        {
          editingTimeSlotId,
          timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
          timeSlotErrors: {
            [error.field]: { msg: error.message },
          },
          classroomValues: academicConfigService.getClassroomFormValues(req.body),
          timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        },
        422,
        req.query
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderTimetablePage(
        res,
        selectedCourseId,
        activeTimetableSection,
        {
          editingTimeSlotId,
          timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
          timeSlotErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          classroomValues: academicConfigService.getClassroomFormValues(req.body),
          timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        },
        422,
        req.query
      );
    }

    return next(error);
  }
}

async function deleteTimeSlot(req, res, next) {
  const activeTimetableSection = 'slots';

  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar la franja horaria.');
      return res.redirect(buildTimetableSectionUrl(selectedCourseId, activeTimetableSection));
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.deleteTimeSlot(data.timeSlotId, data.academicYearId);
    req.flash('success', 'Franja horaria eliminada correctamente.');
    return res.redirect(buildTimetableSectionUrl(data.academicYearId, activeTimetableSection));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(buildTimetableSectionUrl(req.body.academicYearId || req.query.courseId, activeTimetableSection));
    }

    if (String(error.message || '').includes('FOREIGN KEY')) {
      req.flash('error', 'No puedes eliminar una franja que ya está usada en sesiones de horario.');
      return res.redirect(buildTimetableSectionUrl(req.body.academicYearId || req.query.courseId, activeTimetableSection));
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
        pageTitle: 'Configuración académica - Horarios',
        ...pageData,
        activeTimetableSection,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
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
        pageTitle: 'Configuración académica - Horarios',
        ...pageData,
        activeTimetableSection,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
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
        pageTitle: 'Configuración académica - Horarios',
        ...pageData,
        activeTimetableSection,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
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

async function updateClassroom(req, res, next) {
  const activeTimetableSection = 'classrooms';
  const editingClassroomId = parseId(req.params.classroomId);

  try {
    const values = academicConfigService.getClassroomFormValues(req.body);
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      return renderTimetablePage(
        res,
        selectedCourseId,
        activeTimetableSection,
        {
          timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
          editingClassroomId,
          classroomValues: values,
          classroomErrors: getFieldErrors(req),
          timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        },
        422,
        req.query
      );
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    await academicConfigService.updateClassroom(data);
    req.flash('success', 'Aula actualizada correctamente.');
    return res.redirect(buildTimetableSectionUrl(selectedCourseId, activeTimetableSection));
  } catch (error) {
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (isValidationError(error)) {
      return renderTimetablePage(
        res,
        selectedCourseId,
        activeTimetableSection,
        {
          timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
          editingClassroomId,
          classroomValues: academicConfigService.getClassroomFormValues(req.body),
          classroomErrors: {
            [error.field]: { msg: error.message },
          },
          timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        },
        422,
        req.query
      );
    }

    const dbConflict = mapDbErrorToField(error);

    if (dbConflict) {
      return renderTimetablePage(
        res,
        selectedCourseId,
        activeTimetableSection,
        {
          timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
          editingClassroomId,
          classroomValues: academicConfigService.getClassroomFormValues(req.body),
          classroomErrors: {
            [dbConflict.field]: { msg: dbConflict.message },
          },
          timetableSessionValues: academicConfigService.getTimetableSessionFormValues(req.body),
        },
        422,
        req.query
      );
    }

    return next(error);
  }
}

async function deleteClassroom(req, res, next) {
  const activeTimetableSection = 'classrooms';

  try {
    const validation = validationResult(req);
    const selectedCourseId = parseId(req.body.academicYearId || req.query.courseId);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo eliminar el aula.');
      return res.redirect(buildTimetableSectionUrl(selectedCourseId, activeTimetableSection));
    }

    const data = matchedData(req, { locations: ['params'] });
    await academicConfigService.deleteClassroom(data.classroomId, selectedCourseId);
    req.flash('success', 'Aula eliminada correctamente.');
    return res.redirect(buildTimetableSectionUrl(selectedCourseId, activeTimetableSection));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(buildTimetableSectionUrl(req.body.academicYearId || req.query.courseId, activeTimetableSection));
    }

    if (String(error.message || '').includes('FOREIGN KEY')) {
      req.flash('error', 'No puedes eliminar un aula que ya está usada en sesiones de horario.');
      return res.redirect(buildTimetableSectionUrl(req.body.academicYearId || req.query.courseId, activeTimetableSection));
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
        pageTitle: 'Configuración académica - Horarios',
        ...pageData,
        activeTimetableSection,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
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
        pageTitle: 'Configuración académica - Horarios',
        ...pageData,
        activeTimetableSection,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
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
        pageTitle: 'Configuración académica - Horarios',
        ...pageData,
        activeTimetableSection,
        timeSlotValues: academicConfigService.getTimeSlotFormValues(req.body),
        timeSlotErrors: {},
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

async function autogenerateTimetableGroup(req, res, next) {
  const fallbackGroupId = parseId(req.body.groupId || req.query.groupId);
  const fallbackUrl = buildTimetableSectionUrl(
    req.body.academicYearId || req.query.courseId,
    'sessions',
    fallbackGroupId ? `groupId=${fallbackGroupId}` : ''
  );

  try {
    const validation = validationResult(req);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo autogenerar el horario del grupo.');
      return res.redirect(fallbackUrl);
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await academicConfigService.autogenerateTimetableForGroup(data, req.session.user.id);

    if (result.status === 'noop') {
      req.flash('warning', `No habia horas pendientes por repartir en ${result.groupName}.`);
      return res.redirect(buildTimetableSectionUrl(data.academicYearId, 'sessions', `groupId=${data.groupId}`));
    }

    if (result.generatedCount > 0) {
      req.flash(
        'success',
        `Autogenerado completado para ${result.groupName}: ${result.generatedCount} sesión(es) lectiva(s) creada(s).`
      );
    }

    if (result.unresolvedCount > 0) {
      const details = [];

      if (result.missingMainHours > 0) {
        details.push(`${result.missingMainHours} hora(s) sin docente principal`);
      }

      if (result.noSlotHours > 0) {
        details.push(`${result.noSlotHours} hora(s) sin hueco valido`);
      }

      req.flash(
        result.generatedCount > 0 ? 'warning' : 'error',
        `Quedaron ${result.unresolvedCount} hora(s) pendientes${details.length ? ` (${details.join(', ')})` : ''}.`
      );
    }

    return res.redirect(buildTimetableSectionUrl(data.academicYearId, 'sessions', `groupId=${data.groupId}`));
  } catch (error) {
    if (isValidationError(error)) {
      req.flash('error', error.message);
      return res.redirect(fallbackUrl);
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
          error: Object.values(fieldErrors)[0]?.msg || 'No se pudo eliminar la sesión.',
        });
      }

      req.flash('error', Object.values(fieldErrors)[0]?.msg || 'No se pudo eliminar la sesión.');
      return res.redirect(fallbackUrl);
    }

    const data = matchedData(req, { locations: ['body'] });
    const result = await academicConfigService.deleteTimetableGridCell(data);

    if (wantsJson(req)) {
      return res.json({
        ok: true,
        deleted: result.deleted,
        message: result.deleted ? 'Sesion eliminada correctamente.' : 'No habia sesión registrada en esa celda.',
      });
    }

    req.flash('success', result.deleted ? 'Sesion eliminada correctamente.' : 'No habia sesión registrada en esa celda.');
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
      `Validación completada: ${result.createdCount} conflicto(s) abierto(s) detectado(s) en ${result.processedSessions} sesión(es).`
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
      pageTitle: 'Configuración académica - Conflictos',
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
      pageTitle: 'Configuración académica - Checklist final',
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

async function draftAcademicYear(req, res, next) {
  const selectedCourseId = parseId(req.params.courseId || req.body.academicYearId || req.query.courseId);

  try {
    const validation = validationResult(req);

    if (!validation.isEmpty()) {
      req.flash('error', Object.values(getFieldErrors(req))[0]?.msg || 'No se pudo pasar el curso a borrador.');
      return res.redirect(`/admin/config-academica/checklist?courseId=${selectedCourseId || ''}`);
    }

    const data = matchedData(req, { locations: ['body', 'params'] });
    const courseId = Number(data.courseId);

    await academicConfigService.changeAcademicYearStatus(courseId, 'draft', req.session.user.id, data.reason || null);
    req.flash('success', 'Curso pasado a borrador correctamente.');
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
      pageTitle: 'Configuración académica - Auditoría',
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
  updateAcademicYear,
  deleteAcademicYear,
  showStructure,
  createStage,
  updateStage,
  deleteStage,
  createLevel,
  updateLevel,
  deleteLevel,
  createGroup,
  updateGroup,
  deleteGroup,
  showSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
  createSubjectOffering,
  updateSubjectOffering,
  deleteSubjectOffering,
  showTeaching,
  createGroupSubject,
  updateGroupSubject,
  deleteGroupSubject,
  createTeacherAssignment,
  updateTeacherAssignment,
  deleteTeacherAssignment,
  createTutorship,
  updateTutorship,
  deleteTutorship,
  showEnrollments,
  createEnrollment,
  showTimetable,
  createTimeSlot,
  updateTimeSlot,
  deleteTimeSlot,
  createClassroom,
  updateClassroom,
  deleteClassroom,
  createTimetableSession,
  autogenerateTimetableGroup,
  upsertTimetableGridCell,
  deleteTimetableGridCell,
  recalculateConflicts,
  showConflicts,
  updateConflictStatus,
  showChecklist,
  recalculateChecklist,
  draftAcademicYear,
  publishAcademicYear,
  closeAcademicYear,
  showAudit,
};
