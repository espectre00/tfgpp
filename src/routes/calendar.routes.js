const express = require('express');

const generalCalendarController = require('../controllers/general-calendar.controller');
const personalCalendarController = require('../controllers/personal-calendar.controller');
const scheduleController = require('../controllers/schedule.controller');
const calendarController = require('../controllers/calendar.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/role.middleware');
const {
  generalEventValidator,
  personalEventValidator,
  scheduleBlockValidator,
} = require('../validators/calendar.validators');

const router = express.Router();

router.use('/calendario', requireAuth);

router.get('/calendario', calendarController.showCalendarOverview);
router.get('/calendario/agenda', calendarController.showCalendarAgenda);
router.get('/calendario/agenda/feed', calendarController.getAgendaEventsFeed);
router.post('/calendario/agenda/quick-create', calendarController.createQuickAgendaEvent);
router.post('/calendario/preferencias', calendarController.updateAgendaPreferences);

router.get('/calendario/agenda/centro/nuevo', requireAdmin, generalCalendarController.showNewGeneralEvent);
router.post('/calendario/agenda/centro', requireAdmin, generalEventValidator, generalCalendarController.createGeneralEvent);
router.get('/calendario/agenda/centro/:id', generalCalendarController.showGeneralEvent);
router.get('/calendario/agenda/centro/:id/editar', requireAdmin, generalCalendarController.showEditGeneralEvent);
router.post('/calendario/agenda/centro/:id', requireAdmin, generalEventValidator, generalCalendarController.updateGeneralEvent);
router.post('/calendario/agenda/centro/:id/eliminar', requireAdmin, generalCalendarController.deleteGeneralEvent);

router.get('/calendario/agenda/eventos/nuevo', personalCalendarController.showNewPersonalEvent);
router.post('/calendario/agenda/eventos', personalEventValidator, personalCalendarController.createPersonalEvent);
router.get('/calendario/agenda/eventos/:id', personalCalendarController.showPersonalEvent);
router.get('/calendario/agenda/eventos/:id/editar', personalCalendarController.showEditPersonalEvent);
router.post('/calendario/agenda/eventos/:id', personalEventValidator, personalCalendarController.updatePersonalEvent);
router.post('/calendario/agenda/eventos/:id/eliminar', personalCalendarController.deletePersonalEvent);

router.get('/calendario/horario', scheduleController.showOwnSchedule);
router.get('/calendario/horario/gestion', requireAdmin, scheduleController.showScheduleManagement);
router.get('/calendario/horario/nuevo', requireAdmin, scheduleController.showNewScheduleBlock);
router.post('/calendario/horario', requireAdmin, scheduleBlockValidator, scheduleController.createScheduleBlock);
router.get('/calendario/horario/:id/editar', requireAdmin, scheduleController.showEditScheduleBlock);
router.post('/calendario/horario/:id', requireAdmin, scheduleBlockValidator, scheduleController.updateScheduleBlock);
router.post('/calendario/horario/:id/eliminar', requireAdmin, scheduleController.deleteScheduleBlock);

module.exports = router;
