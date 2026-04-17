const express = require('express');

const realtimeController = require('../controllers/realtime.controller');
const { requireAuthApi } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/realtime/auth', requireAuthApi, realtimeController.authorizeChannel);

module.exports = router;
