const academicConfigModel = require('../models/academic-config.model');

const COURSE_STATUSES = ['draft', 'in_review', 'published', 'closed'];
const SUBJECT_KINDS = ['troncal', 'especifica', 'optativa', 'ambito', 'modulo'];
const GROUP_SHIFTS = ['manana', 'tarde', 'mixto'];
const ASSIGNMENT_ROLES = ['main', 'support'];
const ENROLLMENT_STATUSES = ['active', 'withdrawn', 'moved'];

function createValidationError(field, message) {
  const error = new Error(message);
  error.isValidationError = true;
  error.field = field;
  return error;
}

function normalizeCourseFilters(query = {}) {
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 120) : '';
  const status = COURSE_STATUSES.includes(String(query.status || '').trim()) ? String(query.status).trim() : '';

  return {
    search,
    status,
  };
}

function normalizeSubjectFilters(query = {}) {
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 120) : '';

  return {
    search,
  };
}

function parseId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function normalizeBooleanFlag(value, fallback = true) {
  if (value === '0' || value === 0 || value === false) {
    return false;
  }

  if (value === '1' || value === 1 || value === true) {
    return true;
  }

  return fallback;
}

function getCourseFormValues(input = {}) {
  const status = COURSE_STATUSES.includes(String(input.status || '').trim()) ? String(input.status).trim() : 'draft';

  return {
    name: typeof input.name === 'string' ? input.name.trim() : '',
    startDate: typeof input.startDate === 'string' ? input.startDate : typeof input.start_date === 'string' ? input.start_date : '',
    endDate: typeof input.endDate === 'string' ? input.endDate : typeof input.end_date === 'string' ? input.end_date : '',
    status,
    basedOnYearId:
      typeof input.basedOnYearId === 'string'
        ? input.basedOnYearId
        : input.based_on_year_id != null
          ? String(input.based_on_year_id)
          : '',
  };
}

function getStageFormValues(input = {}) {
  return {
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    code: typeof input.code === 'string' ? input.code.trim().toUpperCase() : '',
    name: typeof input.name === 'string' ? input.name.trim() : '',
    stageOrder:
      typeof input.stageOrder === 'string'
        ? input.stageOrder
        : input.stage_order != null
          ? String(input.stage_order)
          : '1',
  };
}

function getLevelFormValues(input = {}) {
  return {
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    stageId: typeof input.stageId === 'string' ? input.stageId : input.stage_id != null ? String(input.stage_id) : '',
    code: typeof input.code === 'string' ? input.code.trim().toUpperCase() : '',
    name: typeof input.name === 'string' ? input.name.trim() : '',
    levelOrder:
      typeof input.levelOrder === 'string'
        ? input.levelOrder
        : input.level_order != null
          ? String(input.level_order)
          : '1',
  };
}

function getGroupFormValues(input = {}) {
  const shift = GROUP_SHIFTS.includes(String(input.shift || '').trim()) ? String(input.shift).trim() : 'manana';

  return {
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    levelId: typeof input.levelId === 'string' ? input.levelId : input.level_id != null ? String(input.level_id) : '',
    name: typeof input.name === 'string' ? input.name.trim().toUpperCase() : '',
    capacity:
      typeof input.capacity === 'string'
        ? input.capacity
        : input.capacity != null
          ? String(input.capacity)
          : '30',
    shift,
    isActive: normalizeBooleanFlag(input.isActive ?? input.is_active, true) ? '1' : '0',
  };
}

function getSubjectFormValues(input = {}) {
  const kind = SUBJECT_KINDS.includes(String(input.kind || '').trim()) ? String(input.kind).trim() : 'troncal';

  return {
    code: typeof input.code === 'string' ? input.code.trim().toUpperCase() : '',
    name: typeof input.name === 'string' ? input.name.trim() : '',
    kind,
    weeklyHoursRef:
      typeof input.weeklyHoursRef === 'string'
        ? input.weeklyHoursRef
        : input.weekly_hours_ref != null
          ? String(input.weekly_hours_ref)
          : '2',
    isActive: normalizeBooleanFlag(input.isActive ?? input.is_active, true) ? '1' : '0',
  };
}

