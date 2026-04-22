const express = require('express');

const chatController = require('../controllers/chat.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const {
  createPrivateConversationValidator,
  createGroupConversationValidator,
  updateGroupConversationValidator,
  addGroupParticipantsValidator,
  removeGroupParticipantValidator,
  updateGroupAdminValidator,
  transferGroupOwnershipValidator,
  sendMessageValidator,
} = require('../validators/chat.validators');

const router = express.Router();

router.use('/mensajeria', requireAuth);

router.get('/mensajeria', chatController.listMessaging);
router.get('/mensajeria/unread/count', chatController.getUnreadConversationCount);
router.get('/mensajeria/privado/nuevo', chatController.showNewPrivateChat);
router.post('/mensajeria/privado', createPrivateConversationValidator, chatController.createPrivateChat);
router.get('/mensajeria/grupos/nuevo', chatController.showNewGroup);
router.post('/mensajeria/grupos', createGroupConversationValidator, chatController.createGroup);
router.get('/mensajeria/:id', chatController.showConversation);
router.post('/mensajeria/:id/archivar', chatController.archiveConversation);
router.post('/mensajeria/:id/desarchivar', chatController.unarchiveConversation);
router.post('/mensajeria/:id/grupo', updateGroupConversationValidator, chatController.updateGroup);
router.post('/mensajeria/:id/participantes', addGroupParticipantsValidator, chatController.addGroupParticipants);
router.post(
  '/mensajeria/:id/participantes/:userId/eliminar',
  removeGroupParticipantValidator,
  chatController.removeGroupParticipant
);
router.post(
  '/mensajeria/:id/participantes/:userId/admin',
  updateGroupAdminValidator,
  chatController.promoteGroupAdmin
);
router.post(
  '/mensajeria/:id/participantes/:userId/admin/eliminar',
  updateGroupAdminValidator,
  chatController.revokeGroupAdmin
);
router.post(
  '/mensajeria/:id/propiedad',
  transferGroupOwnershipValidator,
  chatController.transferGroupOwnership
);
router.post('/mensajeria/:id/cerrar', chatController.closeGroup);
router.post('/mensajeria/:id/reabrir', chatController.reopenGroup);
router.post('/mensajeria/:id/mensajes', sendMessageValidator, chatController.sendMessage);

module.exports = router;
