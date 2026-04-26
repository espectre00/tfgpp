const express = require('express');

const partController = require('../controllers/part.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const {
  createPartValidator,
  updatePartValidator,
  updatePartStatusValidator,
} = require('../validators/part.validators');

const router = express.Router();

router.use('/partes', requireAuth, requireRoles(['admin', 'profesor', 'secretaria']));

router.get('/partes', partController.listParts);
router.get('/partes/nuevo', partController.showNewPart);
router.post('/partes', createPartValidator, partController.createPart);
router.get('/partes/:id', partController.showPart);
router.get('/partes/:id/editar', partController.showEditPart);
router.post('/partes/:id', updatePartValidator, partController.updatePart);
router.post('/partes/:id/estado', updatePartStatusValidator, partController.updatePartStatus);

module.exports = router;
