const { body, param } = require('express-validator');

const {
  COURSE_STATUSES,
  GROUP_SHIFTS,
  SUBJECT_KINDS,
  ASSIGNMENT_ROLES,
  ENROLLMENT_STATUSES,
  CLASSROOM_KINDS,
  TIMETABLE_SESSION_TYPES,
  CONFLICT_STATUSES,
} = require('../services/academic-config.service');

const positiveId = (field, label) =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`Debes seleccionar ${label}.`)
    .isInt({ min: 1 })
    .withMessage(`El valor de ${label} no es válido.`);

const createAcademicYearValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el nombre del curso escolar.')
    .isLength({ min: 4, max: 80 })
    .withMessage('El nombre del curso debe tener entre 4 y 80 caracteres.'),
  body('startDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de inicio del curso.')
    .isISO8601()
    .withMessage('La fecha de inicio no es válida.'),
  body('endDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de fin del curso.')
    .isISO8601()
    .withMessage('La fecha de fin no es válida.'),
  body('status')
    .trim()
    .isIn(COURSE_STATUSES)
    .withMessage('El estado del curso no es válido.'),
  body('basedOnYearId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('El curso base seleccionado no es válido.'),
];

const courseIdParamValidator = param('courseId')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar un curso escolar válido.')
  .isInt({ min: 1 })
  .withMessage('El curso escolar seleccionado no es válido.');

