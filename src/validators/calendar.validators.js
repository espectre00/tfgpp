const { body } = require('express-validator');

const { GENERAL_EVENT_TYPES, WEEK_DAYS } = require('../services/calendar.service');

const eventTitleValidator = body('title')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar un titulo.')
  .isLength({ min: 4, max: 140 })
  .withMessage('El titulo debe tener entre 4 y 140 caracteres.');

const eventDescriptionValidator = body('description')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar una descripcion.')
  .isLength({ min: 6, max: 3000 })
  .withMessage('La descripcion debe tener entre 6 y 3000 caracteres.');

const optionalDescriptionValidator = body('description').trim().isLength({ max: 3000 }).withMessage('La descripcion no puede superar los 3000 caracteres.');

const dateValidator = body('eventDate')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar una fecha.')
  .isISO8601()
  .withMessage('Debes indicar una fecha valida.');

const startTimeValidator = body('startTime')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar la hora de inicio.')
  .matches(/^\d{2}:\d{2}$/)
  .withMessage('Debes indicar una hora de inicio valida.');

const endTimeValidator = body('endTime')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar la hora de fin.')
  .matches(/^\d{2}:\d{2}$/)
  .withMessage('Debes indicar una hora de fin valida.')
  .custom((value, { req }) => value > req.body.startTime)
  .withMessage('La hora de fin debe ser posterior a la hora de inicio.');

const eventTypeValidator = body('eventType')
  .trim()
  .isIn(GENERAL_EVENT_TYPES)
  .withMessage('Debes seleccionar un tipo de evento valido.');

const optionalLocationValidator = body('location')
  .trim()
  .isLength({ max: 160 })
  .withMessage('La ubicacion no puede superar los 160 caracteres.');

const optionalCategoryValidator = body('category')
  .trim()
  .isLength({ max: 120 })
  .withMessage('La categoria no puede superar los 120 caracteres.');

const scheduleUserValidator = body('userId')
  .trim()
  .notEmpty()
  .withMessage('Debes seleccionar un profesor.')
  .isInt({ gt: 0 })
  .withMessage('Debes seleccionar un profesor valido.');

const scheduleDayValidator = body('dayOfWeek')
  .trim()
  .custom((value) => WEEK_DAYS.includes(Number(value)))
  .withMessage('Debes seleccionar un dia de la semana valido.');

const scheduleGroupValidator = body('groupName')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar el grupo.')
  .isLength({ min: 2, max: 120 })
  .withMessage('El grupo debe tener entre 2 y 120 caracteres.');

const scheduleSubjectValidator = body('subjectName')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar la asignatura.')
  .isLength({ min: 2, max: 120 })
  .withMessage('La asignatura debe tener entre 2 y 120 caracteres.');

const scheduleClassroomValidator = body('classroom')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar el aula.')
  .isLength({ min: 2, max: 120 })
  .withMessage('El aula debe tener entre 2 y 120 caracteres.');

const generalEventValidator = [
  eventTitleValidator,
  eventDescriptionValidator,
  dateValidator,
  startTimeValidator,
  endTimeValidator,
  eventTypeValidator,
  optionalLocationValidator,
];

const personalEventValidator = [
  eventTitleValidator,
  optionalDescriptionValidator,
  dateValidator,
  startTimeValidator,
  endTimeValidator,
  optionalCategoryValidator,
];

const scheduleBlockValidator = [
  scheduleUserValidator,
  scheduleDayValidator,
  startTimeValidator,
  endTimeValidator,
  scheduleGroupValidator,
  scheduleSubjectValidator,
  scheduleClassroomValidator,
];

module.exports = {
  generalEventValidator,
  personalEventValidator,
  scheduleBlockValidator,
};
