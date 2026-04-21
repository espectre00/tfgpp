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
    .withMessage(`El valor de ${label} no es valido.`);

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
    .withMessage('La fecha de inicio no es valida.'),
  body('endDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de fin del curso.')
    .isISO8601()
    .withMessage('La fecha de fin no es valida.'),
  body('status')
    .trim()
    .isIn(COURSE_STATUSES)
    .withMessage('El estado del curso no es valido.'),
  body('basedOnYearId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('El curso base seleccionado no es valido.'),
];

const courseIdParamValidator = param('courseId')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar un curso escolar valido.')
  .isInt({ min: 1 })
  .withMessage('El curso escolar seleccionado no es valido.');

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
    .withMessage('La fecha de inicio no es valida.'),
  body('endDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de fin del curso.')
    .isISO8601()
    .withMessage('La fecha de fin no es valida.'),
  body('basedOnYearId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('El curso base seleccionado no es valido.'),
];

const createAcademicStageValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el codigo de la etapa.')
    .isLength({ min: 2, max: 20 })
    .withMessage('El codigo de la etapa debe tener entre 2 y 20 caracteres.'),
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
    .withMessage('El orden de la etapa no es valido.'),
];

const stageIdParamValidator = param('stageId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una etapa valida.')
  .isInt({ min: 1 })
  .withMessage('La etapa seleccionada no es valida.');

const levelIdParamValidator = param('levelId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar un nivel valido.')
  .isInt({ min: 1 })
  .withMessage('El nivel seleccionado no es valido.');

const groupIdParamValidator = param('groupId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar un grupo valido.')
  .isInt({ min: 1 })
  .withMessage('El grupo seleccionado no es valido.');

const updateAcademicStageValidator = [stageIdParamValidator, ...createAcademicStageValidator];

const deleteAcademicStageValidator = [stageIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicLevelValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('stageId', 'una etapa'),
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el codigo del nivel.')
    .isLength({ min: 2, max: 20 })
    .withMessage('El codigo del nivel debe tener entre 2 y 20 caracteres.'),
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
    .withMessage('El orden del nivel no es valido.'),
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
    .withMessage('El turno seleccionado no es valido.'),
  body('isActive')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El estado del grupo no es valido.'),
];

const updateAcademicGroupValidator = [groupIdParamValidator, ...createAcademicGroupValidator];

const deleteAcademicGroupValidator = [groupIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicSubjectValidator = [
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el codigo de la asignatura.')
    .isLength({ min: 2, max: 30 })
    .withMessage('El codigo de la asignatura debe tener entre 2 y 30 caracteres.'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el nombre de la asignatura.')
    .isLength({ min: 2, max: 120 })
    .withMessage('El nombre de la asignatura debe tener entre 2 y 120 caracteres.'),
  body('kind')
    .trim()
    .isIn(SUBJECT_KINDS)
    .withMessage('El tipo de asignatura no es valido.'),
  body('weeklyHoursRef')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar las horas semanales de referencia.')
    .isInt({ min: 1, max: 20 })
    .withMessage('Las horas semanales de referencia deben estar entre 1 y 20.'),
  body('isActive')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El estado de la asignatura no es valido.'),
];

const subjectIdParamValidator = param('subjectId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una asignatura valida.')
  .isInt({ min: 1 })
  .withMessage('La asignatura seleccionada no es valida.');

const offeringIdParamValidator = param('offeringId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una oferta valida.')
  .isInt({ min: 1 })
  .withMessage('La oferta seleccionada no es valida.');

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
    .withMessage('El indicador de optativa no es valido.'),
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
    .withMessage('El indicador de optativa no es valido.'),
];

const groupSubjectIdParamValidator = param('groupSubjectId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una combinacion grupo-asignatura valida.')
  .isInt({ min: 1 })
  .withMessage('La combinacion grupo-asignatura seleccionada no es valida.');

const updateAcademicGroupSubjectValidator = [groupSubjectIdParamValidator, ...createAcademicGroupSubjectValidator];

const deleteAcademicGroupSubjectValidator = [groupSubjectIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicTeacherAssignmentValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupSubjectId', 'una combinacion grupo-asignatura'),
  positiveId('teacherId', 'un docente'),
  body('assignmentRole')
    .trim()
    .isIn(ASSIGNMENT_ROLES)
    .withMessage('El rol de asignacion no es valido.'),
];

const teacherAssignmentIdParamValidator = param('teacherAssignmentId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una asignacion docente valida.')
  .isInt({ min: 1 })
  .withMessage('La asignacion docente seleccionada no es valida.');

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
    .withMessage('Debes indicar la fecha de inicio de tutoria.')
    .isISO8601()
    .withMessage('La fecha de inicio de tutoria no es valida.'),
  body('toDate')
    .optional({ checkFalsy: true })
    .trim()
    .isISO8601()
    .withMessage('La fecha de fin de tutoria no es valida.'),
  body('isActive')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El estado de tutoria no es valido.'),
];

