const { body } = require('express-validator');

const { PART_STATUSES, PART_TYPES } = require('../services/part.service');

const studentIdValidator = body('studentId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar un alumno.')
  .bail()
  .isInt({ min: 1 })
  .withMessage('Debes seleccionar un alumno valido.')
  .toInt();

const assignmentIdValidator = body('assignmentId')
  .trim()
  .customSanitizer((value) => (value === '' ? null : value))
  .optional({ nullable: true })
  .isInt({ min: 1 })
  .withMessage('Debes seleccionar un contexto academico valido.')
  .toInt();

const incidentDateValidator = body('incidentDate')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar la fecha del parte.')
  .bail()
  .isISO8601()
  .withMessage('La fecha del parte no es valida.');

const partTypeValidator = body('partType')
  .trim()
  .isIn(PART_TYPES)
  .withMessage('El tipo de parte seleccionado no es valido.');

const titleValidator = body('title')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar un titulo para el parte.')
  .isLength({ min: 5, max: 140 })
  .withMessage('El titulo debe tener entre 5 y 140 caracteres.');

const descriptionValidator = body('description')
  .trim()
  .notEmpty()
  .withMessage('Debes describir lo ocurrido.')
  .isLength({ min: 10, max: 2500 })
  .withMessage('La descripcion debe tener entre 10 y 2500 caracteres.');

const measuresTakenValidator = body('measuresTaken')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar las medidas adoptadas.')
  .isLength({ min: 5, max: 1500 })
  .withMessage('Las medidas adoptadas deben tener entre 5 y 1500 caracteres.');

const statusValidator = body('status')
  .trim()
  .isIn(PART_STATUSES)
  .withMessage('El estado seleccionado no es valido.');

const createPartValidator = [
  studentIdValidator,
  assignmentIdValidator,
  incidentDateValidator,
  partTypeValidator,
  titleValidator,
  descriptionValidator,
  measuresTakenValidator,
];

const updatePartValidator = [
  studentIdValidator,
  assignmentIdValidator,
  incidentDateValidator,
  partTypeValidator,
  titleValidator,
  descriptionValidator,
  measuresTakenValidator,
];

const updatePartStatusValidator = [statusValidator];

module.exports = {
  createPartValidator,
  updatePartValidator,
  updatePartStatusValidator,
};
