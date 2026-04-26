const express = require('express');

const dashboardController = require('../controllers/dashboard.controller');
const { requireAuth } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/dashboard', requireAuth, dashboardController.showDashboard);
router.get('/dashboard/notificaciones', requireAuth, dashboardController.getTopbarNotifications);

module.exports = router;
