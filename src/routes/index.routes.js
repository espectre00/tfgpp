const express = require('express');

const academicRoutes = require('./academic.routes');
const academicConfigRoutes = require('./academic-config.routes');
const authRoutes = require('./auth.routes');
const announcementRoutes = require('./announcement.routes');
const calendarRoutes = require('./calendar.routes');
const centerSettingsRoutes = require('./center-settings.routes');
const chatRoutes = require('./chat.routes');
const dashboardRoutes = require('./dashboard.routes');
const healthController = require('../controllers/health.controller');
const incidentRoutes = require('./incident.routes');
const managementDashboardRoutes = require('./management-dashboard.routes');
const partRoutes = require('./part.routes');
const realtimeRoutes = require('./realtime.routes');
const studentRegistryRoutes = require('./student-registry.routes');
const userRoutes = require('./user.routes');

const router = express.Router();

router.get('/', (req, res) => {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }

  return res.redirect('/login');
});

router.get('/health', healthController.getHealth);

router.use(academicRoutes);
router.use(academicConfigRoutes);
router.use(centerSettingsRoutes);
router.use(authRoutes);
router.use(dashboardRoutes);
router.use(managementDashboardRoutes);
router.use(calendarRoutes);
router.use(incidentRoutes);
router.use(partRoutes);
router.use(announcementRoutes);
router.use(chatRoutes);
router.use(realtimeRoutes);
router.use(studentRegistryRoutes);
router.use(userRoutes);

module.exports = router;
