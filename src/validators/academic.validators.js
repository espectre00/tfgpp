const { body } = require('express-validator');

const categoryValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar un nombre para la categoria.')
    .isLength({ min: 2, max: 120 })
    .withMessage('La categoria debe tener entre 2 y 120 caracteres.'),
  body('weight')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el porcentaje de ponderacion.')
    .isFloat({ gt: 0, lte: 100 })
    .withMessage('El porcentaje debe estar entre 0 y 100.'),
];

const taskValidator = [
  body('taskType')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar un tipo de actividad.')
    .isInt({ gt: 0 })
    .withMessage('Debes seleccionar un modelo de evaluacion valido.'),
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar un titulo para la tarea.')
    .isLength({ min: 3, max: 160 })
    .withMessage('El titulo debe tener entre 3 y 160 caracteres.'),
  body('description')
    .trim()
    .isLength({ max: 3000 })
    .withMessage('La descripcion no puede superar los 3000 caracteres.'),
  body('taskDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de la tarea.')
    .isISO8601()
    .withMessage('Debes indicar una fecha valida.'),
  body('categoryId')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar una categoria.')
    .isInt({ gt: 0 })
    .withMessage('Debes seleccionar una categoria valida.'),
  body('maxScore')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la nota maxima.')
    .isFloat({ gt: 0, lte: 10 })
    .withMessage('La nota maxima debe estar entre 0 y 10.'),
  body('criteriaText')
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Los criterios no pueden superar los 3000 caracteres.'),
  body('observations')
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Las observaciones no pueden superar los 3000 caracteres.'),
];

const attendanceSessionValidator = [
  body('sessionDate')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la fecha de la sesion.')
    .isISO8601()
    .withMessage('Debes indicar una fecha valida.'),
];

module.exports = {
  categoryValidator,
  taskValidator,
  attendanceSessionValidator,
};
