const { body } = require('express-validator');

const { INCIDENT_PRIORITIES, INCIDENT_STATUSES } = require('../services/incident.service');

const titleValidator = body('title')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar un título para la incidencia.')
  .isLength({ min: 5, max: 120 })
  .withMessage('El título debe tener entre 5 y 120 caracteres.');

const descriptionValidator = body('description')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar una descripción.')
  .isLength({ min: 10, max: 2000 })
  .withMessage('La descripción debe tener entre 10 y 2000 caracteres.');

const locationValidator = body('location')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar el aula o ubicación.')
  .isLength({ min: 2, max: 120 })
  .withMessage('La ubicación debe tener entre 2 y 120 caracteres.');

const priorityValidator = body('priority')
  .trim()
  .isIn(INCIDENT_PRIORITIES)
  .withMessage('La prioridad seleccionada no es válida.');

const statusValidator = body('status')
  .trim()
  .isIn(INCIDENT_STATUSES)
  .withMessage('El estado seleccionado no es válido.');

const assignedToValidator = body('assignedTo')
  .trim()
  .customSanitizer((value) => (value === '' ? null : value))
  .optional({ nullable: true })
  .isInt({ min: 1 })
  .withMessage('El responsable seleccionado no es válido.')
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
