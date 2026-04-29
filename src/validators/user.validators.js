const { body } = require('express-validator');

const { USER_ROLES } = require('../services/user.service');

const fullNameValidator = body('fullName')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar el nombre completo.')
  .isLength({ min: 4, max: 120 })
  .withMessage('El nombre completo debe tener entre 4 y 120 caracteres.');

const usernameValidator = body('username')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar un nombre de usuario.')
  .isLength({ min: 3, max: 40 })
  .withMessage('El nombre de usuario debe tener entre 3 y 40 caracteres.')
  .matches(/^[a-zA-Z0-9._-]+$/)
  .withMessage('El nombre de usuario solo puede contener letras, numeros, punto, guion y guion bajo.');

const emailValidator = body('email')
  .trim()
  .notEmpty()
  .withMessage('Debes indicar un email.')
  .isEmail()
  .withMessage('Debes indicar un email valido.')
  .normalizeEmail();

const roleValidator = body('role')
  .trim()
  .isIn(USER_ROLES)
  .withMessage('El rol seleccionado no es valido.');

const statusValidator = body('isActive')
  .trim()
  .isIn(['0', '1'])
  .withMessage('El estado seleccionado no es valido.');

const managementDashboardValidator = body('canViewManagementDashboard')
  .optional()
  .isIn(['1'])
  .withMessage('El permiso de direccion no es valido.');

const passwordValidator = body('password')
  .notEmpty()
  .withMessage('Debes indicar una contraseña.')
  .isLength({ min: 8, max: 120 })
  .withMessage('La contraseña debe tener entre 8 y 120 caracteres.');

const newPasswordValidator = body('newPassword')
  .notEmpty()
  .withMessage('Debes indicar una nueva contraseña.')
  .isLength({ min: 8, max: 120 })
  .withMessage('La nueva contraseña debe tener entre 8 y 120 caracteres.');

const confirmPasswordValidator = body('confirmPassword').custom((value, { req }) => {
  if (!value) {
    throw new Error('Debes confirmar la nueva contraseña.');
  }

  if (value !== req.body.newPassword) {
    throw new Error('Las contraseñas no coinciden.');
  }

  return true;
});

const createUserValidator = [
  fullNameValidator,
  usernameValidator,
  emailValidator,
  roleValidator,
  statusValidator,
  managementDashboardValidator,
  passwordValidator,
];

const updateUserValidator = [
  fullNameValidator,
  usernameValidator,
  emailValidator,
  roleValidator,
  statusValidator,
  managementDashboardValidator,
];

const resetPasswordValidator = [newPasswordValidator, confirmPasswordValidator];

module.exports = {
  createUserValidator,
  updateUserValidator,
  resetPasswordValidator,
};
