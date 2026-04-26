const { matchedData, validationResult } = require('express-validator');

const announcementService = require('../services/announcement.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parseAnnouncementId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function renderAnnouncementNotFound(res) {
  return res.status(404).render('errors/404', {
    pageTitle: 'Comunicado no encontrado',
  });
}

function denyAnnouncementEdit(req, res, announcementId) {
  req.flash('error', 'Solo el autor puede editar este comunicado.');
  return res.redirect(`/comunicados/${announcementId}`);
}

async function listAnnouncements(req, res, next) {
  try {
    const { filters, stats, announcements } = await announcementService.getAnnouncementListData(
      req.query,
      req.session.user
    );

    return res.render('announcements/index', {
      pageTitle: 'Comunicados',
      announcements,
      filters,
      stats,
    });
  } catch (error) {
    return next(error);
  }
}

function showNewAnnouncement(req, res) {
  res.render('announcements/new', {
    pageTitle: 'Nuevo comunicado',
    values: announcementService.getAnnouncementFormValues(),
    fieldErrors: {},
  });
}

async function createAnnouncement(req, res, next) {
  try {
    const errors = validationResult(req);
    const values = announcementService.getAnnouncementFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('announcements/new', {
        pageTitle: 'Nuevo comunicado',
        values,
        fieldErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const announcement = await announcementService.createAnnouncement(data, req.session.user);

    req.flash('success', 'El comunicado se ha publicado correctamente.');
    return res.redirect(`/comunicados/${announcement.id}`);
  } catch (error) {
    return next(error);
  }
}

async function showAnnouncement(req, res, next) {
  try {
    const announcementId = parseAnnouncementId(req.params.id);

    if (!announcementId) {
      return renderAnnouncementNotFound(res);
    }

    const announcement = await announcementService.getAnnouncementById(announcementId);

    if (!announcement) {
      return renderAnnouncementNotFound(res);
    }

    await announcementService.markAnnouncementAsRead(announcementId, req.session.user);
    res.locals.sidebarUnreadAnnouncementsCount = await announcementService.getUnreadAnnouncementCount(req.session.user.id);
    res.locals.topbarAttentionBaseCount =
      (Number(res.locals.sidebarActiveIncidentsCount) || 0) + res.locals.sidebarUnreadAnnouncementsCount;

    return res.render('announcements/show', {
      pageTitle: 'Detalle de comunicado',
      announcement,
      canEdit: announcementService.canEditAnnouncement(req.session.user, announcement),
      canDelete: announcementService.canDeleteAnnouncement(req.session.user),
    });
  } catch (error) {
    return next(error);
  }
}

async function showEditAnnouncement(req, res, next) {
  try {
    const announcementId = parseAnnouncementId(req.params.id);

    if (!announcementId) {
      return renderAnnouncementNotFound(res);
    }

    const announcement = await announcementService.getAnnouncementById(announcementId);

    if (!announcement) {
      return renderAnnouncementNotFound(res);
    }

    if (!announcementService.canEditAnnouncement(req.session.user, announcement)) {
      return denyAnnouncementEdit(req, res, announcementId);
    }

    return res.render('announcements/edit', {
      pageTitle: 'Editar comunicado',
      announcement,
      values: announcementService.getAnnouncementFormValues(announcement),
      fieldErrors: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function updateAnnouncement(req, res, next) {
  try {
    const announcementId = parseAnnouncementId(req.params.id);

    if (!announcementId) {
      return renderAnnouncementNotFound(res);
    }

    const announcement = await announcementService.getAnnouncementById(announcementId);

    if (!announcement) {
      return renderAnnouncementNotFound(res);
    }

    if (!announcementService.canEditAnnouncement(req.session.user, announcement)) {
      return denyAnnouncementEdit(req, res, announcementId);
    }

    const errors = validationResult(req);
    const values = announcementService.getAnnouncementFormValues(req.body);
    const notifyEdit = announcementService.parseNotifyEditInput(req.body.notifyEdit);

    if (!errors.isEmpty()) {
      return res.status(422).render('announcements/edit', {
        pageTitle: 'Editar comunicado',
        announcement,
        values,
        fieldErrors: getFieldErrors(req),
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await announcementService.updateAnnouncement(announcementId, data, { notifyEdit });

    req.flash('success', 'El comunicado se ha actualizado correctamente.');
    return res.redirect(`/comunicados/${announcementId}`);
  } catch (error) {
    return next(error);
  }
}

async function deleteAnnouncement(req, res, next) {
  try {
    const announcementId = parseAnnouncementId(req.params.id);

    if (!announcementId) {
      return renderAnnouncementNotFound(res);
    }

    const announcement = await announcementService.getAnnouncementById(announcementId);

    if (!announcement) {
      return renderAnnouncementNotFound(res);
    }

    await announcementService.deleteAnnouncement(announcementId);

    req.flash('success', 'El comunicado se ha eliminado correctamente.');
    return res.redirect('/comunicados');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listAnnouncements,
  showNewAnnouncement,
  createAnnouncement,
  showAnnouncement,
  showEditAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
