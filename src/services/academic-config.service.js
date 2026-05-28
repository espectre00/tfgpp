const academicConfigModel = require('../models/academic-config.model');
const academicService = require('./academic.service');

const COURSE_STATUSES = ['draft', 'in_review', 'published', 'closed'];
const SUBJECT_KINDS = ['troncal', 'especifica', 'optativa', 'ambito', 'modulo'];
const GROUP_SHIFTS = ['manana', 'tarde', 'mixto'];
const ASSIGNMENT_ROLES = ['main', 'support'];
const ENROLLMENT_STATUSES = ['active', 'withdrawn', 'moved'];
const CLASSROOM_KINDS = ['general', 'lab', 'informatica', 'taller', 'biblioteca', 'gimnasio', 'otros'];
const TIMETABLE_SESSION_TYPES = ['lectiva', 'desdoble', 'guardia', 'apoyo', 'tutoria'];
const CONFLICT_TYPES = ['teacher_overlap', 'group_overlap', 'missing_assignment'];
const CONFLICT_SEVERITIES = ['blocking', 'warning'];
const CONFLICT_STATUSES = ['open', 'resolved', 'ignored'];
const CHECKPOINT_KEYS = ['structure', 'teaching', 'timetable', 'conflicts'];
const CHECKPOINT_STATUSES = ['ok', 'warning', 'error'];
const TIMETABLE_GRID_DAYS = [1, 2, 3, 4, 5];
const FIXED_TIMETABLE_SLOTS = [
  { startTime: '09:00', endTime: '09:55', isBreak: false },
  { startTime: '09:55', endTime: '10:50', isBreak: false },
  { startTime: '10:50', endTime: '11:45', isBreak: false },
  { startTime: '11:45', endTime: '12:15', isBreak: true, breakLabel: 'Recreo' },
  { startTime: '12:15', endTime: '13:05', isBreak: false },
  { startTime: '13:05', endTime: '14:00', isBreak: false },
  { startTime: '14:00', endTime: '15:05', isBreak: true, breakLabel: 'Comedor' },
  { startTime: '15:05', endTime: '16:05', isBreak: false },
  { startTime: '16:05', endTime: '17:00', isBreak: false },
];
const SCHOOL_DAY_LABELS = {
  1: 'Lunes',
  2: 'Martes',
  3: 'Miercoles',
  4: 'Jueves',
  5: 'Viernes',
  6: 'Sabado',
  7: 'Domingo',
};

const STATUS_TRANSITION_TARGETS = ['draft', 'published', 'closed'];
const ACADEMIC_CONFIG_FLOW_STEPS = [
  {
    key: 'course',
    label: 'Curso',
    shortLabel: '1',
    href: '/admin/config-academica/cursos',
  },
  {
    key: 'structure',
    label: 'Estructura',
    shortLabel: '2',
    href: '/admin/config-academica/estructura',
  },
  {
    key: 'subjects',
    label: 'Asignaturas',
    shortLabel: '3',
    href: '/admin/config-academica/asignaturas',
  },
  {
    key: 'teaching',
    label: 'Docencia',
    shortLabel: '4',
    href: '/admin/config-academica/docencia',
  },
  {
    key: 'timetable',
    label: 'Horarios',
    shortLabel: '5',
    href: '/admin/config-academica/horarios',
  },
  {
    key: 'conflicts',
    label: 'Conflictos',
    shortLabel: '6',
    href: '/admin/config-academica/conflictos',
  },
  {
    key: 'checklist',
    label: 'Checklist',
    shortLabel: '7',
    href: '/admin/config-academica/checklist',
  },
];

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

async function assertAcademicYearExists(academicYearId) {
  const academicYear = await academicConfigModel.findAcademicYearById(academicYearId);

  if (!academicYear) {
    throw createValidationError('academicYearId', 'El curso escolar seleccionado no existe.');
  }

  return academicYear;
}

function ensureAcademicYearEditable(academicYear) {
  if (academicYear.status === 'closed') {
    throw createValidationError('academicYearId', 'El curso está cerrado y no admite cambios de configuración.');
  }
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

function normalizeClassroomFilters(query = {}) {
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 120) : '';

  let active = null;
  const activeRaw = String(query.active || '').trim().toLowerCase();

  if (activeRaw === '1' || activeRaw === 'true') {
    active = true;
  } else if (activeRaw === '0' || activeRaw === 'false') {
    active = false;
  }

  return {
    search,
    active,
  };
}

function normalizeConflictFilters(query = {}) {
  const status = CONFLICT_STATUSES.includes(String(query.status || '').trim()) ? String(query.status).trim() : '';
  const severity = CONFLICT_SEVERITIES.includes(String(query.severity || '').trim()) ? String(query.severity).trim() : '';
  const conflictType = CONFLICT_TYPES.includes(String(query.conflictType || '').trim())
    ? String(query.conflictType).trim()
    : '';

  return {
    status,
    severity,
    conflictType,
  };
}

function filterVisiblePlanningConflicts(conflicts = []) {
  return conflicts.filter((conflict) => CONFLICT_TYPES.includes(String(conflict.conflict_type || '').trim()));
}

function getTimeSlotFormValues(input = {}) {
  return {
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    label: typeof input.label === 'string' ? input.label.trim() : '',
    slotOrder:
      typeof input.slotOrder === 'string'
        ? input.slotOrder
        : input.slot_order != null
          ? String(input.slot_order)
          : '1',
    startTime:
      typeof input.startTime === 'string'
        ? input.startTime
        : typeof input.start_time === 'string'
          ? input.start_time
          : '',
    endTime:
      typeof input.endTime === 'string'
        ? input.endTime
        : typeof input.end_time === 'string'
          ? input.end_time
          : '',
    isBreak: normalizeBooleanFlag(input.isBreak ?? input.is_break, false) ? '1' : '0',
  };
}

function getClassroomFormValues(input = {}) {
  const kind = CLASSROOM_KINDS.includes(String(input.kind || '').trim()) ? String(input.kind).trim() : 'general';

  return {
    code: typeof input.code === 'string' ? input.code.trim().toUpperCase() : '',
    name: typeof input.name === 'string' ? input.name.trim() : '',
    kind,
    capacity:
      typeof input.capacity === 'string'
        ? input.capacity
        : input.capacity != null
          ? String(input.capacity)
          : '30',
    isActive: normalizeBooleanFlag(input.isActive ?? input.is_active, true) ? '1' : '0',
  };
}