function getOfferingFormValues(input = {}) {
  return {
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    levelId: typeof input.levelId === 'string' ? input.levelId : input.level_id != null ? String(input.level_id) : '',
    subjectId: typeof input.subjectId === 'string' ? input.subjectId : input.subject_id != null ? String(input.subject_id) : '',
    weeklyHoursTarget:
      typeof input.weeklyHoursTarget === 'string'
        ? input.weeklyHoursTarget
        : input.weekly_hours_target != null
          ? String(input.weekly_hours_target)
          : '2',
    isOptative: normalizeBooleanFlag(input.isOptative ?? input.is_optative, false) ? '1' : '0',
  };
}

function getGroupSubjectFormValues(input = {}) {
  return {
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    groupId: typeof input.groupId === 'string' ? input.groupId : input.group_id != null ? String(input.group_id) : '',
    subjectId:
      typeof input.subjectId === 'string' ? input.subjectId : input.subject_id != null ? String(input.subject_id) : '',
    weeklyHoursTarget:
      typeof input.weeklyHoursTarget === 'string'
        ? input.weeklyHoursTarget
        : input.weekly_hours_target != null
          ? String(input.weekly_hours_target)
          : '2',
    isOptative: normalizeBooleanFlag(input.isOptative ?? input.is_optative, false) ? '1' : '0',
  };
}

function getTeacherAssignmentFormValues(input = {}) {
  const assignmentRole = ASSIGNMENT_ROLES.includes(String(input.assignmentRole || input.assignment_role || '').trim())
    ? String(input.assignmentRole || input.assignment_role).trim()
    : 'main';

  return {
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    groupSubjectId:
      typeof input.groupSubjectId === 'string'
        ? input.groupSubjectId
        : input.group_subject_id != null
          ? String(input.group_subject_id)
          : '',
    teacherId:
      typeof input.teacherId === 'string' ? input.teacherId : input.teacher_id != null ? String(input.teacher_id) : '',
    assignmentRole,
  };
}

function getTutorshipFormValues(input = {}) {
  return {
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    groupId: typeof input.groupId === 'string' ? input.groupId : input.group_id != null ? String(input.group_id) : '',
    teacherId:
      typeof input.teacherId === 'string' ? input.teacherId : input.teacher_id != null ? String(input.teacher_id) : '',
    fromDate: typeof input.fromDate === 'string' ? input.fromDate : typeof input.from_date === 'string' ? input.from_date : '',
    toDate: typeof input.toDate === 'string' ? input.toDate : typeof input.to_date === 'string' ? input.to_date : '',
    isActive: normalizeBooleanFlag(input.isActive ?? input.is_active, true) ? '1' : '0',
  };
}

function getEnrollmentFormValues(input = {}) {
  const enrollmentStatus = ENROLLMENT_STATUSES.includes(String(input.enrollmentStatus || input.enrollment_status || '').trim())
    ? String(input.enrollmentStatus || input.enrollment_status).trim()
    : 'active';

  return {
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    studentId:
      typeof input.studentId === 'string' ? input.studentId : input.student_id != null ? String(input.student_id) : '',
    groupId: typeof input.groupId === 'string' ? input.groupId : input.group_id != null ? String(input.group_id) : '',
    enrollmentStatus,
    startDate:
      typeof input.startDate === 'string' ? input.startDate : typeof input.start_date === 'string' ? input.start_date : '',
    endDate: typeof input.endDate === 'string' ? input.endDate : typeof input.end_date === 'string' ? input.end_date : '',
  };
}

function resolveSelectedCourse(courses, requestedCourseId) {
  const requestedId = parseId(requestedCourseId);

  if (!courses.length) {
    return null;
  }

  if (requestedId) {
    const selectedByRequest = courses.find((course) => Number(course.id) === requestedId);
    if (selectedByRequest) {
      return selectedByRequest;
    }
  }

  return courses[0];
}

async function getCoursesPageData(query = {}) {
  const filters = normalizeCourseFilters(query);
  const [stats, courses] = await Promise.all([
    academicConfigModel.getAcademicYearStats(),
    academicConfigModel.listAcademicYears({
      search: filters.search,
      status: filters.status || null,
    }),
  ]);

  return {
    filters,
    stats: {
      total: Number(stats.total || 0),
      draftCount: Number(stats.draft_count || 0),
      publishedCount: Number(stats.published_count || 0),
      closedCount: Number(stats.closed_count || 0),
    },
    courses,
  };
}

