const { body } = require('express-validator');

const { INCIDENT_PRIORITIES, INCIDENT_STATUSES } = require('../services/incident.service');

const titleValidator = body('title')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar un titulo para la incidencia.')
  .isLength({ min: 5, max: 120 })
  .withMessage('El titulo debe tener entre 5 y 120 caracteres.');

const descriptionValidator = body('description')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar una descripcion.')
  .isLength({ min: 10, max: 2000 })
  .withMessage('La descripcion debe tener entre 10 y 2000 caracteres.');

const locationValidator = body('location')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar el aula o ubicacion.')
  .isLength({ min: 2, max: 120 })
  .withMessage('La ubicacion debe tener entre 2 y 120 caracteres.');

const priorityValidator = body('priority')
  .trim()
  .isIn(INCIDENT_PRIORITIES)
  .withMessage('La prioridad seleccionada no es valida.');

const statusValidator = body('status')
  .trim()
  .isIn(INCIDENT_STATUSES)
  .withMessage('El estado seleccionado no es valido.');

const assignedToValidator = body('assignedTo')
  .trim()
  .customSanitizer((value) => (value === '' ? null : value))
  .optional({ nullable: true })
  .isInt({ min: 1 })
  .withMessage('El responsable seleccionado no es valido.')
  .toInt();

const createIncidentValidator = [
  titleValidator,
  descriptionValidator,
  locationValidator,
  priorityValidator,
];

const updateIncidentValidator = [
  titleValidator,
  descriptionValidator,
  locationValidator,
  priorityValidator,
];

const updateIncidentStatusValidator = [statusValidator];
const updateIncidentAssignmentValidator = [assignedToValidator];

module.exports = {
  createIncidentValidator,
  updateIncidentValidator,
  updateIncidentStatusValidator,
  updateIncidentAssignmentValidator,
};
