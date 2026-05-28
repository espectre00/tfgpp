const { body, param } = require('express-validator');

const positiveId = (field, label) =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`Debes seleccionar ${label}.`)
    .isInt({ min: 1 })
    .withMessage(`El valor de ${label} no es válido.`);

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
    .withMessage('La fecha de nacimiento no es válida.'),
  body('documentId')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 3, max: 40 })
    .withMessage('El documento debe tener entre 3 y 40 caracteres.'),
  body('contactPhone')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 30 })
    .withMessage('El teléfono no puede superar 30 caracteres.'),
  body('contactEmail')
    .optional({ checkFalsy: true })
    .trim()
    .isEmail()
    .withMessage('El email de contacto no es válido.')
    .normalizeEmail(),
  body('notes')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 1500 })
    .withMessage('Las observaciones no pueden superar 1500 caracteres.'),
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

const createStudentRegistrationValidator = [
  ...studentProfileFieldsValidator,
  positiveId('academicYearId', 'un curso escolar'),
  positiveId('groupId', 'una clase o grupo'),
  body('enrollmentStatus')
    .trim()
    .equals('active')
    .withMessage('El alta inicial del alumno solo puede registrarse como activa.'),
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
];

const updateStudentValidator = [
  param('studentId')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar un alumno válido.')
    .isInt({ min: 1 })
    .withMessage('El alumno seleccionado no es válido.'),
  ...studentProfileFieldsValidator,
];

const archiveStudentValidator = [
  param('studentId')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar un alumno válido.')
    .isInt({ min: 1 })
    .withMessage('El alumno seleccionado no es válido.'),
  body('courseId')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar un curso válido.')
    .isInt({ min: 1 })
    .withMessage('El curso seleccionado no es válido.'),
];

const reactivateStudentValidator = [
  param('studentId')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar un alumno válido.')
    .isInt({ min: 1 })
    .withMessage('El alumno seleccionado no es válido.'),
  body('courseId')
    .optional({ checkFalsy: true })
    .trim()
    .isInt({ min: 1 })
    .withMessage('El curso seleccionado no es válido.'),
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

module.exports = {
  createStudentRegistrationValidator,
  updateStudentValidator,
  archiveStudentValidator,
  reactivateStudentValidator,
};