async function createAcademicYear(data, currentUserId) {
  return academicConfigModel.createAcademicYear({
    name: data.name,
    startDate: data.startDate,
    endDate: data.endDate,
    status: data.status,
    basedOnYearId: data.basedOnYearId ? Number(data.basedOnYearId) : null,
    createdBy: currentUserId,
  });
}

async function getStructurePageData(courseId) {
  const courses = await academicConfigModel.listAcademicYears({});
  const selectedCourse = resolveSelectedCourse(courses, courseId);

  if (!selectedCourse) {
    return {
      courses,
      selectedCourse: null,
      stages: [],
      levels: [],
      groups: [],
      stats: {
        stagesCount: 0,
        levelsCount: 0,
        groupsCount: 0,
      },
    };
  }

  const [stages, levels, groups] = await Promise.all([
    academicConfigModel.listAcademicStagesByYear(selectedCourse.id),
    academicConfigModel.listAcademicLevelsByYear(selectedCourse.id),
    academicConfigModel.listAcademicConfigGroupsByYear(selectedCourse.id),
  ]);

  return {
    courses,
    selectedCourse,
    stages,
    levels,
    groups,
    stats: {
      stagesCount: stages.length,
      levelsCount: levels.length,
      groupsCount: groups.length,
    },
  };
}

async function createStage(data) {
  const academicYearId = Number(data.academicYearId);
  const academicYear = await academicConfigModel.findAcademicYearById(academicYearId);

  if (!academicYear) {
    throw createValidationError('academicYearId', 'El curso escolar seleccionado no existe.');
  }

  return academicConfigModel.createAcademicStage({
    academicYearId,
    code: data.code,
    name: data.name,
    stageOrder: Number(data.stageOrder),
  });
}

async function createLevel(data) {
  const academicYearId = Number(data.academicYearId);
  const stageId = Number(data.stageId);

  const [academicYear, stage] = await Promise.all([
    academicConfigModel.findAcademicYearById(academicYearId),
    academicConfigModel.findAcademicStageById(stageId),
  ]);

  if (!academicYear) {
    throw createValidationError('academicYearId', 'El curso escolar seleccionado no existe.');
  }

  if (!stage || Number(stage.academic_year_id) !== academicYearId) {
    throw createValidationError('stageId', 'La etapa seleccionada no pertenece al curso indicado.');
  }

  return academicConfigModel.createAcademicLevel({
    academicYearId,
    stageId,
    code: data.code,
    name: data.name,
    levelOrder: Number(data.levelOrder),
  });
}

async function createGroup(data) {
  const academicYearId = Number(data.academicYearId);
  const levelId = Number(data.levelId);

  const [academicYear, level] = await Promise.all([
    academicConfigModel.findAcademicYearById(academicYearId),
    academicConfigModel.findAcademicLevelById(levelId),
  ]);

  if (!academicYear) {
    throw createValidationError('academicYearId', 'El curso escolar seleccionado no existe.');
  }

  if (!level || Number(level.academic_year_id) !== academicYearId) {
    throw createValidationError('levelId', 'El nivel seleccionado no pertenece al curso indicado.');
  }

  return academicConfigModel.createAcademicConfigGroup({
    academicYearId,
    levelId,
    name: data.name,
    capacity: Number(data.capacity),
    shift: data.shift,
    isActive: normalizeBooleanFlag(data.isActive, true),
  });
}

async function getSubjectsPageData(query = {}) {
  const subjectFilters = normalizeSubjectFilters(query);
  const [courses, subjects, subjectStats] = await Promise.all([
    academicConfigModel.listAcademicYears({}),
    academicConfigModel.listAcademicCatalogSubjects({
      search: subjectFilters.search,
      active: null,
    }),
    academicConfigModel.getAcademicCatalogSubjectStats(),
  ]);

  const selectedCourse = resolveSelectedCourse(courses, query.courseId);

  if (!selectedCourse) {
    return {
      courses,
      selectedCourse: null,
      levels: [],
      subjects,
      offerings: [],
      subjectFilters,
      subjectStats: {
        total: Number(subjectStats.total || 0),
        activeCount: Number(subjectStats.active_count || 0),
        optativeCount: Number(subjectStats.optative_count || 0),
      },
    };
  }

  const [levels, offerings] = await Promise.all([
    academicConfigModel.listAcademicLevelsByYear(selectedCourse.id),
    academicConfigModel.listAcademicSubjectOfferingsByYear(selectedCourse.id),
  ]);

  return {
    courses,
    selectedCourse,
    levels,
    subjects,
    offerings,
    subjectFilters,
    subjectStats: {
      total: Number(subjectStats.total || 0),
      activeCount: Number(subjectStats.active_count || 0),
      optativeCount: Number(subjectStats.optative_count || 0),
    },
  };
}

