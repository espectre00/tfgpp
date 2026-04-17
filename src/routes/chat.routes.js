const express = require('express');

const chatController = require('../controllers/chat.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const {
  createPrivateConversationValidator,
  createGroupConversationValidator,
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
router.post('/mensajeria/:id/mensajes', sendMessageValidator, chatController.sendMessage);

module.exports = router;
