const { body, param } = require('express-validator');

const createPrivateConversationValidator = [
  body('recipientId')
    .trim()
    .notEmpty()
    .withMessage('Debes seleccionar un usuario.')
    .isInt({ gt: 0 })
    .withMessage('Debes seleccionar un usuario valido.'),
];

const createGroupConversationValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar un nombre para el grupo.')
    .isLength({ min: 3, max: 120 })
    .withMessage('El nombre del grupo debe tener entre 3 y 120 caracteres.'),
  body('memberIds')
    .customSanitizer((value) => {
      if (Array.isArray(value)) {
        return value;
      }

      if (!value) {
        return [];
      }

      return [value];
    })
    .custom((value) => Array.isArray(value))
    .withMessage('Debes seleccionar participantes validos.')
    .custom((value) => value.length >= 2)
    .withMessage('Debes seleccionar al menos dos usuarios para crear un grupo.'),
  body('memberIds.*')
    .trim()
    .isInt({ gt: 0 })
    .withMessage('Los participantes seleccionados no son validos.'),
];

const updateGroupConversationValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar un nombre para el grupo.')
    .isLength({ min: 3, max: 120 })
    .withMessage('El nombre del grupo debe tener entre 3 y 120 caracteres.'),
];

const addGroupParticipantsValidator = [
  body('memberIds')
    .customSanitizer((value) => {
      if (Array.isArray(value)) {
        return value;
      }

      if (!value) {
        return [];
      }

      return [value];
    })
    .custom((value) => Array.isArray(value))
    .withMessage('Debes seleccionar participantes validos.')
    .custom((value) => value.length >= 1)
    .withMessage('Debes seleccionar al menos un usuario para anadirlo al grupo.'),
  body('memberIds.*')
    .trim()
    .isInt({ gt: 0 })
    .withMessage('Los participantes seleccionados no son validos.'),
];

const removeGroupParticipantValidator = [
  param('userId')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el participante que quieres quitar.')
    .isInt({ gt: 0 })
    .withMessage('El participante seleccionado no es valido.'),
];

const updateGroupAdminValidator = [
  param('userId')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar el participante que quieres actualizar.')
    .isInt({ gt: 0 })
    .withMessage('El participante seleccionado no es valido.'),
];

const transferGroupOwnershipValidator = [
  body('ownerId')
    .trim()
    .notEmpty()
    .withMessage('Debes indicar la nueva persona propietaria del grupo.')
    .isInt({ gt: 0 })
    .withMessage('La persona seleccionada no es valida.'),
];

const sendMessageValidator = [
  body('content')
    .trim()
    .notEmpty()
    .withMessage('Debes escribir un mensaje antes de enviarlo.')
    .isLength({ min: 1, max: 2000 })
    .withMessage('El mensaje debe tener un maximo de 2000 caracteres.'),
];

module.exports = {
  createPrivateConversationValidator,
  createGroupConversationValidator,
  updateGroupConversationValidator,
  addGroupParticipantsValidator,
  removeGroupParticipantValidator,
  updateGroupAdminValidator,
  transferGroupOwnershipValidator,
  sendMessageValidator,
};