const updateAcademicYearValidator = [
  courseIdParamValidator,
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el nombre del curso escolar.')
    .isLength({ min: 4, max: 80 })
    .withMessage('El nombre del curso debe tener entre 4 y 80 caracteres.'),
  body('startDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de inicio del curso.')
    .isISO8601()
    .withMessage('La fecha de inicio no es válida.'),
  body('endDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de fin del curso.')
    .isISO8601()
    .withMessage('La fecha de fin no es válida.'),
  body('basedOnYearId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('El curso base seleccionado no es válido.'),
];

const createAcademicStageValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el código de la etapa.')
    .isLength({ min: 2, max: 20 })
    .withMessage('El código de la etapa debe tener entre 2 y 20 caracteres.'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el nombre de la etapa.')
    .isLength({ min: 2, max: 80 })
    .withMessage('El nombre de la etapa debe tener entre 2 y 80 caracteres.'),
  body('stageOrder')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el orden de la etapa.')
    .isInt({ min: 1, max: 50 })
    .withMessage('El orden de la etapa no es válido.'),
];

const stageIdParamValidator = param('stageId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una etapa válida.')
  .isInt({ min: 1 })
  .withMessage('La etapa seleccionada no es válida.');

const levelIdParamValidator = param('levelId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar un nivel válido.')
  .isInt({ min: 1 })
  .withMessage('El nivel seleccionado no es válido.');

const groupIdParamValidator = param('groupId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar un grupo válido.')
  .isInt({ min: 1 })
  .withMessage('El grupo seleccionado no es válido.');

const updateAcademicStageValidator = [stageIdParamValidator, ...createAcademicStageValidator];

const deleteAcademicStageValidator = [stageIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicLevelValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('stageId', 'una etapa'),
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el código del nivel.')
    .isLength({ min: 2, max: 20 })
    .withMessage('El código del nivel debe tener entre 2 y 20 caracteres.'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el nombre del nivel.')
    .isLength({ min: 2, max: 80 })
    .withMessage('El nombre del nivel debe tener entre 2 y 80 caracteres.'),
  body('levelOrder')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el orden del nivel.')
    .isInt({ min: 1, max: 50 })
    .withMessage('El orden del nivel no es válido.'),
];

const updateAcademicLevelValidator = [levelIdParamValidator, ...createAcademicLevelValidator];

const deleteAcademicLevelValidator = [levelIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicGroupValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('levelId', 'un nivel'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el nombre del grupo.')
    .isLength({ min: 1, max: 12 })
    .withMessage('El nombre del grupo debe tener entre 1 y 12 caracteres.'),
  body('capacity')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la capacidad del grupo.')
    .isInt({ min: 1, max: 60 })
    .withMessage('La capacidad del grupo debe estar entre 1 y 60.'),
  body('shift')
    .trim()
    .isIn(GROUP_SHIFTS)
    .withMessage('El turno seleccionado no es válido.'),
  body('isActive')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El estado del grupo no es válido.'),
];

const updateAcademicGroupValidator = [groupIdParamValidator, ...createAcademicGroupValidator];

const deleteAcademicGroupValidator = [groupIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicSubjectValidator = [
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el código de la asignatura.')
    .isLength({ min: 2, max: 30 })
    .withMessage('El código de la asignatura debe tener entre 2 y 30 caracteres.'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el nombre de la asignatura.')
    .isLength({ min: 2, max: 120 })
    .withMessage('El nombre de la asignatura debe tener entre 2 y 120 caracteres.'),
  body('kind')
    .trim()
    .isIn(SUBJECT_KINDS)
    .withMessage('El tipo de asignatura no es válido.'),
  body('weeklyHoursRef')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar las horas semanales de referencia.')
    .isInt({ min: 1, max: 20 })
    .withMessage('Las horas semanales de referencia deben estar entre 1 y 20.'),
  body('isActive')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El estado de la asignatura no es válido.'),
];

const subjectIdParamValidator = param('subjectId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una asignatura válida.')
  .isInt({ min: 1 })
  .withMessage('La asignatura seleccionada no es válida.');

const offeringIdParamValidator = param('offeringId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una oferta válida.')
  .isInt({ min: 1 })
  .withMessage('La oferta seleccionada no es válida.');

const updateAcademicSubjectValidator = [subjectIdParamValidator, ...createAcademicSubjectValidator];

const deleteAcademicSubjectValidator = [subjectIdParamValidator];

const createAcademicSubjectOfferingValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('levelId', 'un nivel'),
  positiveId('subjectId', 'una asignatura'),
  body('weeklyHoursTarget')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar las horas semanales objetivo.')
    .isInt({ min: 1, max: 20 })
    .withMessage('Las horas semanales objetivo deben estar entre 1 y 20.'),
  body('isOptative')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El indicador de optativa no es válido.'),
];

const updateAcademicSubjectOfferingValidator = [offeringIdParamValidator, ...createAcademicSubjectOfferingValidator];

const deleteAcademicSubjectOfferingValidator = [offeringIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicGroupSubjectValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupId', 'un grupo'),
  positiveId('subjectId', 'una asignatura'),
  body('weeklyHoursTarget')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar las horas semanales objetivo.')
    .isInt({ min: 1, max: 20 })
    .withMessage('Las horas semanales objetivo deben estar entre 1 y 20.'),
  body('isOptative')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El indicador de optativa no es válido.'),
];

const groupSubjectIdParamValidator = param('groupSubjectId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una combinación grupo-asignatura válida.')
  .isInt({ min: 1 })
  .withMessage('La combinación grupo-asignatura seleccionada no es válida.');

const updateAcademicGroupSubjectValidator = [groupSubjectIdParamValidator, ...createAcademicGroupSubjectValidator];

const deleteAcademicGroupSubjectValidator = [groupSubjectIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicTeacherAssignmentValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupSubjectId', 'una combinación grupo-asignatura'),
  positiveId('teacherId', 'un docente'),
  body('assignmentRole')
    .trim()
    .isIn(ASSIGNMENT_ROLES)
    .withMessage('El rol de asignación no es válido.'),
];

const teacherAssignmentIdParamValidator = param('teacherAssignmentId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una asignación docente válida.')
  .isInt({ min: 1 })
  .withMessage('La asignación docente seleccionada no es válida.');

const updateAcademicTeacherAssignmentValidator = [teacherAssignmentIdParamValidator, ...createAcademicTeacherAssignmentValidator];

const deleteAcademicTeacherAssignmentValidator = [
  teacherAssignmentIdParamValidator,
  positiveId('academicYearId', 'un curso escolar'),
];

const createAcademicTutorshipValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupId', 'un grupo'),
  positiveId('teacherId', 'un docente'),
  body('fromDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de inicio de tutoría.')
    .isISO8601()
    .withMessage('La fecha de inicio de tutoría no es válida.'),
  body('toDate')
    .optional({ checkFalsy: true })
    .trim()
    .isISO8601()
    .withMessage('La fecha de fin de tutoría no es válida.'),
  body('isActive')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El estado de tutoría no es válido.'),
];

const tutorshipIdParamValidator = param('tutorshipId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una tutoría válida.')
  .isInt({ min: 1 })
  .withMessage('La tutoría seleccionada no es válida.');

const updateAcademicTutorshipValidator = [tutorshipIdParamValidator, ...createAcademicTutorshipValidator];

const deleteAcademicTutorshipValidator = [tutorshipIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicEnrollmentValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('studentId', 'un alumno'),
  positiveId('groupId', 'un grupo'),
  body('enrollmentStatus')
    .trim()
    .isIn(ENROLLMENT_STATUSES)
    .withMessage('El estado de matrícula no es válido.'),
  body('startDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de inicio de matrícula.')
    .isISO8601()
    .withMessage('La fecha de inicio de matrícula no es válida.'),
  body('endDate')
    .optional({ checkFalsy: true })
    .trim()
    .isISO8601()
    .withMessage('La fecha de fin de matrícula no es válida.'),
  body('movementReason')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 200 })
    .withMessage('El motivo administrativo no puede superar 200 caracteres.'),
  body('movementObservations')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Las observaciones del movimiento no pueden superar 2000 caracteres.'),
];

const createAcademicTimeSlotValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  body('label')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la etiqueta de la franja.')
    .isLength({ min: 2, max: 40 })
    .withMessage('La etiqueta de la franja debe tener entre 2 y 40 caracteres.'),
  body('slotOrder')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el orden de la franja.')
    .isInt({ min: 1, max: 30 })
    .withMessage('El orden de la franja debe estar entre 1 y 30.'),
  body('startTime')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la hora de inicio.')
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('La hora de inicio no es válida.'),
  body('endTime')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la hora de fin.')
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('La hora de fin no es válida.'),
  body('isBreak')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El indicador de recreo no es válido.'),
];

