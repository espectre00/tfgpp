const { matchedData, validationResult } = require('express-validator');

const partService = require('../services/part.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parsePartId(value) {
  const id = Number.parseInt(String(value || ''), 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function renderPartNotFound(res) {
  return res.status(404).render('errors/404', {
    pageTitle: 'Parte no encontrado',
  });
}

async function loadVisiblePart(req, res) {
  const partId = parsePartId(req.params.id);

  if (!partId) {
    renderPartNotFound(res);
    return null;
  }

  const part = await partService.getPartById(partId);
  if (!part || !partService.canViewPart(req.session.user, part)) {
    renderPartNotFound(res);
    return null;
  }

  return part;
}

function addValidationError(fieldErrors, error) {
  if (error && error.isValidationError && error.field) {
    return {
      ...fieldErrors,
      [error.field]: {
        msg: error.message,
      },
    };
  }

  return fieldErrors;
}

async function listParts(req, res, next) {
  try {
    const data = await partService.getPartListData(req.query, req.session.user);

    return res.render('parts/index', {
      pageTitle: 'Partes',
      parts: data.parts,
      filters: data.filters,
      stats: data.stats,
      statusOptions: partService.PART_STATUSES,
      typeOptions: partService.PART_TYPES,
      canCreatePart: partService.canCreatePart(req.session.user),
    });
  } catch (error) {
    return next(error);
  }
}

async function showNewPart(req, res, next) {
  try {
    if (!partService.canCreatePart(req.session.user)) {
      req.flash('error', 'No tienes permisos para registrar partes.');
      return res.redirect('/partes');
    }

    const formData = await partService.getPartFormData(req.session.user, {
      studentId: req.query.studentId,
      classId: req.query.classId,
      incidentDate: req.query.incidentDate,
    });

    return res.render('parts/new', {
      pageTitle: 'Nuevo parte',
      values: {
        ...formData.values,
        incidentDate: formData.values.incidentDate || new Date().toISOString().slice(0, 10),
      },
      fieldErrors: {},
      students: formData.students,
      assignmentOptions: formData.assignmentOptions,
    });
  } catch (error) {
    return next(error);
  }
}

async function createPart(req, res, next) {
  try {
    if (!partService.canCreatePart(req.session.user)) {
      req.flash('error', 'No tienes permisos para registrar partes.');
      return res.redirect('/partes');
    }

    const errors = validationResult(req);
    const formData = await partService.getPartFormData(req.session.user, req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('parts/new', {
        pageTitle: 'Nuevo parte',
        values: formData.values,
        fieldErrors: getFieldErrors(req),
        students: formData.students,
        assignmentOptions: formData.assignmentOptions,
      });
    }

    const data = matchedData(req, { locations: ['body'] });

    try {
      const part = await partService.createPart(data, req.session.user);
      req.flash('success', 'El parte se ha registrado correctamente.');
      return res.redirect(`/partes/${part.id}`);
    } catch (error) {
      if (error && error.isValidationError) {
        return res.status(422).render('parts/new', {
          pageTitle: 'Nuevo parte',
          values: formData.values,
          fieldErrors: addValidationError({}, error),
          students: formData.students,
          assignmentOptions: formData.assignmentOptions,
        });
      }

      throw error;
    }
  } catch (error) {
    return next(error);
  }
}

async function showPart(req, res, next) {
  try {
    const part = await loadVisiblePart(req, res);
    if (!part) {
      return;
    }

    const historyEntries = await partService.getPartHistory(part.id);

    return res.render('parts/show', {
      pageTitle: 'Detalle de parte',
      part,
      historyEntries,
      statusOptions: partService.PART_STATUSES,
      canEdit: partService.canEditPart(req.session.user, part),
      canChangeStatus: partService.canChangePartStatus(req.session.user),
    });
  } catch (error) {
    return next(error);
  }
}

async function showEditPart(req, res, next) {
  try {
    const part = await loadVisiblePart(req, res);
    if (!part) {
      return;
    }

    if (!partService.canEditPart(req.session.user, part)) {
      req.flash('error', 'No puedes editar este parte.');
      return res.redirect(`/partes/${part.id}`);
    }

    const formData = await partService.getPartFormData(req.session.user, part);

    return res.render('parts/edit', {
      pageTitle: 'Editar parte',
      part,
      values: formData.values,
      fieldErrors: {},
      students: formData.students,
      assignmentOptions: formData.assignmentOptions,
    });
  } catch (error) {
    return next(error);
  }
}

async function updatePart(req, res, next) {
  try {
    const part = await loadVisiblePart(req, res);
    if (!part) {
      return;
    }

    if (!partService.canEditPart(req.session.user, part)) {
      req.flash('error', 'No puedes editar este parte.');
      return res.redirect(`/partes/${part.id}`);
    }

    const errors = validationResult(req);
    const formData = await partService.getPartFormData(req.session.user, req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('parts/edit', {
        pageTitle: 'Editar parte',
        part,
        values: formData.values,
        fieldErrors: getFieldErrors(req),
        students: formData.students,
        assignmentOptions: formData.assignmentOptions,
      });
    }

    const data = matchedData(req, { locations: ['body'] });

    try {
      await partService.updatePart(part.id, data, req.session.user, part);
      req.flash('success', 'El parte se ha actualizado correctamente.');
      return res.redirect(`/partes/${part.id}`);
    } catch (error) {
      if (error && error.isValidationError) {
        return res.status(422).render('parts/edit', {
          pageTitle: 'Editar parte',
          part,
          values: formData.values,
          fieldErrors: addValidationError({}, error),
          students: formData.students,
          assignmentOptions: formData.assignmentOptions,
        });
      }

      throw error;
    }
  } catch (error) {
    return next(error);
  }
}

async function updatePartStatus(req, res, next) {
  try {
    const part = await loadVisiblePart(req, res);
    if (!part) {
      return;
    }

    if (!partService.canChangePartStatus(req.session.user)) {
      req.flash('error', 'Solo administracion y secretaria pueden tramitar partes.');
      return res.redirect(`/partes/${part.id}`);
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      req.flash('error', 'El estado seleccionado no es valido.');
      return res.redirect(`/partes/${part.id}`);
    }

    const data = matchedData(req, { locations: ['body'] });
    await partService.changePartStatus(part.id, data.status, req.session.user, part);

    req.flash('success', 'La tramitacion del parte se ha actualizado.');
    return res.redirect(`/partes/${part.id}`);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listParts,
  showNewPart,
  createPart,
  showPart,
  showEditPart,
  updatePart,
  updatePartStatus,
};
