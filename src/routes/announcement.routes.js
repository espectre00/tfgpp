const express = require('express');

const announcementController = require('../controllers/announcement.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/role.middleware');
const {
  createAnnouncementValidator,
  updateAnnouncementValidator,
} = require('../validators/announcement.validators');

const router = express.Router();

router.use('/comunicados', requireAuth);

router.get('/comunicados', announcementController.listAnnouncements);
router.get('/comunicados/nuevo', announcementController.showNewAnnouncement);
router.post('/comunicados', createAnnouncementValidator, announcementController.createAnnouncement);
router.get('/comunicados/:id', announcementController.showAnnouncement);
router.get('/comunicados/:id/editar', announcementController.showEditAnnouncement);
router.post('/comunicados/:id', updateAnnouncementValidator, announcementController.updateAnnouncement);
router.post('/comunicados/:id/eliminar', requireAdmin, announcementController.deleteAnnouncement);

module.exports = router;