async function createSubject(data) {
  return academicConfigModel.createAcademicCatalogSubject({
    code: data.code,
    name: data.name,
    kind: data.kind,
    weeklyHoursRef: Number(data.weeklyHoursRef),
    isActive: normalizeBooleanFlag(data.isActive, true),
  });
}

async function createSubjectOffering(data) {
  const academicYearId = Number(data.academicYearId);
  const levelId = Number(data.levelId);
  const subjectId = Number(data.subjectId);

  const [academicYear, level, subject] = await Promise.all([
    academicConfigModel.findAcademicYearById(academicYearId),
    academicConfigModel.findAcademicLevelById(levelId),
    academicConfigModel.findAcademicCatalogSubjectById(subjectId),
  ]);

  if (!academicYear) {
    throw createValidationError('academicYearId', 'El curso escolar seleccionado no existe.');
  }

  if (!level || Number(level.academic_year_id) !== academicYearId) {
    throw createValidationError('levelId', 'El nivel seleccionado no pertenece al curso indicado.');
  }

  if (!subject) {
    throw createValidationError('subjectId', 'La asignatura seleccionada no existe.');
  }

  return academicConfigModel.createAcademicSubjectOffering({
    academicYearId,
    levelId,
    subjectId,
    isOptative: normalizeBooleanFlag(data.isOptative, false),
    weeklyHoursTarget: Number(data.weeklyHoursTarget),
  });
}

async function getTeachingPageData(courseId) {
  const courses = await academicConfigModel.listAcademicYears({});
  const selectedCourse = resolveSelectedCourse(courses, courseId);

  if (!selectedCourse) {
    return {
      courses,
      selectedCourse: null,
      groups: [],
      subjects: [],
      teachers: [],
      groupSubjects: [],
      teacherAssignments: [],
      tutorships: [],
      stats: {
        groupSubjectsCount: 0,
        teacherAssignmentsCount: 0,
        tutorshipsCount: 0,
      },
    };
  }

  const [groups, subjects, teachers, groupSubjects, teacherAssignments, tutorships] = await Promise.all([
    academicConfigModel.listAcademicConfigGroupsByYear(selectedCourse.id),
    academicConfigModel.listAcademicCatalogSubjects({ search: '', active: true }),
    academicConfigModel.listTeachers(),
    academicConfigModel.listAcademicGroupSubjectsByYear(selectedCourse.id),
    academicConfigModel.listAcademicTeacherAssignmentsByYear(selectedCourse.id),
    academicConfigModel.listAcademicTutorshipsByYear(selectedCourse.id),
  ]);

  return {
    courses,
    selectedCourse,
    groups,
    subjects,
    teachers,
    groupSubjects,
    teacherAssignments,
    tutorships,
    stats: {
      groupSubjectsCount: groupSubjects.length,
      teacherAssignmentsCount: teacherAssignments.length,
      tutorshipsCount: tutorships.length,
    },
  };
}

async function createGroupSubject(data) {
  const academicYearId = Number(data.academicYearId);
  const groupId = Number(data.groupId);
  const subjectId = Number(data.subjectId);

  const [academicYear, group, subject] = await Promise.all([
    academicConfigModel.findAcademicYearById(academicYearId),
    academicConfigModel.findAcademicGroupById(groupId),
    academicConfigModel.findAcademicCatalogSubjectById(subjectId),
  ]);

  if (!academicYear) {
    throw createValidationError('academicYearId', 'El curso escolar seleccionado no existe.');
  }

  if (!group || Number(group.academic_year_id) !== academicYearId) {
    throw createValidationError('groupId', 'El grupo seleccionado no pertenece al curso indicado.');
  }

  if (!subject) {
    throw createValidationError('subjectId', 'La asignatura seleccionada no existe.');
  }

  const offering = await academicConfigModel.findAcademicSubjectOfferingByYearLevelSubject(
    academicYearId,
    Number(group.level_id),
    subjectId
  );

  if (!offering) {
    throw createValidationError(
      'subjectId',
      'La asignatura no esta ofertada para el nivel del grupo en el curso seleccionado.'
    );
  }

  const existingGroupSubject = await academicConfigModel.findAcademicGroupSubjectByYearGroupSubject(
    academicYearId,
    groupId,
    subjectId
  );

  if (existingGroupSubject) {
    throw createValidationError('subjectId', 'Esa asignatura ya esta registrada para el grupo en este curso.');
  }

  return academicConfigModel.createAcademicGroupSubject({
    academicYearId,
    groupId,
    subjectId,
    isOptative: normalizeBooleanFlag(data.isOptative, Boolean(offering.is_optative)),
    weeklyHoursTarget: Number(data.weeklyHoursTarget),
  });
}

