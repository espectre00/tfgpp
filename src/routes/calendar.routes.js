const express = require('express');

const generalCalendarController = require('../controllers/general-calendar.controller');
const personalCalendarController = require('../controllers/personal-calendar.controller');
const scheduleController = require('../controllers/schedule.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/role.middleware');
const {
  generalEventValidator,
  personalEventValidator,
  scheduleBlockValidator,
} = require('../validators/calendar.validators');

const router = express.Router();

router.use('/calendario', requireAuth);

router.get('/calendario', (req, res) => res.redirect('/calendario/general'));

router.get('/calendario/general', generalCalendarController.listGeneralCalendar);
router.get('/calendario/general/nuevo', requireAdmin, generalCalendarController.showNewGeneralEvent);
router.post('/calendario/general', requireAdmin, generalEventValidator, generalCalendarController.createGeneralEvent);
router.get('/calendario/general/:id', generalCalendarController.showGeneralEvent);
router.get('/calendario/general/:id/editar', requireAdmin, generalCalendarController.showEditGeneralEvent);
router.post('/calendario/general/:id', requireAdmin, generalEventValidator, generalCalendarController.updateGeneralEvent);
router.post('/calendario/general/:id/eliminar', requireAdmin, generalCalendarController.deleteGeneralEvent);

router.get('/calendario/personal', personalCalendarController.listPersonalCalendar);
router.get('/calendario/personal/nuevo', personalCalendarController.showNewPersonalEvent);
router.post('/calendario/personal', personalEventValidator, personalCalendarController.createPersonalEvent);
router.get('/calendario/personal/:id', personalCalendarController.showPersonalEvent);
router.get('/calendario/personal/:id/editar', personalCalendarController.showEditPersonalEvent);
router.post('/calendario/personal/:id', personalEventValidator, personalCalendarController.updatePersonalEvent);
router.post('/calendario/personal/:id/eliminar', personalCalendarController.deletePersonalEvent);

router.get('/calendario/horario', scheduleController.showOwnSchedule);
router.get('/calendario/horario/gestion', requireAdmin, scheduleController.showScheduleManagement);
router.get('/calendario/horario/nuevo', requireAdmin, scheduleController.showNewScheduleBlock);
router.post('/calendario/horario', requireAdmin, scheduleBlockValidator, scheduleController.createScheduleBlock);
router.get('/calendario/horario/:id/editar', requireAdmin, scheduleController.showEditScheduleBlock);
router.post('/calendario/horario/:id', requireAdmin, scheduleBlockValidator, scheduleController.updateScheduleBlock);
router.post('/calendario/horario/:id/eliminar', requireAdmin, scheduleController.deleteScheduleBlock);

module.exports = router;