const tutorshipIdParamValidator = param('tutorshipId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una tutoria valida.')
  .isInt({ min: 1 })
  .withMessage('La tutoria seleccionada no es valida.');

const updateAcademicTutorshipValidator = [tutorshipIdParamValidator, ...createAcademicTutorshipValidator];

const deleteAcademicTutorshipValidator = [tutorshipIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicEnrollmentValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('studentId', 'un alumno'),
  positiveId('groupId', 'un grupo'),
  body('enrollmentStatus')
    .trim()
    .isIn(ENROLLMENT_STATUSES)
    .withMessage('El estado de matricula no es valido.'),
  body('startDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de inicio de matricula.')
    .isISO8601()
    .withMessage('La fecha de inicio de matricula no es valida.'),
  body('endDate')
    .optional({ checkFalsy: true })
    .trim()
    .isISO8601()
    .withMessage('La fecha de fin de matricula no es valida.'),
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
    .withMessage('La hora de inicio no es valida.'),
  body('endTime')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la hora de fin.')
    .matches(/^([01]\d|2[0-3]):[0-5]\d$/)
    .withMessage('La hora de fin no es valida.'),
  body('isBreak')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El indicador de recreo no es valido.'),
];

const timeSlotIdParamValidator = param('timeSlotId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar una franja valida.')
  .isInt({ min: 1 })
  .withMessage('La franja seleccionada no es valida.');

const updateAcademicTimeSlotValidator = [timeSlotIdParamValidator, ...createAcademicTimeSlotValidator];

const deleteAcademicTimeSlotValidator = [timeSlotIdParamValidator, positiveId('academicYearId', 'un curso escolar')];

const createAcademicClassroomValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  body('code')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el codigo del aula.')
    .isLength({ min: 2, max: 24 })
    .withMessage('El codigo del aula debe tener entre 2 y 24 caracteres.'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el nombre del aula.')
    .isLength({ min: 2, max: 80 })
    .withMessage('El nombre del aula debe tener entre 2 y 80 caracteres.'),
  body('kind')
    .trim()
    .isIn(CLASSROOM_KINDS)
    .withMessage('El tipo de aula no es valido.'),
  body('capacity')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la capacidad del aula.')
    .isInt({ min: 1, max: 120 })
    .withMessage('La capacidad del aula debe estar entre 1 y 120.'),
  body('isActive')
    .trim()
    .isIn(['0', '1'])
    .withMessage('El estado del aula no es valido.'),
];

const classroomIdParamValidator = param('classroomId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar un aula valida.')
  .isInt({ min: 1 })
  .withMessage('El aula seleccionada no es valida.');

const updateAcademicClassroomValidator = [classroomIdParamValidator, ...createAcademicClassroomValidator];

const deleteAcademicClassroomValidator = [classroomIdParamValidator];

const createAcademicTimetableSessionValidator = [
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupSubjectId', 'una combinacion grupo-asignatura'),
  body('teacherAssignmentId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('La asignacion docente no es valida.'),
  body('dayOfWeek')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el dia de la semana.')
    .isInt({ min: 1, max: 5 })
    .withMessage('El dia de la semana no es valido.'),
  positiveId('timeSlotId', 'una franja horaria'),
  body('classroomId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('El aula seleccionada no es valida.'),
  body('sessionType')
    .trim()
    .isIn(TIMETABLE_SESSION_TYPES)
    .withMessage('El tipo de sesion no es valido.'),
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
    .withMessage('Debes indicar el dia de la semana.')
    .isInt({ min: 1, max: 5 })
    .withMessage('El dia de la semana no es valido.'),
  positiveId('timeSlotId', 'una franja horaria'),
  positiveId('groupSubjectId', 'una combinacion grupo-asignatura'),
  body('teacherAssignmentId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('La asignacion docente no es valida.'),
  body('classroomId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('El aula seleccionada no es valida.'),
  body('sessionType')
    .trim()
    .isIn(TIMETABLE_SESSION_TYPES)
    .withMessage('El tipo de sesion no es valido.'),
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
    .withMessage('Debes indicar el dia de la semana.')
    .isInt({ min: 1, max: 5 })
    .withMessage('El dia de la semana no es valido.'),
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
    .withMessage('El estado del conflicto no es valido.'),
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
    .withMessage('La observacion no puede superar los 400 caracteres.'),
];

const draftAcademicYearValidator = [
  courseIdParamValidator,
  body('reason')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 400 })
    .withMessage('La observacion no puede superar los 400 caracteres.'),
];

const closeAcademicYearValidator = [
  courseIdParamValidator,
  body('reason')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 400 })
    .withMessage('La observacion no puede superar los 400 caracteres.'),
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
