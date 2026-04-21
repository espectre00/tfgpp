const { body, param } = require('express-validator');

const { ENROLLMENT_STATUSES } = require('../services/academic-config.service');

const positiveId = (field, label) =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`Debes seleccionar ${label}.`)
    .isInt({ min: 1 })
    .withMessage(`El valor de ${label} no es valido.`);

const studentProfileFieldsValidator = [
  body('firstName')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el nombre del alumno.')
    .isLength({ min: 2, max: 80 })
    .withMessage('El nombre del alumno debe tener entre 2 y 80 caracteres.'),
  body('lastName')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar los apellidos del alumno.')
    .isLength({ min: 2, max: 120 })
    .withMessage('Los apellidos del alumno deben tener entre 2 y 120 caracteres.'),
  body('birthDate')
    .optional({ checkFalsy: true })
    .trim()
    .isISO8601()
    .withMessage('La fecha de nacimiento no es valida.'),
  body('documentId')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 3, max: 40 })
    .withMessage('El documento debe tener entre 3 y 40 caracteres.'),
  body('contactPhone')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 30 })
    .withMessage('El telefono no puede superar 30 caracteres.'),
  body('contactEmail')
    .optional({ checkFalsy: true })
    .trim()
    .isEmail()
    .withMessage('El email de contacto no es valido.')
    .normalizeEmail(),
  body('notes')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 1500 })
    .withMessage('Las observaciones no pueden superar 1500 caracteres.'),
];

const createStudentRegistrationValidator = [
  ...studentProfileFieldsValidator,
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupId', 'una clase o grupo'),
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

const updateStudentValidator = [
  param('studentId')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar un alumno valido.')
    .isInt({ min: 1 })
    .withMessage('El alumno seleccionado no es valido.'),
  ...studentProfileFieldsValidator,
];

const archiveStudentValidator = [
  param('studentId')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar un alumno valido.')
    .isInt({ min: 1 })
    .withMessage('El alumno seleccionado no es valido.'),
  body('courseId')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar un curso valido.')
    .isInt({ min: 1 })
    .withMessage('El curso seleccionado no es valido.'),
];

const reactivateStudentValidator = [
  param('studentId')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar un alumno valido.')
    .isInt({ min: 1 })
    .withMessage('El alumno seleccionado no es valido.'),
  body('courseId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('El curso seleccionado no es valido.'),
];

module.exports = {
  createStudentRegistrationValidator,
  updateStudentValidator,
  archiveStudentValidator,
  reactivateStudentValidator,
};