const timeSlotIdParamValidator = param('timeSlotId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una franja válida.')
  .isInt({ min: 1 })
  .withMessage('La franja seleccionada no es válida.');

const updateAcademicTimeSlotValidator = [timeSlotIdParamValidator, ...createAcademicTimeSlotValidator];

const deleteAcademicTimeSlotValidator = [timeSlotIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicClassroomValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el código del aula.')
    .isLength({ min: 2, max: 24 })
    .withMessage('El código del aula debe tener entre 2 y 24 caracteres.'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el nombre del aula.')
    .isLength({ min: 2, max: 80 })
    .withMessage('El nombre del aula debe tener entre 2 y 80 caracteres.'),
  body('kind')
    .trim()
    .isIn(CLASSROOM_KINDS)
    .withMessage('El tipo de aula no es válido.'),
  body('capacity')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la capacidad del aula.')
    .isInt({ min: 1, max: 120 })
    .withMessage('La capacidad del aula debe estar entre 1 y 120.'),
  body('isActive')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El estado del aula no es válido.'),
];

const classroomIdParamValidator = param('classroomId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar un aula válida.')
  .isInt({ min: 1 })
  .withMessage('El aula seleccionada no es válida.');

const updateAcademicClassroomValidator = [classroomIdParamValidator, ...createAcademicClassroomValidator];

const deleteAcademicClassroomValidator = [classroomIdParamValidator];

const createAcademicTimetableSessionValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupSubjectId', 'una combinación grupo-asignatura'),
  body('teacherAssignmentId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('La asignación docente no es válida.'),
  body('dayOfWeek')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el día de la semana.')
    .isInt({ min: 1, max: 5 })
    .withMessage('El día de la semana no es válido.'),
  positiveId('timeSlotId', 'una franja horaria'),
  body('classroomId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('El aula seleccionada no es válida.'),
  body('sessionType')
    .trim()
    .isIn(TIMETABLE_SESSION_TYPES)
    .withMessage('El tipo de sesión no es válido.'),
  body('notes')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 600 })
    .withMessage('Las notas no pueden superar los 600 caracteres.'),
];

const upsertAcademicTimetableGridCellValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupId', 'un grupo'),
  body('dayOfWeek')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el día de la semana.')
    .isInt({ min: 1, max: 5 })
    .withMessage('El día de la semana no es válido.'),
  positiveId('timeSlotId', 'una franja horaria'),
  positiveId('groupSubjectId', 'una combinación grupo-asignatura'),
  body('teacherAssignmentId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('La asignación docente no es válida.'),
  body('classroomId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('El aula seleccionada no es válida.'),
  body('sessionType')
    .trim()
    .isIn(TIMETABLE_SESSION_TYPES)
    .withMessage('El tipo de sesión no es válido.'),
  body('notes')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 600 })
    .withMessage('Las notas no pueden superar los 600 caracteres.'),
];

const deleteAcademicTimetableGridCellValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupId', 'un grupo'),
  body('dayOfWeek')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el día de la semana.')
    .isInt({ min: 1, max: 5 })
    .withMessage('El día de la semana no es válido.'),
  positiveId('timeSlotId', 'una franja horaria'),
];

const autogenerateAcademicTimetableGroupValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupId', 'un grupo'),
];

const recalculateAcademicConflictsValidator = [
  positiveId('academicYearId', 'un curso escolar'),
];

const updateAcademicConflictStatusValidator = [
  positiveId('conflictId', 'un conflicto'),
  body('status')
    .trim()
    .isIn(CONFLICT_STATUSES)
    .withMessage('El estado del conflicto no es válido.'),
];

const recalculateAcademicChecklistValidator = [
  positiveId('academicYearId', 'un curso escolar'),
];

const publishAcademicYearValidator = [
  courseIdParamValidator,
  body('reason')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 400 })
    .withMessage('La observación no puede superar los 400 caracteres.'),
];

const draftAcademicYearValidator = [
  courseIdParamValidator,
  body('reason')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 400 })
    .withMessage('La observación no puede superar los 400 caracteres.'),
];

const closeAcademicYearValidator = [
  courseIdParamValidator,
  body('reason')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 400 })
    .withMessage('La observación no puede superar los 400 caracteres.'),
];

const deleteAcademicYearValidator = [courseIdParamValidator];

module.exports = {
  createAcademicYearValidator,
  updateAcademicYearValidator,
  createAcademicStageValidator,
  updateAcademicStageValidator,
  deleteAcademicStageValidator,
  createAcademicLevelValidator,
  updateAcademicLevelValidator,
  deleteAcademicLevelValidator,
  createAcademicGroupValidator,
  updateAcademicGroupValidator,
  deleteAcademicGroupValidator,
  createAcademicSubjectValidator,
  updateAcademicSubjectValidator,
  deleteAcademicSubjectValidator,
  createAcademicSubjectOfferingValidator,
  updateAcademicSubjectOfferingValidator,
  deleteAcademicSubjectOfferingValidator,
  createAcademicGroupSubjectValidator,
  updateAcademicGroupSubjectValidator,
  deleteAcademicGroupSubjectValidator,
  createAcademicTeacherAssignmentValidator,
  updateAcademicTeacherAssignmentValidator,
  deleteAcademicTeacherAssignmentValidator,
  createAcademicTutorshipValidator,
  updateAcademicTutorshipValidator,
  deleteAcademicTutorshipValidator,
  createAcademicEnrollmentValidator,
  createAcademicTimeSlotValidator,
  updateAcademicTimeSlotValidator,
  deleteAcademicTimeSlotValidator,
  createAcademicClassroomValidator,
  updateAcademicClassroomValidator,
  deleteAcademicClassroomValidator,
  createAcademicTimetableSessionValidator,
  upsertAcademicTimetableGridCellValidator,
  deleteAcademicTimetableGridCellValidator,
  autogenerateAcademicTimetableGroupValidator,
  recalculateAcademicConflictsValidator,
  updateAcademicConflictStatusValidator,
  recalculateAcademicChecklistValidator,
  draftAcademicYearValidator,
  publishAcademicYearValidator,
  closeAcademicYearValidator,
  deleteAcademicYearValidator,
};
