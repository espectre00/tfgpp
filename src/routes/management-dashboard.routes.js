const express = require('express');

const managementDashboardController = require('../controllers/management-dashboard.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireManagementDashboardAccess } = require('../middleware/role.middleware');

const router = express.Router();

router.get('/direccion', requireAuth, requireManagementDashboardAccess, managementDashboardController.showManagementDashboard);

module.exports = router;
