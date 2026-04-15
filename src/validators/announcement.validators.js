const { body } = require('express-validator');

const titleValidator = body('title')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar un titulo para el comunicado.')
  .isLength({ min: 5, max: 140 })
  .withMessage('El titulo debe tener entre 5 y 140 caracteres.');

const contentValidator = body('content')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar el contenido del comunicado.')
  .isLength({ min: 10, max: 5000 })
  .withMessage('El contenido debe tener entre 10 y 5000 caracteres.');

const createAnnouncementValidator = [titleValidator, contentValidator];

const updateAnnouncementValidator = [titleValidator, contentValidator];

module.exports = {
  createAnnouncementValidator,
  updateAnnouncementValidator,
};