async function createTeacherAssignment(data) {
  const academicYearId = Number(data.academicYearId);
  const groupSubjectId = Number(data.groupSubjectId);
  const teacherId = Number(data.teacherId);
  const assignmentRole = ASSIGNMENT_ROLES.includes(String(data.assignmentRole || '').trim())
    ? String(data.assignmentRole).trim()
    : 'main';

  const [academicYear, groupSubject, teacher] = await Promise.all([
    academicConfigModel.findAcademicYearById(academicYearId),
    academicConfigModel.findAcademicGroupSubjectById(groupSubjectId),
    academicConfigModel.findTeacherById(teacherId),
  ]);

  if (!academicYear) {
    throw createValidationError('academicYearId', 'El curso escolar seleccionado no existe.');
  }

  if (!groupSubject || Number(groupSubject.academic_year_id) !== academicYearId) {
    throw createValidationError('groupSubjectId', 'La combinacion grupo-asignatura no pertenece al curso indicado.');
  }

  if (!teacher || !teacher.is_active) {
    throw createValidationError('teacherId', 'El docente seleccionado no existe o esta inactivo.');
  }

  if (assignmentRole === 'main') {
    const currentMain = await academicConfigModel.findMainTeacherAssignmentByGroupSubject(groupSubjectId);
    if (currentMain) {
      throw createValidationError('assignmentRole', 'Esa combinacion grupo-asignatura ya tiene docente principal.');
    }
  }

  const duplicateAssignment = await academicConfigModel.findAcademicTeacherAssignmentByYearGroupSubjectTeacher(
    academicYearId,
    groupSubjectId,
    teacherId
  );
  if (duplicateAssignment) {
    throw createValidationError('teacherId', 'Ese docente ya esta asignado a la combinacion grupo-asignatura.');
  }

  return academicConfigModel.createAcademicTeacherAssignment({
    academicYearId,
    groupSubjectId,
    teacherId,
    assignmentRole,
  });
}

async function createTutorship(data) {
  const academicYearId = Number(data.academicYearId);
  const groupId = Number(data.groupId);
  const teacherId = Number(data.teacherId);
  const isActive = normalizeBooleanFlag(data.isActive, true);

  const [academicYear, group, teacher] = await Promise.all([
    academicConfigModel.findAcademicYearById(academicYearId),
    academicConfigModel.findAcademicGroupById(groupId),
    academicConfigModel.findTeacherById(teacherId),
  ]);

  if (!academicYear) {
    throw createValidationError('academicYearId', 'El curso escolar seleccionado no existe.');
  }

  if (!group || Number(group.academic_year_id) !== academicYearId) {
    throw createValidationError('groupId', 'El grupo seleccionado no pertenece al curso indicado.');
  }

  if (!teacher || !teacher.is_active) {
    throw createValidationError('teacherId', 'El docente seleccionado no existe o esta inactivo.');
  }

  if (data.toDate && new Date(data.toDate) < new Date(data.fromDate)) {
    throw createValidationError('toDate', 'La fecha de fin no puede ser anterior a la fecha de inicio.');
  }

  if (isActive) {
    const activeTutorship = await academicConfigModel.findActiveTutorshipByYearGroup(academicYearId, groupId);
    if (activeTutorship) {
      throw createValidationError('groupId', 'Ese grupo ya tiene una tutoria activa en este curso.');
    }
  }

  return academicConfigModel.createAcademicTutorship({
    academicYearId,
    groupId,
    teacherId,
    fromDate: data.fromDate,
    toDate: data.toDate || null,
    isActive,
  });
}