function getTimetableSessionFormValues(input = {}) {
  const sessionType = TIMETABLE_SESSION_TYPES.includes(String(input.sessionType || input.session_type || '').trim())
    ? String(input.sessionType || input.session_type).trim()
    : 'lectiva';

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
    teacherAssignmentId:
      typeof input.teacherAssignmentId === 'string'
        ? input.teacherAssignmentId
        : input.teacher_assignment_id != null
          ? String(input.teacher_assignment_id)
          : '',
    dayOfWeek:
      typeof input.dayOfWeek === 'string'
        ? input.dayOfWeek
        : input.day_of_week != null
          ? String(input.day_of_week)
          : '1',
    timeSlotId:
      typeof input.timeSlotId === 'string'
        ? input.timeSlotId
        : input.time_slot_id != null
          ? String(input.time_slot_id)
          : '',
    classroomId:
      typeof input.classroomId === 'string'
        ? input.classroomId
        : input.classroom_id != null
          ? String(input.classroom_id)
          : '',
    sessionType,
    notes: typeof input.notes === 'string' ? input.notes.trim().slice(0, 600) : '',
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

function appendCourseIdToUrl(baseUrl, selectedCourse) {
  if (!selectedCourse || !selectedCourse.id) {
    return baseUrl;
  }

  const separator = baseUrl.includes('?') ? '&' : '?';
  return `${baseUrl}${separator}courseId=${selectedCourse.id}`;
}

function formatCourseStatusLabel(status) {
  if (status === 'published') {
    return 'Publicado';
  }

  if (status === 'closed') {
    return 'Cerrado';
  }

  if (status === 'in_review') {
    return 'En revisión';
  }

  return 'Borrador';
}

async function getAcademicConfigFlow(currentStepKey, selectedCourse) {
  const normalizedCurrentStepKey =
    typeof currentStepKey === 'string' && currentStepKey.trim() ? String(currentStepKey).trim() : 'home';

  if (!selectedCourse) {
    const steps = ACADEMIC_CONFIG_FLOW_STEPS.map((step, index) => ({
      ...step,
      href: step.href,
      status: index === 0 ? 'pending' : 'blocked',
      isCurrent: normalizedCurrentStepKey === step.key,
      isCompleted: false,
      isBlocked: index !== 0,
    }));

    return {
      currentStepKey: normalizedCurrentStepKey,
      selectedCourse: null,
      selectedCourseLabel: 'Ningún curso seleccionado',
      selectedCourseStatusLabel: 'Pendiente',
      completedStepsCount: 0,
      totalSteps: ACADEMIC_CONFIG_FLOW_STEPS.length,
      summaryLabel: 'Selecciona o crea un curso para iniciar el flujo.',
      steps,
      nextStep: steps[0] || null,
      homeUrl: '/admin/config-academica',
      onboardingEnabled: false,
    };
  }

  const [stages, levels, groups, offerings, groupSubjects, teacherAssignments, enrollments, timeSlots, sessions, conflicts] =
    await Promise.all([
      academicConfigModel.listAcademicStagesByYear(selectedCourse.id),
      academicConfigModel.listAcademicLevelsByYear(selectedCourse.id),
      academicConfigModel.listAcademicConfigGroupsByYear(selectedCourse.id),
      academicConfigModel.listAcademicSubjectOfferingsByYear(selectedCourse.id),
      academicConfigModel.listAcademicGroupSubjectsByYear(selectedCourse.id),
      academicConfigModel.listAcademicTeacherAssignmentsByYear(selectedCourse.id),
      academicConfigModel.listAcademicStudentEnrollmentsByYear(selectedCourse.id),
      academicConfigModel.listAcademicTimeSlotsByYear(selectedCourse.id),
      academicConfigModel.listAcademicTimetableSessionsByYear(selectedCourse.id),
      academicConfigModel.listAcademicPlanningConflictsByYear(selectedCourse.id, {
        status: 'open',
        severity: 'blocking',
        conflictType: null,
      }),
    ]);
  const visibleConflicts = filterVisiblePlanningConflicts(conflicts);

  const completionMap = {
    course: true,
    structure: Boolean(stages.length && levels.length && groups.length),
    subjects: Boolean(offerings.length),
    teaching: Boolean(groupSubjects.length && teacherAssignments.length),
    enrollments: Boolean(enrollments.filter((item) => item.enrollment_status === 'active').length),
    timetable: Boolean(timeSlots.length && sessions.length),
    conflicts: Boolean(sessions.length) && visibleConflicts.length === 0,
    checklist: ['published', 'closed'].includes(String(selectedCourse.status || '').trim()),
  };

  let previousStepsCompleted = true;
  const steps = ACADEMIC_CONFIG_FLOW_STEPS.map((step) => {
    const isCompleted = Boolean(completionMap[step.key]);
    const isCurrent = normalizedCurrentStepKey === step.key;
    const isBlocked = !previousStepsCompleted && !isCompleted;
    let status = 'pending';

    if (isCompleted) {
      status = 'completed';
    } else if (isCurrent) {
      status = 'current';
    } else if (isBlocked) {
      status = 'blocked';
    }

    previousStepsCompleted = previousStepsCompleted && isCompleted;

    return {
      ...step,
      href: appendCourseIdToUrl(step.href, selectedCourse),
      status,
      isCurrent,
      isCompleted,
      isBlocked,
    };
  });

  const completedStepsCount = steps.filter((step) => step.isCompleted).length;
  const nextStep = steps.find((step) => !step.isCompleted) || steps[steps.length - 1] || null;

  return {
    currentStepKey: normalizedCurrentStepKey,
    selectedCourse,
    selectedCourseLabel: selectedCourse.name,
    selectedCourseStatusLabel: formatCourseStatusLabel(selectedCourse.status),
    completedStepsCount,
    totalSteps: ACADEMIC_CONFIG_FLOW_STEPS.length,
    summaryLabel: nextStep && !nextStep.isCompleted ? `Siguiente paso recomendado: ${nextStep.label}.` : 'Curso listo para revisar o publicar.',
    steps,
    nextStep,
    homeUrl: appendCourseIdToUrl('/admin/config-academica', selectedCourse),
    onboardingEnabled: false,
  };
}

function getTimetableGridCellFormValues(input = {}) {
  const sessionType = TIMETABLE_SESSION_TYPES.includes(String(input.sessionType || input.session_type || '').trim())
    ? String(input.sessionType || input.session_type).trim()
    : 'lectiva';

  return {
    academicYearId:
      typeof input.academicYearId === 'string'
        ? input.academicYearId
        : input.academic_year_id != null
          ? String(input.academic_year_id)
          : '',
    groupId: typeof input.groupId === 'string' ? input.groupId : input.group_id != null ? String(input.group_id) : '',
    dayOfWeek:
      typeof input.dayOfWeek === 'string'
        ? input.dayOfWeek
        : input.day_of_week != null
          ? String(input.day_of_week)
          : '1',
    timeSlotId:
      typeof input.timeSlotId === 'string'
        ? input.timeSlotId
        : input.time_slot_id != null
          ? String(input.time_slot_id)
          : '',
    groupSubjectId:
      typeof input.groupSubjectId === 'string'
        ? input.groupSubjectId
        : input.group_subject_id != null
          ? String(input.group_subject_id)
          : '',
    teacherAssignmentId:
      typeof input.teacherAssignmentId === 'string'
        ? input.teacherAssignmentId
        : input.teacher_assignment_id != null
          ? String(input.teacher_assignment_id)
          : '',
    classroomId:
      typeof input.classroomId === 'string'
        ? input.classroomId
        : input.classroom_id != null
          ? String(input.classroom_id)
          : '',
    sessionType,
    notes: typeof input.notes === 'string' ? input.notes.trim().slice(0, 600) : '',
  };
}

function buildTimetableGridRows(timeSlots = []) {
  const byRange = buildTimeSlotRangeMap(timeSlots);

  return FIXED_TIMETABLE_SLOTS.map((fixedSlot, index) => {
    const key = `${fixedSlot.startTime}-${fixedSlot.endTime}`;
    const slot = byRange.get(key) || null;
    const isBreak = slot ? Boolean(slot.is_break) : Boolean(fixedSlot.isBreak);

    return {
      hour: index + 1,
      label: `${fixedSlot.startTime} - ${fixedSlot.endTime}`,
      breakLabel: fixedSlot.breakLabel || '',
      isBreak,
      timeSlotId: slot ? Number(slot.id) : null,
      hasSlot: Boolean(slot),
      isEditable: Boolean(slot) && !isBreak,
      slot: slot
        ? {
            id: Number(slot.id),
            label: slot.label,
            slotOrder: Number(slot.slot_order),
            startTime: String(slot.start_time).slice(0, 5),
            endTime: String(slot.end_time).slice(0, 5),
            isBreak: Boolean(slot.is_break),
          }
        : null,
    };
  });
}

function buildTimeSlotRangeMap(timeSlots = []) {
  const byRange = new Map();

  for (const slot of timeSlots) {
    const startTime = String(slot.start_time || '').slice(0, 5);
    const endTime = String(slot.end_time || '').slice(0, 5);

    if (!startTime || !endTime) {
      continue;
    }

    const key = `${startTime}-${endTime}`;

    if (!byRange.has(key)) {
      byRange.set(key, slot);
      continue;
    }

    const existing = byRange.get(key);
    if (Number(slot.slot_order) < Number(existing.slot_order)) {
      byRange.set(key, slot);
    }
  }

  return byRange;
}

function getNextAvailableTimeSlotOrder(occupiedOrders, preferredOrder) {
  if (
    Number.isInteger(preferredOrder) &&
    preferredOrder >= 1 &&
    preferredOrder <= 30 &&
    !occupiedOrders.has(preferredOrder)
  ) {
    return preferredOrder;
  }

  for (let slotOrder = 1; slotOrder <= 30; slotOrder += 1) {
    if (!occupiedOrders.has(slotOrder)) {
      return slotOrder;
    }
  }

  throw new Error('No quedan posiciones disponibles para generar las franjas fijas del horario.');
}

function getFixedTimeSlotLabel(slot) {
  return `${slot.startTime}-${slot.endTime}`;
}

async function synchronizeFixedTimetableSlotsForYear(academicYearId, existingSlots = []) {
  const existingByOrder = new Map(
    existingSlots
      .map((slot) => [Number(slot.slot_order), slot])
      .filter(([slotOrder]) => Number.isInteger(slotOrder) && slotOrder > 0)
  );
  let hasChanges = false;

  for (let index = 0; index < FIXED_TIMETABLE_SLOTS.length; index += 1) {
    const fixedSlot = FIXED_TIMETABLE_SLOTS[index];
    const slot = existingByOrder.get(index + 1);

    if (!slot) {
      continue;
    }

    const currentStartTime = String(slot.start_time || '').slice(0, 5);
    const currentEndTime = String(slot.end_time || '').slice(0, 5);
    const currentLabel = String(slot.label || '').trim();
    const nextLabel = currentLabel === `${currentStartTime}-${currentEndTime}` ? getFixedTimeSlotLabel(fixedSlot) : currentLabel;
    const nextIsBreak = Boolean(fixedSlot.isBreak);

    if (
      currentStartTime === fixedSlot.startTime &&
      currentEndTime === fixedSlot.endTime &&
      Boolean(slot.is_break) === nextIsBreak &&
      nextLabel === currentLabel
    ) {
      continue;
    }

    await academicConfigModel.updateAcademicTimeSlot(slot.id, {
      label: nextLabel,
      slotOrder: index + 1,
      startTime: fixedSlot.startTime,
      endTime: fixedSlot.endTime,
      isBreak: nextIsBreak,
    });
    hasChanges = true;
  }

  if (!hasChanges) {
    return existingSlots;
  }

  return academicConfigModel.listAcademicTimeSlotsByYear(academicYearId);
}

function getFixedTimetableSlots(timeSlots = []) {
  const byRange = buildTimeSlotRangeMap(timeSlots);

  return FIXED_TIMETABLE_SLOTS.map((fixedSlot, index) => {
    const key = `${fixedSlot.startTime}-${fixedSlot.endTime}`;
    const slot = byRange.get(key);

    if (!slot) {
      return null;
    }

    return {
      ...slot,
      slot_order: index + 1,
    };
  }).filter(Boolean);
}

function buildTimetableGridData({ rows, groups, sessions, groupSubjects, teacherAssignments }) {
  const groupSubjectsById = new Map(groupSubjects.map((row) => [Number(row.id), row]));
  const assignmentById = new Map(teacherAssignments.map((row) => [Number(row.id), row]));
  const sessionsBySignature = new Map();

  for (const session of sessions) {
    const groupId = Number(session.group_id);
    const dayOfWeek = Number(session.day_of_week);
    const timeSlotId = Number(session.time_slot_id);

    const signature = `${groupId}:${dayOfWeek}:${timeSlotId}`;
    sessionsBySignature.set(signature, session);
  }

  const dayNames = {
    1: 'Lunes',
    2: 'Martes',
    3: 'Miercoles',
    4: 'Jueves',
    5: 'Viernes',
  };

  const columns = TIMETABLE_GRID_DAYS.map((day) => ({
    dayOfWeek: day,
    label: dayNames[day],
  }));

  const matrixRows = rows.map((row) => {
    const cells = columns.map((column) => {
      const cell = {
        dayOfWeek: column.dayOfWeek,
        hasSlot: row.hasSlot,
        timeSlotId: row.timeSlotId,
        groups: [],
      };

      if (!row.hasSlot) {
        return cell;
      }

      for (const group of groups) {
        const groupId = Number(group.id);
        const signature = `${groupId}:${column.dayOfWeek}:${row.timeSlotId}`;
        const session = sessionsBySignature.get(signature) || null;
        const assignment = session && session.teacher_assignment_id
          ? assignmentById.get(Number(session.teacher_assignment_id)) || null
          : null;
        const groupSubject = session ? groupSubjectsById.get(Number(session.group_subject_id)) || null : null;

        cell.groups.push({
          groupId,
          groupName: group.name,
          stageName: group.stage_name,
          levelName: group.level_name,
          hasSession: Boolean(session),
          session: session
            ? {
                id: Number(session.id),
                groupSubjectId: Number(session.group_subject_id),
                teacherAssignmentId: session.teacher_assignment_id ? Number(session.teacher_assignment_id) : null,
                classroomId: session.classroom_id ? Number(session.classroom_id) : null,
                sessionType: session.session_type,
                notes: session.notes || '',
                subjectName: session.subject_name || (groupSubject ? groupSubject.subject_name : ''),
                subjectCode: session.subject_code || (groupSubject ? groupSubject.subject_code : ''),
                teacherName: session.teacher_name || (assignment ? assignment.teacher_name : ''),
                classroomCode: session.classroom_code || '',
              }
            : null,
        });
      }

      return cell;
    });

    return {
      ...row,
      cells,
    };
  });

  return {
    columns,
    rows: matrixRows,
  };
}

function buildTimetableCellSignature(dayOfWeek, timeSlotId) {
  return `${dayOfWeek}:${timeSlotId}`;
}

function getCounterValue(map, key) {
  return Number(map.get(key) || 0);
}

function incrementCounterValue(map, key, amount = 1) {
  map.set(key, getCounterValue(map, key) + amount);
}

function getAutogenerationCandidateSlots(timeSlots = []) {
  return (Array.isArray(timeSlots) ? timeSlots : [])
    .filter((slot) => !normalizeBooleanFlag(slot.is_break ?? slot.isBreak, false))
    .map((slot) => ({
      timeSlotId: Number(slot.id),
      slotOrder: Number(slot.slot_order),
      label: String(slot.label || ''),
    }))
    .filter((slot) => Number.isInteger(slot.timeSlotId) && slot.timeSlotId > 0 && Number.isInteger(slot.slotOrder) && slot.slotOrder > 0)
    .sort((left, right) => left.slotOrder - right.slotOrder);
}

function scoreAutogeneratedCandidate(requirement, candidate, state) {
  const subjectDayKey = `${requirement.groupSubjectId}:${candidate.dayOfWeek}`;
  const subjectSlotKey = `${requirement.groupSubjectId}:${candidate.timeSlotId}`;
  const subjectDayCount = getCounterValue(state.subjectDayCount, subjectDayKey);
  const subjectSlotCount = getCounterValue(state.subjectSlotCount, subjectSlotKey);
  const dayLoad = getCounterValue(state.groupDayLoad, candidate.dayOfWeek);
  const occupiedOrdersForSubjectDay = state.subjectDaySlotOrders.get(subjectDayKey) || new Set();
  const hasAdjacentPlacement =
    occupiedOrdersForSubjectDay.has(candidate.slotOrder - 1) || occupiedOrdersForSubjectDay.has(candidate.slotOrder + 1);

  let score = 200;

  if (subjectDayCount === 0) {
    score += 120;
  } else {
    score -= subjectDayCount * 55;
  }

  score -= dayLoad * 15;
  score -= subjectSlotCount * 10;

  if (hasAdjacentPlacement) {
    score -= 90;
  }

  score += Math.random() * 5;

  return score;
}

function buildAutogenerationCandidates(requirement, state) {
  const candidates = [];

  for (const dayOfWeek of TIMETABLE_GRID_DAYS) {
    for (const slot of state.candidateSlots) {
      const cellSignature = buildTimetableCellSignature(dayOfWeek, slot.timeSlotId);

      if (state.occupiedGroupCells.has(cellSignature)) {
        continue;
      }

      if (state.occupiedTeacherCells.has(`${requirement.teacherId}:${cellSignature}`)) {
        continue;
      }

      candidates.push({
        dayOfWeek,
        timeSlotId: slot.timeSlotId,
        slotOrder: slot.slotOrder,
        score: scoreAutogeneratedCandidate(requirement, { dayOfWeek, ...slot }, state),
      });
    }
  }

  return candidates.sort((left, right) => right.score - left.score);
}

function pickRandomTopCandidate(candidates = [], limit = 4) {
  if (!Array.isArray(candidates) || !candidates.length) {
    return null;
  }

  const pool = candidates.slice(0, Math.max(1, Math.min(limit, candidates.length)));
  return pool[Math.floor(Math.random() * pool.length)] || null;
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
  const selectedCourse = resolveSelectedCourse(courses, query.courseId);

  return {
    filters,
    selectedCourse,
    stats: {
      total: Number(stats.total || 0),
      draftCount: Number(stats.draft_count || 0),
      publishedCount: Number(stats.published_count || 0),
      closedCount: Number(stats.closed_count || 0),
    },
    courses,
  };
}

async function getConfigHomePageData(courseId) {
  const [courses, stats] = await Promise.all([
    academicConfigModel.listAcademicYears({}),
    academicConfigModel.getAcademicYearStats(),
  ]);

  const selectedCourse = resolveSelectedCourse(courses, courseId);

  return {
    courses,
    selectedCourse,
    stats: {
      total: Number(stats.total || 0),
      draftCount: Number(stats.draft_count || 0),
      publishedCount: Number(stats.published_count || 0),
      closedCount: Number(stats.closed_count || 0),
    },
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

async function updateAcademicYear(academicYearId, data) {
  const numericAcademicYearId = Number(academicYearId);
  const academicYear = await assertAcademicYearExists(numericAcademicYearId);

  ensureAcademicYearEditable(academicYear);

  if (data.endDate && new Date(data.endDate) < new Date(data.startDate)) {
    throw createValidationError('endDate', 'La fecha de fin no puede ser anterior a la fecha de inicio.');
  }

  const basedOnYearId = data.basedOnYearId ? Number(data.basedOnYearId) : null;

  if (basedOnYearId && basedOnYearId === numericAcademicYearId) {
    throw createValidationError('basedOnYearId', 'Un curso no puede basarse en si mismo.');
  }

  return academicConfigModel.updateAcademicYear(numericAcademicYearId, {
    name: data.name,
    startDate: data.startDate,
    endDate: data.endDate,
    basedOnYearId,
  });
}

async function deleteAcademicYear(academicYearId, currentUserId) {
  const numericAcademicYearId = Number(academicYearId);
  const academicYear = await assertAcademicYearExists(numericAcademicYearId);

  if (academicYear.status !== 'draft') {
    throw createValidationError('courseId', 'Solo se puede eliminar un curso en estado borrador.');
  }

  const teacherAssignments = await academicConfigModel.listAcademicTeacherAssignmentsByYear(numericAcademicYearId);
  const affectedTeacherIds = [...new Set(
    teacherAssignments
      .map((row) => Number(row.teacher_id))
      .filter((value) => Number.isInteger(value) && value > 0)
  )];

  await academicService.purgeAcademicConfigYearFromAcademicWorkspace(numericAcademicYearId, teacherAssignments);
  const deletionResult = await academicConfigModel.deleteAcademicYear(numericAcademicYearId);

  for (const teacherId of affectedTeacherIds) {
    await academicService.syncAcademicConfigToAcademicWorkspace(teacherId);
  }

  return deletionResult;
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
      groupSubjects: [],
      tutorships: [],
      enrollments: [],
      stats: {
        stagesCount: 0,
        levelsCount: 0,
        groupsCount: 0,
      },
    };
  }

  const [stages, levels, groups, groupSubjects, tutorships, enrollments] = await Promise.all([
    academicConfigModel.listAcademicStagesByYear(selectedCourse.id),
    academicConfigModel.listAcademicLevelsByYear(selectedCourse.id),
    academicConfigModel.listAcademicConfigGroupsByYear(selectedCourse.id),
    academicConfigModel.listAcademicGroupSubjectsByYear(selectedCourse.id),
    academicConfigModel.listAcademicTutorshipsByYear(selectedCourse.id),
    academicConfigModel.listAcademicStudentEnrollmentsByYear(selectedCourse.id, { archiveVisibility: 'todas' }),
  ]);

  return {
    courses,
    selectedCourse,
    stages,
    levels,
    groups,
    groupSubjects,
    tutorships,
    enrollments,
    stats: {
      stagesCount: stages.length,
      levelsCount: levels.length,
      groupsCount: groups.length,
    },
  };
}

async function createStage(data) {
  const academicYearId = Number(data.academicYearId);
  const academicYear = await assertAcademicYearExists(academicYearId);
  ensureAcademicYearEditable(academicYear);

  return academicConfigModel.createAcademicStage({
    academicYearId,
    code: data.code,
    name: data.name,
    stageOrder: Number(data.stageOrder),
  });
}

async function updateStage(data) {
  const academicYearId = Number(data.academicYearId);
  const stageId = Number(data.stageId);

  const [academicYear, stage] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicStageById(stageId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!stage || Number(stage.academic_year_id) !== academicYearId) {
    throw createValidationError('stageId', 'La etapa seleccionada no pertenece al curso indicado.');
  }

  return academicConfigModel.updateAcademicStage(stageId, {
    code: data.code,
    name: data.name,
    stageOrder: Number(data.stageOrder),
  });
}

async function deleteStage(stageId, academicYearId) {
  const numericAcademicYearId = Number(academicYearId);
  const numericStageId = Number(stageId);

  const [academicYear, stage, levels] = await Promise.all([
    assertAcademicYearExists(numericAcademicYearId),
    academicConfigModel.findAcademicStageById(numericStageId),
    academicConfigModel.listAcademicLevelsByYear(numericAcademicYearId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!stage || Number(stage.academic_year_id) !== numericAcademicYearId) {
    throw createValidationError('stageId', 'La etapa seleccionada no pertenece al curso indicado.');
  }

  const dependentLevelsCount = levels.filter((level) => Number(level.stage_id) === numericStageId).length;

  if (dependentLevelsCount) {
    throw createValidationError(
      'stageId',
      `No puedes eliminar la etapa porque todavía contiene ${dependentLevelsCount} nivel(es).`
    );
  }

  await academicConfigModel.deleteAcademicStage(numericStageId);
  return stage;
}

async function createLevel(data) {
  const academicYearId = Number(data.academicYearId);
  const stageId = Number(data.stageId);

  const [academicYear, stage] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicStageById(stageId),
  ]);
  ensureAcademicYearEditable(academicYear);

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

async function updateLevel(data) {
  const academicYearId = Number(data.academicYearId);
  const stageId = Number(data.stageId);
  const levelId = Number(data.levelId);

  const [academicYear, stage, level] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicStageById(stageId),
    academicConfigModel.findAcademicLevelById(levelId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!stage || Number(stage.academic_year_id) !== academicYearId) {
    throw createValidationError('stageId', 'La etapa seleccionada no pertenece al curso indicado.');
  }

  if (!level || Number(level.academic_year_id) !== academicYearId) {
    throw createValidationError('levelId', 'El nivel seleccionado no pertenece al curso indicado.');
  }

  return academicConfigModel.updateAcademicLevel(levelId, {
    stageId,
    code: data.code,
    name: data.name,
    levelOrder: Number(data.levelOrder),
  });
}

async function deleteLevel(levelId, academicYearId) {
  const numericAcademicYearId = Number(academicYearId);
  const numericLevelId = Number(levelId);

  const [academicYear, level, groups] = await Promise.all([
    assertAcademicYearExists(numericAcademicYearId),
    academicConfigModel.findAcademicLevelById(numericLevelId),
    academicConfigModel.listAcademicConfigGroupsByYear(numericAcademicYearId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!level || Number(level.academic_year_id) !== numericAcademicYearId) {
    throw createValidationError('levelId', 'El nivel seleccionado no pertenece al curso indicado.');
  }

  const dependentGroupsCount = groups.filter((group) => Number(group.level_id) === numericLevelId).length;

  if (dependentGroupsCount) {
    throw createValidationError(
      'levelId',
      `No puedes eliminar el nivel porque todavía contiene ${dependentGroupsCount} grupo(s).`
    );
  }

  await academicConfigModel.deleteAcademicLevel(numericLevelId);
  return level;
}

async function createGroup(data) {
  const academicYearId = Number(data.academicYearId);
  const levelId = Number(data.levelId);

  const [academicYear, level] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicLevelById(levelId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!level || Number(level.academic_year_id) !== academicYearId) {
    throw createValidationError('levelId', 'El nivel seleccionado no pertenece al curso indicado.');
  }

  const group = await academicConfigModel.createAcademicConfigGroup({
    academicYearId,
    levelId,
    name: data.name,
    capacity: Number(data.capacity),
    shift: data.shift,
    isActive: normalizeBooleanFlag(data.isActive, true),
  });

  const inheritedGroupSubjectsCount = await propagateOfferingsToGroups({
    academicYearId,
    levelId,
    groupIds: [Number(group.id)],
  });

  return {
    group,
    inheritedGroupSubjectsCount,
  };
}

async function updateGroup(data) {
  const academicYearId = Number(data.academicYearId);
  const levelId = Number(data.levelId);
  const groupId = Number(data.groupId);

  const [academicYear, level, group] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicLevelById(levelId),
    academicConfigModel.findAcademicGroupById(groupId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!level || Number(level.academic_year_id) !== academicYearId) {
    throw createValidationError('levelId', 'El nivel seleccionado no pertenece al curso indicado.');
  }

  if (!group || Number(group.academic_year_id) !== academicYearId) {
    throw createValidationError('groupId', 'El grupo seleccionado no pertenece al curso indicado.');
  }

  return academicConfigModel.updateAcademicConfigGroup(groupId, {
    levelId,
    name: data.name,
    capacity: Number(data.capacity),
    shift: data.shift,
    isActive: normalizeBooleanFlag(data.isActive, true),
  });
}

async function deleteGroup(groupId, academicYearId) {
  const numericAcademicYearId = Number(academicYearId);
  const numericGroupId = Number(groupId);

  const [academicYear, group, groupSubjects, tutorships, enrollments] = await Promise.all([
    assertAcademicYearExists(numericAcademicYearId),
    academicConfigModel.findAcademicGroupById(numericGroupId),
    academicConfigModel.listAcademicGroupSubjectsByYear(numericAcademicYearId),
    academicConfigModel.listAcademicTutorshipsByYear(numericAcademicYearId),
    academicConfigModel.listAcademicStudentEnrollmentsByYear(numericAcademicYearId, { archiveVisibility: 'todas' }),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!group || Number(group.academic_year_id) !== numericAcademicYearId) {
    throw createValidationError('groupId', 'El grupo seleccionado no pertenece al curso indicado.');
  }

  const dependentGroupSubjectsCount = groupSubjects.filter((row) => Number(row.group_id) === numericGroupId).length;
  const dependentTutorshipsCount = tutorships.filter((row) => Number(row.group_id) === numericGroupId).length;
  const dependentEnrollmentsCount = enrollments.filter((row) => Number(row.group_id) === numericGroupId).length;

  if (dependentGroupSubjectsCount || dependentTutorshipsCount || dependentEnrollmentsCount) {
    const dependencyCopy = [
      dependentGroupSubjectsCount ? `${dependentGroupSubjectsCount} combinación(es) grupo-asignatura` : '',
      dependentTutorshipsCount ? `${dependentTutorshipsCount} tutoría(s)` : '',
      dependentEnrollmentsCount ? `${dependentEnrollmentsCount} matrícula(s)` : '',
    ].filter(Boolean).join(' y ');

    throw createValidationError(
      'groupId',
      `No puedes eliminar el grupo porque sigue en uso por ${dependencyCopy}.`
    );
  }

  await academicConfigModel.deleteAcademicConfigGroup(numericGroupId);
  return group;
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

async function updateSubject(data) {
  const subjectId = Number(data.subjectId);
  const subject = await academicConfigModel.findAcademicCatalogSubjectById(subjectId);

  if (!subject) {
    throw createValidationError('subjectId', 'La asignatura seleccionada no existe.');
  }

  return academicConfigModel.updateAcademicCatalogSubject(subjectId, {
    code: data.code,
    name: data.name,
    kind: data.kind,
    weeklyHoursRef: Number(data.weeklyHoursRef),
    isActive: normalizeBooleanFlag(data.isActive, true),
  });
}

async function deleteSubject(subjectId) {
  const numericSubjectId = Number(subjectId);
  const subject = await academicConfigModel.findAcademicCatalogSubjectById(numericSubjectId);

  if (!subject) {
    throw createValidationError('subjectId', 'La asignatura seleccionada no existe.');
  }

  await academicConfigModel.deleteAcademicCatalogSubject(numericSubjectId);
  return subject;
}

async function createSubjectOffering(data) {
  const academicYearId = Number(data.academicYearId);
  const levelId = Number(data.levelId);
  const subjectId = Number(data.subjectId);

  const [academicYear, level, subject] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicLevelById(levelId),
    academicConfigModel.findAcademicCatalogSubjectById(subjectId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!level || Number(level.academic_year_id) !== academicYearId) {
    throw createValidationError('levelId', 'El nivel seleccionado no pertenece al curso indicado.');
  }

  if (!subject) {
    throw createValidationError('subjectId', 'La asignatura seleccionada no existe.');
  }

  const offering = await academicConfigModel.createAcademicSubjectOffering({
    academicYearId,
    levelId,
    subjectId,
    isOptative: normalizeBooleanFlag(data.isOptative, false),
    weeklyHoursTarget: Number(data.weeklyHoursTarget),
  });

  const propagatedGroupSubjectsCount = await propagateOfferingsToGroups({
    academicYearId,
    levelId,
    subjectId,
  });

  return {
    offering,
    propagatedGroupSubjectsCount,
  };
}

async function updateSubjectOffering(data) {
  const academicYearId = Number(data.academicYearId);
  const levelId = Number(data.levelId);
  const subjectId = Number(data.subjectId);
  const offeringId = Number(data.offeringId);

  const [academicYear, level, subject, offering] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicLevelById(levelId),
    academicConfigModel.findAcademicCatalogSubjectById(subjectId),
    academicConfigModel.findAcademicSubjectOfferingById(offeringId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!offering || Number(offering.academic_year_id) !== academicYearId) {
    throw createValidationError('offeringId', 'La oferta seleccionada no pertenece al curso indicado.');
  }

  if (!level || Number(level.academic_year_id) !== academicYearId) {
    throw createValidationError('levelId', 'El nivel seleccionado no pertenece al curso indicado.');
  }

  if (!subject) {
    throw createValidationError('subjectId', 'La asignatura seleccionada no existe.');
  }

  return academicConfigModel.updateAcademicSubjectOffering(offeringId, {
    levelId,
    subjectId,
    isOptative: normalizeBooleanFlag(data.isOptative, false),
    weeklyHoursTarget: Number(data.weeklyHoursTarget),
  });
}

async function deleteSubjectOffering(offeringId, academicYearId) {
  const numericOfferingId = Number(offeringId);
  const numericAcademicYearId = Number(academicYearId);

  const [academicYear, offering] = await Promise.all([
    assertAcademicYearExists(numericAcademicYearId),
    academicConfigModel.findAcademicSubjectOfferingById(numericOfferingId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!offering || Number(offering.academic_year_id) !== numericAcademicYearId) {
    throw createValidationError('offeringId', 'La oferta seleccionada no pertenece al curso indicado.');
  }

  await academicConfigModel.deleteAcademicSubjectOffering(numericOfferingId);
  return offering;
}

async function propagateOfferingsToGroups({ academicYearId, levelId, subjectId = null, groupIds = null }) {
  const [groups, offerings] = await Promise.all([
    academicConfigModel.listAcademicConfigGroupsByYear(academicYearId),
    academicConfigModel.listAcademicSubjectOfferingsByYear(academicYearId),
  ]);

  const normalizedLevelId = Number(levelId);
  const normalizedSubjectId = subjectId ? Number(subjectId) : null;
  const normalizedGroupIds = Array.isArray(groupIds)
    ? new Set(groupIds.map((groupId) => Number(groupId)).filter((groupId) => Number.isInteger(groupId) && groupId > 0))
    : null;

  const levelGroups = groups.filter((group) => {
    if (Number(group.level_id) !== normalizedLevelId) {
      return false;
    }

    if (!normalizedGroupIds) {
      return true;
    }

    return normalizedGroupIds.has(Number(group.id));
  });

  const levelOfferings = offerings.filter((offering) => {
    if (Number(offering.level_id) !== normalizedLevelId) {
      return false;
    }

    if (!normalizedSubjectId) {
      return true;
    }

    return Number(offering.subject_id) === normalizedSubjectId;
  });

  if (!levelGroups.length || !levelOfferings.length) {
    return 0;
  }

  let createdCount = 0;

  for (const group of levelGroups) {
    for (const offering of levelOfferings) {
      const exists = await academicConfigModel.findAcademicGroupSubjectByYearGroupSubject(
        academicYearId,
        Number(group.id),
        Number(offering.subject_id)
      );

      if (exists) {
        continue;
      }

      await academicConfigModel.createAcademicGroupSubject({
        academicYearId,
        groupId: Number(group.id),
        subjectId: Number(offering.subject_id),
        weeklyHoursTarget: Number(offering.weekly_hours_target),
        isOptative: Boolean(offering.is_optative),
      });
      createdCount += 1;
    }
  }

  return createdCount;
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
      sessions: [],
      stats: {
        groupSubjectsCount: 0,
        teacherAssignmentsCount: 0,
        tutorshipsCount: 0,
      },
    };
  }

  const [groups, subjects, teachers, groupSubjects, teacherAssignments, tutorships, sessions] = await Promise.all([
    academicConfigModel.listAcademicConfigGroupsByYear(selectedCourse.id),
    academicConfigModel.listAcademicCatalogSubjects({ search: '', active: true }),
    academicConfigModel.listTeachers(),
    academicConfigModel.listAcademicGroupSubjectsByYear(selectedCourse.id),
    academicConfigModel.listAcademicTeacherAssignmentsByYear(selectedCourse.id),
    academicConfigModel.listAcademicTutorshipsByYear(selectedCourse.id),
    academicConfigModel.listAcademicTimetableSessionsByYear(selectedCourse.id),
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
    sessions,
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
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicGroupById(groupId),
    academicConfigModel.findAcademicCatalogSubjectById(subjectId),
  ]);
  ensureAcademicYearEditable(academicYear);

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
      'La asignatura no está ofertada para el nivel del grupo en el curso seleccionado.'
    );
  }

  const existingGroupSubject = await academicConfigModel.findAcademicGroupSubjectByYearGroupSubject(
    academicYearId,
    groupId,
    subjectId
  );

  if (existingGroupSubject) {
    throw createValidationError('subjectId', 'Esa asignatura ya está registrada para el grupo en este curso.');
  }

  return academicConfigModel.createAcademicGroupSubject({
    academicYearId,
    groupId,
    subjectId,
    isOptative: normalizeBooleanFlag(data.isOptative, Boolean(offering.is_optative)),
    weeklyHoursTarget: Number(data.weeklyHoursTarget),
  });
}

async function updateGroupSubject(data) {
  const academicYearId = Number(data.academicYearId);
  const groupId = Number(data.groupId);
  const subjectId = Number(data.subjectId);
  const groupSubjectId = Number(data.groupSubjectId);

  const [academicYear, group, subject, currentGroupSubject] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicGroupById(groupId),
    academicConfigModel.findAcademicCatalogSubjectById(subjectId),
    academicConfigModel.findAcademicGroupSubjectById(groupSubjectId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!currentGroupSubject || Number(currentGroupSubject.academic_year_id) !== academicYearId) {
    throw createValidationError('groupSubjectId', 'La combinación grupo-asignatura no pertenece al curso indicado.');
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
    throw createValidationError('subjectId', 'La asignatura no está ofertada para el nivel del grupo en el curso seleccionado.');
  }

  const existingGroupSubject = await academicConfigModel.findAcademicGroupSubjectByYearGroupSubject(academicYearId, groupId, subjectId);

  if (existingGroupSubject && Number(existingGroupSubject.id) !== groupSubjectId) {
    throw createValidationError('subjectId', 'Esa asignatura ya está registrada para el grupo en este curso.');
  }

  return academicConfigModel.updateAcademicGroupSubject(groupSubjectId, {
    groupId,
    subjectId,
    isOptative: normalizeBooleanFlag(data.isOptative, Boolean(offering.is_optative)),
    weeklyHoursTarget: Number(data.weeklyHoursTarget),
  });
}

async function deleteGroupSubject(groupSubjectId, academicYearId) {
  const numericAcademicYearId = Number(academicYearId);
  const numericGroupSubjectId = Number(groupSubjectId);

  const [academicYear, groupSubject, teacherAssignments, sessions] = await Promise.all([
    assertAcademicYearExists(numericAcademicYearId),
    academicConfigModel.findAcademicGroupSubjectById(numericGroupSubjectId),
    academicConfigModel.listAcademicTeacherAssignmentsByYear(numericAcademicYearId),
    academicConfigModel.listAcademicTimetableSessionsByYear(numericAcademicYearId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!groupSubject || Number(groupSubject.academic_year_id) !== numericAcademicYearId) {
    throw createValidationError('groupSubjectId', 'La combinación grupo-asignatura no pertenece al curso indicado.');
  }

  const dependentAssignmentsCount = teacherAssignments.filter(
    (row) => Number(row.group_subject_id) === numericGroupSubjectId
  ).length;
  const dependentSessionsCount = sessions.filter(
    (row) => Number(row.group_subject_id) === numericGroupSubjectId
  ).length;

  if (dependentAssignmentsCount || dependentSessionsCount) {
    const dependencyCopy = [
      dependentAssignmentsCount ? `${dependentAssignmentsCount} asignación(es) docente(s)` : '',
      dependentSessionsCount ? `${dependentSessionsCount} sesión(es) de horario` : '',
    ].filter(Boolean).join(' y ');

    throw createValidationError(
      'groupSubjectId',
      `No puedes eliminar la combinación grupo-asignatura porque sigue en uso por ${dependencyCopy}.`
    );
  }

  await academicConfigModel.deleteAcademicGroupSubject(numericGroupSubjectId);
  return groupSubject;
}

async function createTeacherAssignment(data) {
  const academicYearId = Number(data.academicYearId);
  const groupSubjectId = Number(data.groupSubjectId);
  const teacherId = Number(data.teacherId);
  const assignmentRole = ASSIGNMENT_ROLES.includes(String(data.assignmentRole || '').trim())
    ? String(data.assignmentRole).trim()
    : 'main';

  const [academicYear, groupSubject, teacher] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicGroupSubjectById(groupSubjectId),
    academicConfigModel.findTeacherById(teacherId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!groupSubject || Number(groupSubject.academic_year_id) !== academicYearId) {
    throw createValidationError('groupSubjectId', 'La combinación grupo-asignatura no pertenece al curso indicado.');
  }

  if (!teacher || !teacher.is_active) {
    throw createValidationError('teacherId', 'El docente seleccionado no existe o está inactivo.');
  }

  if (assignmentRole === 'main') {
    const currentMain = await academicConfigModel.findMainTeacherAssignmentByGroupSubject(groupSubjectId);
    if (currentMain) {
      throw createValidationError('assignmentRole', 'Esa combinación grupo-asignatura ya tiene docente principal.');
    }
  }

  const duplicateAssignment = await academicConfigModel.findAcademicTeacherAssignmentByYearGroupSubjectTeacher(
    academicYearId,
    groupSubjectId,
    teacherId
  );
  if (duplicateAssignment) {
    throw createValidationError('teacherId', 'Ese docente ya está asignado a la combinación grupo-asignatura.');
  }

  return academicConfigModel.createAcademicTeacherAssignment({
    academicYearId,
    groupSubjectId,
    teacherId,
    assignmentRole,
  });
}

async function updateTeacherAssignment(data) {
  const academicYearId = Number(data.academicYearId);
  const groupSubjectId = Number(data.groupSubjectId);
  const teacherId = Number(data.teacherId);
  const teacherAssignmentId = Number(data.teacherAssignmentId);
  const assignmentRole = ASSIGNMENT_ROLES.includes(String(data.assignmentRole || '').trim())
    ? String(data.assignmentRole).trim()
    : 'main';

  const [academicYear, groupSubject, teacher, teacherAssignment] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicGroupSubjectById(groupSubjectId),
    academicConfigModel.findTeacherById(teacherId),
    academicConfigModel.findAcademicTeacherAssignmentById(teacherAssignmentId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!teacherAssignment || Number(teacherAssignment.academic_year_id) !== academicYearId) {
    throw createValidationError('teacherAssignmentId', 'La asignación docente no pertenece al curso indicado.');
  }

  if (!groupSubject || Number(groupSubject.academic_year_id) !== academicYearId) {
    throw createValidationError('groupSubjectId', 'La combinación grupo-asignatura no pertenece al curso indicado.');
  }

  if (!teacher || !teacher.is_active) {
    throw createValidationError('teacherId', 'El docente seleccionado no existe o está inactivo.');
  }

  if (assignmentRole === 'main') {
    const currentMain = await academicConfigModel.findMainTeacherAssignmentByGroupSubject(groupSubjectId);
    if (currentMain && Number(currentMain.id) !== teacherAssignmentId) {
      throw createValidationError('assignmentRole', 'Esa combinación grupo-asignatura ya tiene docente principal.');
    }
  }

  const duplicateAssignment = await academicConfigModel.findAcademicTeacherAssignmentByYearGroupSubjectTeacher(
    academicYearId,
    groupSubjectId,
    teacherId
  );
  if (duplicateAssignment && Number(duplicateAssignment.id) !== teacherAssignmentId) {
    throw createValidationError('teacherId', 'Ese docente ya está asignado a la combinación grupo-asignatura.');
  }

  return academicConfigModel.updateAcademicTeacherAssignment(teacherAssignmentId, {
    groupSubjectId,
    teacherId,
    assignmentRole,
  });
}

async function deleteTeacherAssignment(teacherAssignmentId, academicYearId) {
  const numericAcademicYearId = Number(academicYearId);
  const numericTeacherAssignmentId = Number(teacherAssignmentId);

  const [academicYear, teacherAssignment, sessions] = await Promise.all([
    assertAcademicYearExists(numericAcademicYearId),
    academicConfigModel.findAcademicTeacherAssignmentById(numericTeacherAssignmentId),
    academicConfigModel.listAcademicTimetableSessionsByYear(numericAcademicYearId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!teacherAssignment || Number(teacherAssignment.academic_year_id) !== numericAcademicYearId) {
    throw createValidationError('teacherAssignmentId', 'La asignación docente no pertenece al curso indicado.');
  }

  const dependentSessionsCount = sessions.filter(
    (row) => Number(row.teacher_assignment_id) === numericTeacherAssignmentId
  ).length;

  if (dependentSessionsCount) {
    throw createValidationError(
      'teacherAssignmentId',
      `No puedes eliminar la asignación docente porque sigue usada en ${dependentSessionsCount} sesión(es) de horario.`
    );
  }

  await academicConfigModel.deleteAcademicTeacherAssignment(numericTeacherAssignmentId);
  return teacherAssignment;
}

async function createTutorship(data) {
  const academicYearId = Number(data.academicYearId);
  const groupId = Number(data.groupId);
  const teacherId = Number(data.teacherId);
  const isActive = normalizeBooleanFlag(data.isActive, true);

  const [academicYear, group, teacher] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicGroupById(groupId),
    academicConfigModel.findTeacherById(teacherId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!group || Number(group.academic_year_id) !== academicYearId) {
    throw createValidationError('groupId', 'El grupo seleccionado no pertenece al curso indicado.');
  }

  if (!teacher || !teacher.is_active) {
    throw createValidationError('teacherId', 'El docente seleccionado no existe o está inactivo.');
  }

  if (data.toDate && new Date(data.toDate) < new Date(data.fromDate)) {
    throw createValidationError('toDate', 'La fecha de fin no puede ser anterior a la fecha de inicio.');
  }

  if (isActive) {
    const activeTutorship = await academicConfigModel.findActiveTutorshipByYearGroup(academicYearId, groupId);
    if (activeTutorship) {
      throw createValidationError('groupId', 'Ese grupo ya tiene una tutoría activa en este curso.');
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

async function updateTutorship(data) {
  const academicYearId = Number(data.academicYearId);
  const groupId = Number(data.groupId);
  const teacherId = Number(data.teacherId);
  const tutorshipId = Number(data.tutorshipId);
  const isActive = normalizeBooleanFlag(data.isActive, true);

  const [academicYear, group, teacher, tutorship] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicGroupById(groupId),
    academicConfigModel.findTeacherById(teacherId),
    academicConfigModel.findAcademicTutorshipById(tutorshipId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!tutorship || Number(tutorship.academic_year_id) !== academicYearId) {
    throw createValidationError('tutorshipId', 'La tutoría seleccionada no pertenece al curso indicado.');
  }

  if (!group || Number(group.academic_year_id) !== academicYearId) {
    throw createValidationError('groupId', 'El grupo seleccionado no pertenece al curso indicado.');
  }

  if (!teacher || !teacher.is_active) {
    throw createValidationError('teacherId', 'El docente seleccionado no existe o está inactivo.');
  }

  if (data.toDate && new Date(data.toDate) < new Date(data.fromDate)) {
    throw createValidationError('toDate', 'La fecha de fin no puede ser anterior a la fecha de inicio.');
  }

  if (isActive) {
    const activeTutorship = await academicConfigModel.findActiveTutorshipByYearGroup(academicYearId, groupId);
    if (activeTutorship && Number(activeTutorship.id) !== tutorshipId) {
      throw createValidationError('groupId', 'Ese grupo ya tiene una tutoría activa en este curso.');
    }
  }

  return academicConfigModel.updateAcademicTutorship(tutorshipId, {
    groupId,
    teacherId,
    fromDate: data.fromDate,
    toDate: data.toDate || null,
    isActive,
  });
}

async function deleteTutorship(tutorshipId, academicYearId) {
  const numericAcademicYearId = Number(academicYearId);
  const numericTutorshipId = Number(tutorshipId);

  const [academicYear, tutorship] = await Promise.all([
    assertAcademicYearExists(numericAcademicYearId),
    academicConfigModel.findAcademicTutorshipById(numericTutorshipId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!tutorship || Number(tutorship.academic_year_id) !== numericAcademicYearId) {
    throw createValidationError('tutorshipId', 'La tutoría seleccionada no pertenece al curso indicado.');
  }

  await academicConfigModel.deleteAcademicTutorship(numericTutorshipId);
  return tutorship;
}

async function getEnrollmentsPageData(courseId, filters = {}) {
  const courses = await academicConfigModel.listAcademicYears({});
  const selectedCourse = resolveSelectedCourse(courses, courseId);

  if (!selectedCourse) {
    return {
      courses,
      selectedCourse: null,
      groups: [],
      students: [],
      enrollments: [],
      enrollmentFilters: {
        search: '',
        status: '',
        archiveVisibility: 'operativas',
        groupId: null,
      },
      stats: {
        enrollmentsCount: 0,
        activeEnrollmentsCount: 0,
        studentCount: 0,
      },
    };
  }

  const [groups, students, enrollments] = await Promise.all([
    academicConfigModel.listAcademicConfigGroupsByYear(selectedCourse.id),
    academicConfigModel.listStudents({
      archiveVisibility: filters.archiveVisibility || 'operativas',
    }),
    academicConfigModel.listAcademicStudentEnrollmentsByYear(selectedCourse.id, filters),
  ]);

  const activeEnrollmentsCount = enrollments.filter((row) => row.enrollment_status === 'active').length;

  return {
    courses,
    selectedCourse,
    groups,
    students,
    enrollments,
    enrollmentFilters: {
      search: filters.search || '',
      status: filters.status || '',
      archiveVisibility: filters.archiveVisibility || 'operativas',
      groupId: Number.isInteger(Number(filters.groupId)) ? Number(filters.groupId) : null,
    },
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
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findStudentById(studentId),
    academicConfigModel.findAcademicGroupById(groupId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!student) {
    throw createValidationError('studentId', 'El alumno seleccionado no existe.');
  }

  if (student.is_archived) {
    throw createValidationError('studentId', 'Ficha archivada en modo solo lectura. Reactívala antes de registrar movimientos.');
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
      throw createValidationError('studentId', 'El alumno ya tiene una matrícula activa en este curso.');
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
      'No se puede registrar baja o traslado si no existe una matrícula activa previa para ese alumno en el curso.'
    );
  }

  const activeEnrollmentStartDate = duplicateEnrollment.start_date ? new Date(duplicateEnrollment.start_date) : null;

  if (enrollmentStatus === 'withdrawn' && Number(duplicateEnrollment.group_id) !== groupId) {
    throw createValidationError(
      'groupId',
      'Para registrar baja o traslado debes seleccionar el mismo grupo de la matrícula activa del alumno.'
    );
  }

  if (enrollmentStatus === 'withdrawn') {
    const effectiveEndDate = data.endDate || data.startDate;
    if (activeEnrollmentStartDate && effectiveEndDate && new Date(effectiveEndDate) < activeEnrollmentStartDate) {
      throw createValidationError(
        data.endDate ? 'endDate' : 'startDate',
        'La fecha de baja no puede ser anterior al inicio de la matrícula activa.'
      );
    }
  }

  if (enrollmentStatus === 'moved') {
    if (Number(duplicateEnrollment.group_id) === groupId) {
      throw createValidationError('groupId', 'Para registrar un traslado debes seleccionar un grupo distinto al actual.');
    }

    if (activeEnrollmentStartDate && new Date(data.startDate) < activeEnrollmentStartDate) {
      throw createValidationError('startDate', 'La fecha de traslado no puede ser anterior al inicio de la matrícula activa.');
    }

    return academicConfigModel.transferAcademicStudentEnrollment({
      academicYearId,
      studentId,
      fromEnrollmentId: duplicateEnrollment.id,
      toGroupId: groupId,
      startDate: data.startDate,
      previousEndDate: data.startDate,
    });
  }

  return academicConfigModel.updateAcademicStudentEnrollmentStatus(duplicateEnrollment.id, {
    enrollmentStatus,
    endDate: data.endDate || data.startDate,
  });
}

async function getTimetablePageData(query = {}) {
  const courses = await academicConfigModel.listAcademicYears({});
  const selectedCourse = resolveSelectedCourse(courses, query.courseId);
  const classroomFilters = normalizeClassroomFilters(query);
  const selectedGroupId = parseId(query.groupId);

  if (!selectedCourse) {
    return {
      courses,
      selectedCourse: null,
      classroomFilters,
      groups: [],
      selectedGroup: null,
      timeSlots: [],
      classrooms: [],
      groupSubjects: [],
      teacherAssignments: [],
      selectedGroupSubjects: [],
      selectedGroupTeacherAssignments: [],
      sessions: [],
      timetableGrid: {
        columns: TIMETABLE_GRID_DAYS.map((day) => ({ dayOfWeek: day, label: SCHOOL_DAY_LABELS[day] || String(day) })),
        rows: buildTimetableGridRows([]).map((row) => ({ ...row, cells: [] })),
      },
      stats: {
        slotsCount: 0,
        groupsCount: 0,
        classroomsCount: 0,
        sessionsCount: 0,
      },
    };
  }

  const timeSlots = await ensureFixedTimetableSlotsForYear(selectedCourse.id);

  const [classrooms, groups, groupSubjects, teacherAssignments, sessions] = await Promise.all([
    academicConfigModel.listAcademicClassrooms(classroomFilters),
    academicConfigModel.listAcademicConfigGroupsByYear(selectedCourse.id),
    academicConfigModel.listAcademicGroupSubjectsByYear(selectedCourse.id),
    academicConfigModel.listAcademicTeacherAssignmentsByYear(selectedCourse.id),
    academicConfigModel.listAcademicTimetableSessionsByYear(selectedCourse.id),
  ]);

  const selectedGroup =
    (selectedGroupId && groups.find((group) => Number(group.id) === Number(selectedGroupId))) || groups[0] || null;
  const selectedGroupNumericId = selectedGroup ? Number(selectedGroup.id) : null;
  const selectedGroupSubjects = selectedGroup
    ? groupSubjects.filter((row) => Number(row.group_id) === selectedGroupNumericId)
    : [];
  const selectedGroupTeacherAssignments = selectedGroup
    ? teacherAssignments.filter((row) => Number(row.group_id) === selectedGroupNumericId)
    : [];
  const selectedGroupSessions = selectedGroup
    ? sessions.filter((row) => Number(row.group_id) === selectedGroupNumericId)
    : [];
  const timetableGridRows = buildTimetableGridRows(timeSlots);
  const timetableGrid = selectedGroup
    ? buildTimetableGridData({
        rows: timetableGridRows,
        groups: [selectedGroup],
        sessions: selectedGroupSessions,
        groupSubjects: selectedGroupSubjects,
        teacherAssignments: selectedGroupTeacherAssignments,
      })
    : {
        columns: TIMETABLE_GRID_DAYS.map((day) => ({ dayOfWeek: day, label: SCHOOL_DAY_LABELS[day] || String(day) })),
        rows: timetableGridRows.map((row) => ({
          ...row,
          cells: TIMETABLE_GRID_DAYS.map((day) => ({
            dayOfWeek: day,
            hasSlot: row.hasSlot,
            timeSlotId: row.timeSlotId,
            groups: [],
          })),
        })),
      };

  return {
    courses,
    selectedCourse,
    classroomFilters,
    groups,
    selectedGroup,
    timeSlots,
    classrooms,
    groupSubjects,
    teacherAssignments,
    selectedGroupSubjects,
    selectedGroupTeacherAssignments,
    sessions,
    timetableGrid,
    stats: {
      slotsCount: timeSlots.length,
      groupsCount: groups.length,
      classroomsCount: classrooms.length,
      sessionsCount: sessions.length,
    },
  };
}

async function ensureFixedTimetableSlotsForYear(academicYearId) {
  const normalizedAcademicYearId = Number(academicYearId);

  if (!Number.isInteger(normalizedAcademicYearId) || normalizedAcademicYearId <= 0) {
    return [];
  }

  const existingSlots = await academicConfigModel.listAcademicTimeSlotsByYear(normalizedAcademicYearId);
  const synchronizedSlots = await synchronizeFixedTimetableSlotsForYear(normalizedAcademicYearId, existingSlots);
  const existingByRange = buildTimeSlotRangeMap(synchronizedSlots);
  const occupiedOrders = new Set(
    synchronizedSlots
      .map((slot) => Number(slot.slot_order))
      .filter((slotOrder) => Number.isInteger(slotOrder) && slotOrder >= 1 && slotOrder <= 30)
  );

  for (let index = 0; index < FIXED_TIMETABLE_SLOTS.length; index += 1) {
    const fixedSlot = FIXED_TIMETABLE_SLOTS[index];
    const key = `${fixedSlot.startTime}-${fixedSlot.endTime}`;

    if (existingByRange.has(key)) {
      continue;
    }

    const slotOrder = getNextAvailableTimeSlotOrder(occupiedOrders, index + 1);

    await academicConfigModel.createAcademicTimeSlot({
      academicYearId: normalizedAcademicYearId,
      label: `${fixedSlot.startTime}-${fixedSlot.endTime}`,
      slotOrder,
      startTime: fixedSlot.startTime,
      endTime: fixedSlot.endTime,
      isBreak: Boolean(fixedSlot.isBreak),
    });

    occupiedOrders.add(slotOrder);
  }

  const refreshedSlots = await academicConfigModel.listAcademicTimeSlotsByYear(normalizedAcademicYearId);
  return getFixedTimetableSlots(refreshedSlots);
}

async function createTimeSlot(data) {
  const academicYearId = Number(data.academicYearId);
  const academicYear = await assertAcademicYearExists(academicYearId);
  ensureAcademicYearEditable(academicYear);

  if (data.endTime <= data.startTime) {
    throw createValidationError('endTime', 'La hora de fin debe ser posterior a la hora de inicio.');
  }

  return academicConfigModel.createAcademicTimeSlot({
    academicYearId,
    label: data.label,
    slotOrder: Number(data.slotOrder),
    startTime: data.startTime,
    endTime: data.endTime,
    isBreak: normalizeBooleanFlag(data.isBreak, false),
  });
}

async function updateTimeSlot(data) {
  const academicYearId = Number(data.academicYearId);
  const timeSlotId = Number(data.timeSlotId);

  const [academicYear, timeSlot] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicTimeSlotById(timeSlotId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!timeSlot || Number(timeSlot.academic_year_id) !== academicYearId) {
    throw createValidationError('timeSlotId', 'La franja horaria seleccionada no pertenece al curso indicado.');
  }

  if (data.endTime <= data.startTime) {
    throw createValidationError('endTime', 'La hora de fin debe ser posterior a la hora de inicio.');
  }

  return academicConfigModel.updateAcademicTimeSlot(timeSlotId, {
    label: data.label,
    slotOrder: Number(data.slotOrder),
    startTime: data.startTime,
    endTime: data.endTime,
    isBreak: normalizeBooleanFlag(data.isBreak, false),
  });
}

async function deleteTimeSlot(timeSlotId, academicYearId) {
  const numericAcademicYearId = Number(academicYearId);
  const numericTimeSlotId = Number(timeSlotId);

  const [academicYear, timeSlot, sessions] = await Promise.all([
    assertAcademicYearExists(numericAcademicYearId),
    academicConfigModel.findAcademicTimeSlotById(numericTimeSlotId),
    academicConfigModel.listAcademicTimetableSessionsByYear(numericAcademicYearId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!timeSlot || Number(timeSlot.academic_year_id) !== numericAcademicYearId) {
    throw createValidationError('timeSlotId', 'La franja horaria seleccionada no pertenece al curso indicado.');
  }

  const dependentSessionsCount = sessions.filter(
    (row) => Number(row.time_slot_id) === numericTimeSlotId
  ).length;

  if (dependentSessionsCount) {
    throw createValidationError(
      'timeSlotId',
      `No puedes eliminar una franja que ya está usada en ${dependentSessionsCount} sesión(es) de horario.`
    );
  }

  await academicConfigModel.deleteAcademicTimeSlot(numericTimeSlotId);
  return timeSlot;
}

async function createClassroom(data) {
  const academicYearId = data.academicYearId ? Number(data.academicYearId) : null;

  if (academicYearId) {
    const academicYear = await assertAcademicYearExists(academicYearId);
    ensureAcademicYearEditable(academicYear);
  }

  return academicConfigModel.createAcademicClassroom({
    code: data.code,
    name: data.name,
    kind: data.kind,
    capacity: Number(data.capacity),
    isActive: normalizeBooleanFlag(data.isActive, true),
  });
}

async function updateClassroom(data) {
  const classroomId = Number(data.classroomId);
  const classroom = await academicConfigModel.findAcademicClassroomById(classroomId);

  if (!classroom) {
    throw createValidationError('classroomId', 'El aula seleccionada no existe.');
  }

  return academicConfigModel.updateAcademicClassroom(classroomId, {
    code: data.code,
    name: data.name,
    kind: data.kind,
    capacity: Number(data.capacity),
    isActive: normalizeBooleanFlag(data.isActive, true),
  });
}

async function deleteClassroom(classroomId, academicYearId = null) {
  const numericClassroomId = Number(classroomId);
  const classroom = await academicConfigModel.findAcademicClassroomById(numericClassroomId);

  if (!classroom) {
    throw createValidationError('classroomId', 'El aula seleccionada no existe.');
  }

  let sessions = [];

  if (academicYearId) {
    sessions = await academicConfigModel.listAcademicTimetableSessionsByYear(Number(academicYearId));
  } else {
    const academicYears = await academicConfigModel.listAcademicYears({});
    const sessionGroups = await Promise.all(
      academicYears.map((year) => academicConfigModel.listAcademicTimetableSessionsByYear(Number(year.id)))
    );
    sessions = sessionGroups.flat();
  }

  const dependentSessionsCount = sessions.filter(
    (row) => Number(row.classroom_id) === numericClassroomId
  ).length;

  if (dependentSessionsCount) {
    throw createValidationError(
      'classroomId',
      `No puedes eliminar un aula que ya está usada en ${dependentSessionsCount} sesión(es) de horario.`
    );
  }

  await academicConfigModel.deleteAcademicClassroom(numericClassroomId);
  return classroom;
}

async function createTimetableSession(data, currentUserId) {
  const academicYearId = Number(data.academicYearId);
  const groupSubjectId = Number(data.groupSubjectId);
  const dayOfWeek = Number(data.dayOfWeek);
  const timeSlotId = Number(data.timeSlotId);
  const teacherAssignmentId = data.teacherAssignmentId ? Number(data.teacherAssignmentId) : null;
  const classroomId = data.classroomId ? Number(data.classroomId) : null;
  const sessionType = TIMETABLE_SESSION_TYPES.includes(String(data.sessionType || '').trim())
    ? String(data.sessionType).trim()
    : 'lectiva';

  const [academicYear, groupSubject, timeSlot, teacherAssignment, classroom] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicGroupSubjectById(groupSubjectId),
    academicConfigModel.findAcademicTimeSlotById(timeSlotId),
    teacherAssignmentId ? academicConfigModel.findAcademicTeacherAssignmentById(teacherAssignmentId) : Promise.resolve(null),
    classroomId ? academicConfigModel.findAcademicClassroomById(classroomId) : Promise.resolve(null),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!groupSubject || Number(groupSubject.academic_year_id) !== academicYearId) {
    throw createValidationError('groupSubjectId', 'La combinación grupo-asignatura no pertenece al curso indicado.');
  }

  if (!timeSlot || Number(timeSlot.academic_year_id) !== academicYearId) {
    throw createValidationError('timeSlotId', 'La franja horaria seleccionada no pertenece al curso indicado.');
  }

  if (teacherAssignment) {
    if (
      Number(teacherAssignment.academic_year_id) !== academicYearId ||
      Number(teacherAssignment.group_subject_id) !== groupSubjectId
    ) {
      throw createValidationError(
        'teacherAssignmentId',
        'La asignación docente seleccionada no corresponde con el grupo-asignatura y curso indicados.'
      );
    }
  }

  if (!teacherAssignment && sessionType === 'lectiva') {
    throw createValidationError('teacherAssignmentId', 'Las sesiones lectivas requieren asignación docente.');
  }

  if (classroomId && (!classroom || !classroom.is_active)) {
    throw createValidationError('classroomId', 'El aula seleccionada no existe o está inactiva.');
  }

  const createdSession = await academicConfigModel.createAcademicTimetableSession({
    academicYearId,
    groupSubjectId,
    teacherAssignmentId,
    dayOfWeek,
    timeSlotId,
    classroomId,
    sessionType,
    notes: data.notes || null,
    createdBy: currentUserId,
  });

  await synchronizeTeachersForAcademicYearAssignments(academicYearId, [teacherAssignmentId]);

  return createdSession;
}

async function autogenerateTimetableForGroup(data, currentUserId) {
  const academicYearId = Number(data.academicYearId);
  const groupId = Number(data.groupId);

  const [academicYear, group, groupSubjects, teacherAssignments, sessions] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicGroupById(groupId),
    academicConfigModel.listAcademicGroupSubjectsByYear(academicYearId),
    academicConfigModel.listAcademicTeacherAssignmentsByYear(academicYearId),
    academicConfigModel.listAcademicTimetableSessionsByYear(academicYearId),
  ]);
  ensureAcademicYearEditable(academicYear);

  if (!group || Number(group.academic_year_id) !== academicYearId) {
    throw createValidationError('groupId', 'El grupo seleccionado no pertenece al curso indicado.');
  }

  const timeSlots = await ensureFixedTimetableSlotsForYear(academicYearId);
  const candidateSlots = getAutogenerationCandidateSlots(timeSlots);

  if (!candidateSlots.length) {
    throw createValidationError('academicYearId', 'No hay franjas disponibles para autogenerar el horario.');
  }

  const groupSubjectsForGroup = groupSubjects.filter((row) => Number(row.group_id) === groupId);

  if (!groupSubjectsForGroup.length) {
    throw createValidationError('groupId', 'El grupo seleccionado no tiene combinaciones grupo-asignatura configuradas.');
  }

  const teacherAssignmentsForGroup = teacherAssignments.filter((row) => Number(row.group_id) === groupId);
  const mainAssignmentsByGroupSubject = new Map();

  for (const assignment of teacherAssignmentsForGroup) {
    if (String(assignment.assignment_role || '').trim() !== 'main') {
      continue;
    }

    const groupSubjectId = Number(assignment.group_subject_id);
    const teacherId = Number(assignment.teacher_id);

    if (!Number.isInteger(groupSubjectId) || groupSubjectId <= 0 || !Number.isInteger(teacherId) || teacherId <= 0) {
      continue;
    }

    if (!mainAssignmentsByGroupSubject.has(groupSubjectId)) {
      mainAssignmentsByGroupSubject.set(groupSubjectId, assignment);
    }
  }

  const groupSessions = sessions.filter((row) => Number(row.group_id) === groupId);
  const occupiedGroupCells = new Set();
  const occupiedTeacherCells = new Set();
  const groupDayLoad = new Map();
  const subjectDayCount = new Map();
  const subjectSlotCount = new Map();
  const subjectDaySlotOrders = new Map();
  const existingLectiveCountByGroupSubject = new Map();

  for (const session of sessions) {
    const dayOfWeek = Number(session.day_of_week);
    const timeSlotId = Number(session.time_slot_id);
    const teacherId = Number(session.teacher_id);

    if (!Number.isInteger(dayOfWeek) || !Number.isInteger(timeSlotId) || dayOfWeek < 1 || dayOfWeek > 5 || timeSlotId <= 0) {
      continue;
    }

    const cellSignature = buildTimetableCellSignature(dayOfWeek, timeSlotId);

    if (Number(session.group_id) === groupId) {
      occupiedGroupCells.add(cellSignature);
      incrementCounterValue(groupDayLoad, dayOfWeek);
    }

    if (Number.isInteger(teacherId) && teacherId > 0) {
      occupiedTeacherCells.add(`${teacherId}:${cellSignature}`);
    }

    if (
      Number(session.group_id) === groupId &&
      String(session.session_type || '').trim() === 'lectiva' &&
      Number.isInteger(Number(session.group_subject_id)) &&
      Number(session.group_subject_id) > 0
    ) {
      const groupSubjectId = Number(session.group_subject_id);
      const subjectDayKey = `${groupSubjectId}:${dayOfWeek}`;
      const subjectSlotKey = `${groupSubjectId}:${timeSlotId}`;
      const subjectSlotOrder = Number(session.time_slot_order);

      incrementCounterValue(existingLectiveCountByGroupSubject, groupSubjectId);
      incrementCounterValue(subjectDayCount, subjectDayKey);
      incrementCounterValue(subjectSlotCount, subjectSlotKey);

      if (Number.isInteger(subjectSlotOrder) && subjectSlotOrder > 0) {
        if (!subjectDaySlotOrders.has(subjectDayKey)) {
          subjectDaySlotOrders.set(subjectDayKey, new Set());
        }

        subjectDaySlotOrders.get(subjectDayKey).add(subjectSlotOrder);
      }
    }
  }

  const requirements = [];
  const missingMainAssignments = [];
  let totalPendingHours = 0;

  for (const row of groupSubjectsForGroup) {
    const groupSubjectId = Number(row.id);
    const weeklyHoursTarget = Number(row.weekly_hours_target);

    if (!Number.isInteger(groupSubjectId) || groupSubjectId <= 0 || !Number.isInteger(weeklyHoursTarget) || weeklyHoursTarget <= 0) {
      continue;
    }

    const alreadyScheduledLectiveHours = getCounterValue(existingLectiveCountByGroupSubject, groupSubjectId);
    const missingHours = Math.max(0, weeklyHoursTarget - alreadyScheduledLectiveHours);

    if (!missingHours) {
      continue;
    }

    totalPendingHours += missingHours;

    const mainAssignment = mainAssignmentsByGroupSubject.get(groupSubjectId) || null;

    if (!mainAssignment) {
      missingMainAssignments.push({
        groupSubjectId,
        subjectCode: row.subject_code || '',
        subjectName: row.subject_name || '',
        missingHours,
      });
      continue;
    }

    requirements.push({
      groupSubjectId,
      subjectCode: row.subject_code || '',
      subjectName: row.subject_name || '',
      teacherAssignmentId: Number(mainAssignment.id),
      teacherId: Number(mainAssignment.teacher_id),
      remainingHours: missingHours,
    });
  }

  if (!totalPendingHours) {
    return {
      groupName: group.name,
      generatedCount: 0,
      totalPendingHours: 0,
      unresolvedCount: 0,
      missingMainHours: 0,
      noSlotHours: 0,
      missingMainAssignments: [],
      noSlotSubjects: [],
      status: 'noop',
    };
  }

  const generationState = {
    candidateSlots,
    occupiedGroupCells,
    occupiedTeacherCells,
    groupDayLoad,
    subjectDayCount,
    subjectSlotCount,
    subjectDaySlotOrders,
  };
  const plannedSessions = [];
  const noSlotSubjects = [];

  while (requirements.length) {
    const bundles = requirements.map((requirement) => ({
      requirement,
      candidates: buildAutogenerationCandidates(requirement, generationState),
    }));

    const blockedBundles = bundles.filter((bundle) => bundle.candidates.length === 0);

    if (blockedBundles.length) {
      for (const blocked of blockedBundles) {
        noSlotSubjects.push({
          groupSubjectId: blocked.requirement.groupSubjectId,
          subjectCode: blocked.requirement.subjectCode,
          subjectName: blocked.requirement.subjectName,
          unplacedHours: blocked.requirement.remainingHours,
        });
      }

      const blockedIds = new Set(blockedBundles.map((bundle) => bundle.requirement.groupSubjectId));
      for (let index = requirements.length - 1; index >= 0; index -= 1) {
        if (blockedIds.has(requirements[index].groupSubjectId)) {
          requirements.splice(index, 1);
        }
      }
      continue;
    }

    bundles.sort((left, right) => {
      if (left.candidates.length !== right.candidates.length) {
        return left.candidates.length - right.candidates.length;
      }

      if (left.requirement.remainingHours !== right.requirement.remainingHours) {
        return right.requirement.remainingHours - left.requirement.remainingHours;
      }

      return String(left.requirement.subjectName).localeCompare(String(right.requirement.subjectName), 'es');
    });

    const current = bundles[0];
    const pickedCandidate = pickRandomTopCandidate(current.candidates);

    if (!pickedCandidate) {
      noSlotSubjects.push({
        groupSubjectId: current.requirement.groupSubjectId,
        subjectCode: current.requirement.subjectCode,
        subjectName: current.requirement.subjectName,
        unplacedHours: current.requirement.remainingHours,
      });

      const blockedIndex = requirements.findIndex((item) => item.groupSubjectId === current.requirement.groupSubjectId);
      if (blockedIndex >= 0) {
        requirements.splice(blockedIndex, 1);
      }
      continue;
    }

    plannedSessions.push({
      academicYearId,
      groupSubjectId: current.requirement.groupSubjectId,
      teacherAssignmentId: current.requirement.teacherAssignmentId,
      dayOfWeek: pickedCandidate.dayOfWeek,
      timeSlotId: pickedCandidate.timeSlotId,
      classroomId: null,
      sessionType: 'lectiva',
      notes: null,
      createdBy: currentUserId,
    });

    const cellSignature = buildTimetableCellSignature(pickedCandidate.dayOfWeek, pickedCandidate.timeSlotId);
    const subjectDayKey = `${current.requirement.groupSubjectId}:${pickedCandidate.dayOfWeek}`;
    const subjectSlotKey = `${current.requirement.groupSubjectId}:${pickedCandidate.timeSlotId}`;

    generationState.occupiedGroupCells.add(cellSignature);
    generationState.occupiedTeacherCells.add(`${current.requirement.teacherId}:${cellSignature}`);
    incrementCounterValue(generationState.groupDayLoad, pickedCandidate.dayOfWeek);
    incrementCounterValue(generationState.subjectDayCount, subjectDayKey);
    incrementCounterValue(generationState.subjectSlotCount, subjectSlotKey);

    if (!generationState.subjectDaySlotOrders.has(subjectDayKey)) {
      generationState.subjectDaySlotOrders.set(subjectDayKey, new Set());
    }
    generationState.subjectDaySlotOrders.get(subjectDayKey).add(pickedCandidate.slotOrder);

    current.requirement.remainingHours -= 1;

    if (current.requirement.remainingHours <= 0) {
      const completedIndex = requirements.findIndex((item) => item.groupSubjectId === current.requirement.groupSubjectId);
      if (completedIndex >= 0) {
        requirements.splice(completedIndex, 1);
      }
    }
  }

  const createdSessions = [];
  const usedTeacherAssignmentIds = [];

  for (const payload of plannedSessions) {
    createdSessions.push(await academicConfigModel.createAcademicTimetableSession(payload));
    usedTeacherAssignmentIds.push(payload.teacherAssignmentId);
  }

  if (usedTeacherAssignmentIds.length) {
    await synchronizeTeachersForAcademicYearAssignments(academicYearId, usedTeacherAssignmentIds);
  }

  const missingMainHours = missingMainAssignments.reduce((sum, item) => sum + Number(item.missingHours || 0), 0);
  const noSlotHours = noSlotSubjects.reduce((sum, item) => sum + Number(item.unplacedHours || 0), 0);
  const unresolvedCount = Math.max(0, totalPendingHours - createdSessions.length);
  const status =
    totalPendingHours === 0
      ? 'noop'
      : unresolvedCount === 0
        ? 'complete'
        : createdSessions.length > 0
          ? 'partial'
          : 'blocked';

  return {
    groupName: group.name,
    generatedCount: createdSessions.length,
    totalPendingHours,
    unresolvedCount,
    missingMainHours,
    noSlotHours,
    missingMainAssignments,
    noSlotSubjects,
    status,
  };
}

async function synchronizeTeachersForAcademicYearAssignments(academicYearId, teacherAssignmentIds = []) {
  const normalizedAcademicYearId = Number(academicYearId);
  if (!Number.isInteger(normalizedAcademicYearId) || normalizedAcademicYearId <= 0) {
    return;
  }

  const uniqueAssignmentIds = [...new Set((teacherAssignmentIds || []).map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0))];

  if (!uniqueAssignmentIds.length) {
    return;
  }

  const teacherIds = new Set();

  for (const assignmentId of uniqueAssignmentIds) {
    const assignment = await academicConfigModel.findAcademicTeacherAssignmentById(assignmentId);

    if (!assignment || Number(assignment.academic_year_id) !== normalizedAcademicYearId) {
      continue;
    }

    const teacherId = Number(assignment.teacher_id);
    if (Number.isInteger(teacherId) && teacherId > 0) {
      teacherIds.add(teacherId);
    }
  }

  for (const teacherId of teacherIds) {
    await academicService.syncAcademicConfigToAcademicWorkspace(teacherId, {
      academicYearId: normalizedAcademicYearId,
    });
  }
}

async function upsertTimetableGridCell(data, currentUserId) {
  const academicYearId = Number(data.academicYearId);
  const groupId = Number(data.groupId);
  const dayOfWeek = Number(data.dayOfWeek);
  const timeSlotId = Number(data.timeSlotId);
  const groupSubjectId = Number(data.groupSubjectId);
  const teacherAssignmentId = data.teacherAssignmentId ? Number(data.teacherAssignmentId) : null;
  const classroomId = data.classroomId ? Number(data.classroomId) : null;
  const sessionType = TIMETABLE_SESSION_TYPES.includes(String(data.sessionType || '').trim())
    ? String(data.sessionType).trim()
    : 'lectiva';

  const [academicYear, group, timeSlot, groupSubject, teacherAssignment, classroom, existingSessions] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicGroupById(groupId),
    academicConfigModel.findAcademicTimeSlotById(timeSlotId),
    academicConfigModel.findAcademicGroupSubjectById(groupSubjectId),
    teacherAssignmentId ? academicConfigModel.findAcademicTeacherAssignmentById(teacherAssignmentId) : Promise.resolve(null),
    classroomId ? academicConfigModel.findAcademicClassroomById(classroomId) : Promise.resolve(null),
    academicConfigModel.listAcademicTimetableSessionsByYearGroupDayTime(academicYearId, groupId, dayOfWeek, timeSlotId),
  ]);
  ensureAcademicYearEditable(academicYear);

  const orderedExistingSessions = Array.isArray(existingSessions)
    ? [...existingSessions].sort((left, right) => Number(left.id) - Number(right.id))
    : [];
  const existingSession = orderedExistingSessions[0] || null;

  if (!group || Number(group.academic_year_id) !== academicYearId) {
    throw createValidationError('groupId', 'El grupo seleccionado no pertenece al curso indicado.');
  }

  if (!timeSlot || Number(timeSlot.academic_year_id) !== academicYearId) {
    throw createValidationError('timeSlotId', 'La franja horaria seleccionada no pertenece al curso indicado.');
  }

  if (!groupSubject || Number(groupSubject.academic_year_id) !== academicYearId || Number(groupSubject.group_id) !== groupId) {
    throw createValidationError('groupSubjectId', 'La combinacion grupo-asignatura no pertenece al grupo y curso indicados.');
  }

  if (teacherAssignment) {
    if (
      Number(teacherAssignment.academic_year_id) !== academicYearId ||
      Number(teacherAssignment.group_subject_id) !== groupSubjectId
    ) {
      throw createValidationError(
        'teacherAssignmentId',
        'La asignación docente seleccionada no corresponde con el grupo-asignatura y curso indicados.'
      );
    }
  }

  if (!teacherAssignment && sessionType === 'lectiva') {
    throw createValidationError('teacherAssignmentId', 'Las sesiones lectivas requieren asignación docente.');
  }

  if (classroomId && (!classroom || !classroom.is_active)) {
    throw createValidationError('classroomId', 'El aula seleccionada no existe o está inactiva.');
  }

  const payload = {
    academicYearId,
    groupSubjectId,
    teacherAssignmentId,
    dayOfWeek,
    timeSlotId,
    classroomId,
    sessionType,
    notes: data.notes || null,
  };

  const previousTeacherAssignmentIds = orderedExistingSessions
    .map((row) => Number(row.teacher_assignment_id))
    .filter((value) => Number.isInteger(value) && value > 0);

  let session = null;
  let action = 'created';

  if (existingSession) {
    session = await academicConfigModel.updateAcademicTimetableSession(Number(existingSession.id), payload);

    if (orderedExistingSessions.length > 1) {
      const staleSessions = orderedExistingSessions.slice(1);

      for (const staleSession of staleSessions) {
        await academicConfigModel.deleteAcademicTimetableSession(Number(staleSession.id));
      }
    }

    action = 'updated';
  } else {
    session = await academicConfigModel.createAcademicTimetableSession({
      ...payload,
      createdBy: currentUserId,
    });
  }

  await synchronizeTeachersForAcademicYearAssignments(academicYearId, [...previousTeacherAssignmentIds, teacherAssignmentId]);

  return {
    action,
    session,
  };
}

async function deleteTimetableGridCell(data) {
  const academicYearId = Number(data.academicYearId);
  const groupId = Number(data.groupId);
  const dayOfWeek = Number(data.dayOfWeek);
  const timeSlotId = Number(data.timeSlotId);

  const [academicYear, group, timeSlot, existingSessions] = await Promise.all([
    assertAcademicYearExists(academicYearId),
    academicConfigModel.findAcademicGroupById(groupId),
    academicConfigModel.findAcademicTimeSlotById(timeSlotId),
    academicConfigModel.listAcademicTimetableSessionsByYearGroupDayTime(academicYearId, groupId, dayOfWeek, timeSlotId),
  ]);
  ensureAcademicYearEditable(academicYear);

  const orderedExistingSessions = Array.isArray(existingSessions)
    ? [...existingSessions].sort((left, right) => Number(left.id) - Number(right.id))
    : [];

  if (!group || Number(group.academic_year_id) !== academicYearId) {
    throw createValidationError('groupId', 'El grupo seleccionado no pertenece al curso indicado.');
  }

  if (!timeSlot || Number(timeSlot.academic_year_id) !== academicYearId) {
    throw createValidationError('timeSlotId', 'La franja horaria seleccionada no pertenece al curso indicado.');
  }

  if (!orderedExistingSessions.length) {
    return {
      deleted: false,
      sessionId: null,
      deletedCount: 0,
    };
  }

  const previousTeacherAssignmentIds = orderedExistingSessions
    .map((row) => Number(row.teacher_assignment_id))
    .filter((value) => Number.isInteger(value) && value > 0);

  for (const session of orderedExistingSessions) {
    await academicConfigModel.deleteAcademicTimetableSession(Number(session.id));
  }

  await synchronizeTeachersForAcademicYearAssignments(academicYearId, previousTeacherAssignmentIds);

  return {
    deleted: true,
    sessionId: Number(orderedExistingSessions[0].id),
    deletedCount: orderedExistingSessions.length,
  };
}

function buildConflictSignature(session) {
  return `${session.day_of_week}:${session.time_slot_id}`;
}

async function detectPlanningConflictsForYear(academicYearId, currentUserId) {
  const course = await assertAcademicYearExists(academicYearId);
  ensureAcademicYearEditable(course);

  const sessions = await academicConfigModel.listAcademicTimetableSessionsByYear(academicYearId);
  await academicConfigModel.deleteOpenAcademicPlanningConflictsByYear(academicYearId);

  let createdCount = 0;

  async function createConflict(payload) {
    await academicConfigModel.createAcademicPlanningConflict({
      academicYearId,
      severity: 'blocking',
      status: 'open',
      resolvedAt: null,
      resolvedBy: null,
      ...payload,
    });
    createdCount += 1;
  }

  const teacherBuckets = new Map();
  const groupBuckets = new Map();

  for (const session of sessions) {
    const signature = buildConflictSignature(session);

    if (session.teacher_id) {
      const teacherKey = `${session.teacher_id}:${signature}`;
      if (!teacherBuckets.has(teacherKey)) {
        teacherBuckets.set(teacherKey, []);
      }
      teacherBuckets.get(teacherKey).push(session);
    }

    const groupKey = `${session.group_id}:${signature}`;
    if (!groupBuckets.has(groupKey)) {
      groupBuckets.set(groupKey, []);
    }
    groupBuckets.get(groupKey).push(session);

    if (!session.teacher_assignment_id && session.session_type === 'lectiva') {
      await createConflict({
        conflictType: 'missing_assignment',
        dayOfWeek: session.day_of_week,
        timeSlotId: session.time_slot_id,
        teacherId: null,
        groupId: session.group_id || null,
        classroomId: session.classroom_id || null,
        sessionId: session.id,
        details: `Sesión ${session.id} sin asignación docente.`,
      });
    }
  }

  for (const bucket of teacherBuckets.values()) {
    if (bucket.length < 2) {
      continue;
    }

    const sessionIds = bucket.map((row) => row.id).join(', ');
    await createConflict({
      conflictType: 'teacher_overlap',
      dayOfWeek: bucket[0].day_of_week,
      timeSlotId: bucket[0].time_slot_id,
      teacherId: bucket[0].teacher_id,
      groupId: null,
      classroomId: null,
      sessionId: bucket[0].id,
      details: `Solape de docente detectado en sesiones ${sessionIds}.`,
    });
  }

  for (const bucket of groupBuckets.values()) {
    if (bucket.length < 2) {
      continue;
    }

    const sessionIds = bucket.map((row) => row.id).join(', ');
    await createConflict({
      conflictType: 'group_overlap',
      dayOfWeek: bucket[0].day_of_week,
      timeSlotId: bucket[0].time_slot_id,
      teacherId: null,
      groupId: bucket[0].group_id,
      classroomId: null,
      sessionId: bucket[0].id,
      details: `Solape de grupo detectado en sesiones ${sessionIds}.`,
    });
  }

  return {
    createdCount,
    processedSessions: sessions.length,
    generatedBy: currentUserId,
  };
}

async function getConflictsPageData(query = {}) {
  const courses = await academicConfigModel.listAcademicYears({});
  const selectedCourse = resolveSelectedCourse(courses, query.courseId);
  const conflictFilters = normalizeConflictFilters(query);

  if (!selectedCourse) {
    return {
      courses,
      selectedCourse: null,
      conflictFilters,
      conflicts: [],
      stats: {
        total: 0,
        openCount: 0,
        blockingOpenCount: 0,
        resolvedCount: 0,
      },
    };
  }

  const conflicts = await academicConfigModel.listAcademicPlanningConflictsByYear(selectedCourse.id, {
    status: conflictFilters.status || null,
    severity: conflictFilters.severity || null,
    conflictType: conflictFilters.conflictType || null,
  });
  const visibleConflicts = filterVisiblePlanningConflicts(conflicts);

  const openCount = visibleConflicts.filter((item) => item.status === 'open').length;
  const blockingOpenCount = visibleConflicts.filter((item) => item.status === 'open' && item.severity === 'blocking').length;
  const resolvedCount = visibleConflicts.filter((item) => item.status === 'resolved').length;

  return {
    courses,
    selectedCourse,
    conflictFilters,
    conflicts: visibleConflicts,
    stats: {
      total: visibleConflicts.length,
      openCount,
      blockingOpenCount,
      resolvedCount,
    },
  };
}

async function updateConflictStatus(data, currentUserId) {
  const conflictId = Number(data.conflictId);
  const status = CONFLICT_STATUSES.includes(String(data.status || '').trim()) ? String(data.status).trim() : 'open';
  const conflict = await academicConfigModel.findAcademicPlanningConflictById(conflictId);

  if (!conflict) {
    throw createValidationError('conflictId', 'El conflicto seleccionado no existe.');
  }

  const academicYear = await assertAcademicYearExists(Number(conflict.academic_year_id));
  ensureAcademicYearEditable(academicYear);

  const resolvedAt = status === 'resolved' ? new Date().toISOString() : null;
  const resolvedBy = status === 'resolved' ? currentUserId : null;

  return academicConfigModel.updateAcademicPlanningConflictStatus(conflictId, {
    status,
    resolvedAt,
    resolvedBy,
  });
}

async function saveAuditEntry(data) {
  return academicConfigModel.createAcademicAuditLogEntry({
    academicYearId: data.academicYearId || null,
    actionKey: data.actionKey,
    entityType: data.entityType,
    entityId: data.entityId || null,
    actorUserId: data.actorUserId || null,
    payloadJson: data.payloadJson ? JSON.stringify(data.payloadJson) : null,
  });
}

function buildCheckpointSummaries(raw) {
  const map = new Map(raw.map((item) => [item.checkpoint_key, item]));

  return CHECKPOINT_KEYS.map((key) => {
    const fallbackLabels = {
      structure: 'Estructura académica',
      teaching: 'Docencia y alumnado',
      timetable: 'Horarios operativos',
      conflicts: 'Conflictos de planificación',
    };

    return (
      map.get(key) || {
        checkpoint_key: key,
        label: fallbackLabels[key],
        status: 'warning',
        details: 'Pendiente de cálculo',
      }
    );
  });
}

function summarizeGlobalCheckpointStatus(checkpoints) {
  if (checkpoints.some((item) => item.status === 'error')) {
    return 'error';
  }

  if (checkpoints.some((item) => item.status === 'warning')) {
    return 'warning';
  }

  return 'ok';
}

async function recalculateChecklistForYear(academicYearId, currentUserId) {
  const academicYear = await assertAcademicYearExists(academicYearId);

  const [stages, levels, groups, offerings, groupSubjects, teacherAssignments, enrollments, sessions, conflicts] =
    await Promise.all([
      academicConfigModel.listAcademicStagesByYear(academicYearId),
      academicConfigModel.listAcademicLevelsByYear(academicYearId),
      academicConfigModel.listAcademicConfigGroupsByYear(academicYearId),
      academicConfigModel.listAcademicSubjectOfferingsByYear(academicYearId),
      academicConfigModel.listAcademicGroupSubjectsByYear(academicYearId),
      academicConfigModel.listAcademicTeacherAssignmentsByYear(academicYearId),
      academicConfigModel.listAcademicStudentEnrollmentsByYear(academicYearId),
      academicConfigModel.listAcademicTimetableSessionsByYear(academicYearId),
      academicConfigModel.listAcademicPlanningConflictsByYear(academicYearId, { status: null, severity: null, conflictType: null }),
    ]);
  const visibleConflicts = filterVisiblePlanningConflicts(conflicts);

  const openBlockingConflicts = visibleConflicts.filter((item) => item.status === 'open' && item.severity === 'blocking').length;
  const activeEnrollments = enrollments.filter((item) => item.enrollment_status === 'active').length;

  const structureCheckpoint = {
    checkpointKey: 'structure',
    label: 'Estructura académica',
    status: stages.length && levels.length && groups.length && offerings.length ? 'ok' : 'error',
    details: `Etapas: ${stages.length}, Niveles: ${levels.length}, Grupos: ${groups.length}, Ofertas: ${offerings.length}`,
  };

  const teachingCheckpoint = {
    checkpointKey: 'teaching',
    label: 'Docencia y alumnado',
    status: groupSubjects.length && teacherAssignments.length && activeEnrollments ? 'ok' : 'warning',
    details: `Grupo-asignaturas: ${groupSubjects.length}, Asignaciones: ${teacherAssignments.length}, Matrículas activas: ${activeEnrollments}`,
  };

  const timetableCheckpoint = {
    checkpointKey: 'timetable',
    label: 'Horarios operativos',
    status: sessions.length ? 'ok' : 'warning',
    details: `Sesiones registradas: ${sessions.length}`,
  };

  const conflictsCheckpoint = {
    checkpointKey: 'conflicts',
    label: 'Conflictos de planificación',
    status: openBlockingConflicts === 0 ? 'ok' : 'error',
    details: `Conflictos bloqueantes abiertos: ${openBlockingConflicts} (Total conflictos: ${conflicts.length})`,
  };

  const checkpoints = [structureCheckpoint, teachingCheckpoint, timetableCheckpoint, conflictsCheckpoint];

  for (const checkpoint of checkpoints) {
    await academicConfigModel.upsertAcademicConfigurationCheckpoint(academicYearId, checkpoint);
  }

  await saveAuditEntry({
    academicYearId,
    actionKey: 'checklist_recalculated',
    entityType: 'academic_year',
    entityId: academicYear.id,
    actorUserId: currentUserId,
    payloadJson: {
      checkpointCount: checkpoints.length,
      globalStatus: summarizeGlobalCheckpointStatus(checkpoints),
    },
  });

  return checkpoints;
}

async function getChecklistPageData(courseId) {
  const courses = await academicConfigModel.listAcademicYears({});
  const selectedCourse = resolveSelectedCourse(courses, courseId);

  if (!selectedCourse) {
    return {
      courses,
      selectedCourse: null,
      checkpoints: [],
      globalStatus: 'warning',
      blockingConflictsOpenCount: 0,
      canPublish: false,
      canClose: false,
      statusHistory: [],
    };
  }

  let checkpoints = await academicConfigModel.listAcademicConfigurationCheckpointsByYear(selectedCourse.id);

  if (!checkpoints.length) {
    await recalculateChecklistForYear(selectedCourse.id, null);
    checkpoints = await academicConfigModel.listAcademicConfigurationCheckpointsByYear(selectedCourse.id);
  }

  const normalizedCheckpoints = buildCheckpointSummaries(checkpoints);
  const globalStatus = summarizeGlobalCheckpointStatus(normalizedCheckpoints);

  const conflicts = await academicConfigModel.listAcademicPlanningConflictsByYear(selectedCourse.id, {
    status: 'open',
    severity: 'blocking',
    conflictType: null,
  });
  const visibleConflicts = filterVisiblePlanningConflicts(conflicts);

  const statusHistory = await academicConfigModel.listAcademicYearStatusHistoryByYear(selectedCourse.id);
  const blockingConflictsOpenCount = visibleConflicts.length;

  const canPublish =
    ['draft', 'in_review'].includes(selectedCourse.status) &&
    globalStatus !== 'error' &&
    blockingConflictsOpenCount === 0;
  const canDraft = selectedCourse.status !== 'draft';
  const canClose = selectedCourse.status === 'published';

  return {
    courses,
    selectedCourse,
    checkpoints: normalizedCheckpoints,
    globalStatus,
    blockingConflictsOpenCount,
    canDraft,
    canPublish,
    canClose,
    statusHistory,
  };
}

async function changeAcademicYearStatus(academicYearId, targetStatus, currentUserId, reason = null) {
  const toStatus = STATUS_TRANSITION_TARGETS.includes(String(targetStatus || '').trim())
    ? String(targetStatus).trim()
    : null;

  if (!toStatus) {
    throw createValidationError('targetStatus', 'El estado destino no es válido.');
  }

  const academicYear = await assertAcademicYearExists(academicYearId);

  if (toStatus === 'draft') {
    if (academicYear.status === 'draft') {
      return academicYear;
    }
  }

  if (toStatus === 'published') {
    if (!['draft', 'in_review'].includes(academicYear.status)) {
      throw createValidationError('academicYearId', 'Solo se puede publicar un curso en borrador o en revisión.');
    }

    const checklist = await getChecklistPageData(academicYearId);

    if (checklist.blockingConflictsOpenCount > 0 || checklist.globalStatus === 'error') {
      throw createValidationError(
        'academicYearId',
        'No se puede publicar el curso porque hay conflictos bloqueantes o checkpoints en error.'
      );
    }
  }

  if (toStatus === 'closed') {
    if (academicYear.status !== 'published') {
      throw createValidationError('academicYearId', 'Solo se puede cerrar un curso que este publicado.');
    }
  }

  if (academicYear.status === toStatus) {
    return academicYear;
  }

  const publishedAt = toStatus === 'published' ? new Date().toISOString() : toStatus === 'draft' ? null : academicYear.published_at || null;

  const updatedYear = await academicConfigModel.updateAcademicYearStatus(academicYearId, {
    status: toStatus,
    publishedAt,
  });

  await academicConfigModel.createAcademicYearStatusHistoryEntry({
    academicYearId,
    fromStatus: academicYear.status,
    toStatus,
    changedBy: currentUserId,
    reason,
  });

  await saveAuditEntry({
    academicYearId,
    actionKey: toStatus === 'published' ? 'course_published' : toStatus === 'closed' ? 'course_closed' : 'course_drafted',
    entityType: 'academic_year',
    entityId: academicYearId,
    actorUserId: currentUserId,
    payloadJson: {
      fromStatus: academicYear.status,
      toStatus,
      reason: reason || null,
    },
  });

  return updatedYear;
}

async function getAuditPageData(courseId) {
  const courses = await academicConfigModel.listAcademicYears({});
  const selectedCourse = resolveSelectedCourse(courses, courseId);

  if (!selectedCourse) {
    return {
      courses,
      selectedCourse: null,
      auditEntries: [],
      stats: {
        total: 0,
        publicationActions: 0,
        checklistActions: 0,
      },
    };
  }

  const auditEntries = await academicConfigModel.listAcademicAuditLogByYear(selectedCourse.id);
  const publicationActions = auditEntries.filter((item) => item.action_key === 'course_published').length;
  const checklistActions = auditEntries.filter((item) => item.action_key === 'checklist_recalculated').length;

  return {
    courses,
    selectedCourse,
    auditEntries,
    stats: {
      total: auditEntries.length,
      publicationActions,
      checklistActions,
    },
  };
}

module.exports = {
  COURSE_STATUSES,
  SUBJECT_KINDS,
  GROUP_SHIFTS,
  ASSIGNMENT_ROLES,
  ENROLLMENT_STATUSES,
  CLASSROOM_KINDS,
  TIMETABLE_SESSION_TYPES,
  CONFLICT_TYPES,
  CONFLICT_SEVERITIES,
  CONFLICT_STATUSES,
  CHECKPOINT_KEYS,
  CHECKPOINT_STATUSES,
  STATUS_TRANSITION_TARGETS,
  SCHOOL_DAY_LABELS,
  normalizeCourseFilters,
  normalizeSubjectFilters,
  normalizeClassroomFilters,
  normalizeConflictFilters,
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
  getTimeSlotFormValues,
  getClassroomFormValues,
  getTimetableSessionFormValues,
  getTimetableGridCellFormValues,
  getAcademicConfigFlow,
  getConfigHomePageData,
  getCoursesPageData,
  createAcademicYear,
  updateAcademicYear,
  deleteAcademicYear,
  getStructurePageData,
  createStage,
  updateStage,
  deleteStage,
  createLevel,
  updateLevel,
  deleteLevel,
  createGroup,
  updateGroup,
  deleteGroup,
  getSubjectsPageData,
  createSubject,
  updateSubject,
  deleteSubject,
  createSubjectOffering,
  updateSubjectOffering,
  deleteSubjectOffering,
  getTeachingPageData,
  createGroupSubject,
  updateGroupSubject,
  deleteGroupSubject,
  createTeacherAssignment,
  updateTeacherAssignment,
  deleteTeacherAssignment,
  createTutorship,
  updateTutorship,
  deleteTutorship,
  getEnrollmentsPageData,
  createEnrollment,
  getTimetablePageData,
  createTimeSlot,
  updateTimeSlot,
  deleteTimeSlot,
  createClassroom,
  updateClassroom,
  deleteClassroom,
  createTimetableSession,
  autogenerateTimetableForGroup,
  upsertTimetableGridCell,
  deleteTimetableGridCell,
  detectPlanningConflictsForYear,
  getConflictsPageData,
  updateConflictStatus,
  recalculateChecklistForYear,
  getChecklistPageData,
  changeAcademicYearStatus,
  getAuditPageData,
};
