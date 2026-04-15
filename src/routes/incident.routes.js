const express = require('express');

const incidentController = require('../controllers/incident.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const {
  createIncidentValidator,
  updateIncidentValidator,
  updateIncidentStatusValidator,
} = require('../validators/incident.validators');

const router = express.Router();

router.use('/incidencias', requireAuth);

router.get('/incidencias', incidentController.listIncidents);
router.get('/incidencias/nueva', incidentController.showNewIncident);
router.post('/incidencias', createIncidentValidator, incidentController.createIncident);
router.get('/incidencias/:id', incidentController.showIncident);
router.get('/incidencias/:id/editar', incidentController.showEditIncident);
router.post('/incidencias/:id', updateIncidentValidator, incidentController.updateIncident);
router.post('/incidencias/:id/estado', updateIncidentStatusValidator, incidentController.updateIncidentStatus);

module.exports = router;