async function getEnrollmentsPageData(courseId) {
  const courses = await academicConfigModel.listAcademicYears({});
  const selectedCourse = resolveSelectedCourse(courses, courseId);

  if (!selectedCourse) {
    return {
      courses,
      selectedCourse: null,
      groups: [],
      students: [],
      enrollments: [],
      stats: {
        enrollmentsCount: 0,
        activeEnrollmentsCount: 0,
        studentCount: 0,
      },
    };
  }

  const [groups, students, enrollments] = await Promise.all([
    academicConfigModel.listAcademicConfigGroupsByYear(selectedCourse.id),
    academicConfigModel.listStudents(),
    academicConfigModel.listAcademicStudentEnrollmentsByYear(selectedCourse.id),
  ]);

  const activeEnrollmentsCount = enrollments.filter((row) => row.enrollment_status === 'active').length;

  return {
    courses,
    selectedCourse,
    groups,
    students,
    enrollments,
    stats: {
      enrollmentsCount: enrollments.length,
      activeEnrollmentsCount,
      studentCount: students.length,
    },
  };
}

async function createEnrollment(data) {
  const academicYearId = Number(data.academicYearId);
  const studentId = Number(data.studentId);
  const groupId = Number(data.groupId);
  const enrollmentStatus = ENROLLMENT_STATUSES.includes(String(data.enrollmentStatus || '').trim())
    ? String(data.enrollmentStatus).trim()
    : 'active';

  const [academicYear, student, group] = await Promise.all([
    academicConfigModel.findAcademicYearById(academicYearId),
    academicConfigModel.findStudentById(studentId),
    academicConfigModel.findAcademicGroupById(groupId),
  ]);

  if (!academicYear) {
    throw createValidationError('academicYearId', 'El curso escolar seleccionado no existe.');
  }

  if (!student) {
    throw createValidationError('studentId', 'El alumno seleccionado no existe.');
  }

  if (!group || Number(group.academic_year_id) !== academicYearId) {
    throw createValidationError('groupId', 'El grupo seleccionado no pertenece al curso indicado.');
  }

  if (data.endDate && new Date(data.endDate) < new Date(data.startDate)) {
    throw createValidationError('endDate', 'La fecha de fin no puede ser anterior a la fecha de inicio.');
  }

  const duplicateEnrollment = await academicConfigModel.findActiveEnrollmentByYearStudent(academicYearId, studentId);

  if (enrollmentStatus === 'active') {
    if (duplicateEnrollment) {
      throw createValidationError('studentId', 'El alumno ya tiene una matricula activa en este curso.');
    }

    return academicConfigModel.createAcademicStudentEnrollment({
      academicYearId,
      studentId,
      groupId,
      enrollmentStatus,
      startDate: data.startDate,
      endDate: data.endDate || null,
    });
  }

  if (!duplicateEnrollment) {
    throw createValidationError(
      'enrollmentStatus',
      'No se puede registrar baja o traslado si no existe una matricula activa previa para ese alumno en el curso.'
    );
  }

  if (Number(duplicateEnrollment.group_id) !== groupId) {
    throw createValidationError(
      'groupId',
      'Para registrar baja o traslado debes seleccionar el mismo grupo de la matricula activa del alumno.'
    );
  }

  return academicConfigModel.updateAcademicStudentEnrollmentStatus(duplicateEnrollment.id, {
    enrollmentStatus,
    endDate: data.endDate || data.startDate,
  });
}

module.exports = {
  COURSE_STATUSES,
  SUBJECT_KINDS,
  GROUP_SHIFTS,
  ASSIGNMENT_ROLES,
  ENROLLMENT_STATUSES,
  normalizeCourseFilters,
  normalizeSubjectFilters,
  getCourseFormValues,
  getStageFormValues,
  getLevelFormValues,
  getGroupFormValues,
  getSubjectFormValues,
  getOfferingFormValues,
  getGroupSubjectFormValues,
  getTeacherAssignmentFormValues,
  getTutorshipFormValues,
  getEnrollmentFormValues,
  getCoursesPageData,
  createAcademicYear,
  getStructurePageData,
  createStage,
  createLevel,
  createGroup,
  getSubjectsPageData,
  createSubject,
  createSubjectOffering,
  getTeachingPageData,
  createGroupSubject,
  createTeacherAssignment,
  createTutorship,
  getEnrollmentsPageData,
  createEnrollment,
};
