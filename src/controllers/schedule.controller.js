const { matchedData, validationResult } = require('express-validator');

const calendarService = require('../services/calendar.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parseId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function renderNotFound(res) {
  return res.status(404).render('errors/404', {
    pageTitle: 'Bloque de horario no encontrado',
  });
}

async function showOwnSchedule(req, res, next) {
  try {
    const data = await calendarService.getOwnScheduleData(req.session.user.id);

    return res.render('calendar/schedule/index', {
      pageTitle: 'Mi horario docente',
      section: 'schedule',
      scheduleUser: data.user,
      groupedBlocks: data.groupedBlocks,
      weekDays: data.weekDays,
      scheduleViewConfig: data.viewConfig,
      scheduleViewModel: data.viewModel,
      hourTicks: data.hourTicks,
    });
  } catch (error) {
    return next(error);
  }
}

async function showScheduleManagement(req, res, next) {
  try {
    const selectedUserId = Number.parseInt(req.query.userId, 10) || req.session.user.id;
    const data = await calendarService.getScheduleManagementData(selectedUserId);

    return res.render('calendar/schedule/manage', {
      pageTitle: 'Gestion del horario',
      section: 'schedule',
      users: data.users,
      scheduleUser: data.user,
      groupedBlocks: data.groupedBlocks,
      weekDays: data.weekDays,
    });
  } catch (error) {
    return next(error);
  }
}

async function showNewScheduleBlock(req, res, next) {
  try {
    const users = await calendarService.getScheduleSelectableUsers();
    const selectedUserId = req.query.userId || '';

    return res.render('calendar/schedule/new', {
      pageTitle: 'Nuevo bloque horario',
      section: 'schedule',
      values: {
        ...calendarService.getScheduleBlockFormValues(),
        userId: selectedUserId,
      },
      fieldErrors: {},
      users,
      weekDays: calendarService.WEEK_DAYS,
    });
  } catch (error) {
    return next(error);
  }
}

async function createScheduleBlock(req, res, next) {
  try {
    const users = await calendarService.getScheduleSelectableUsers();
    const errors = validationResult(req);
    const values = calendarService.getScheduleBlockFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('calendar/schedule/new', {
        pageTitle: 'Nuevo bloque horario',
        section: 'schedule',
        values,
        fieldErrors: getFieldErrors(req),
        users,
        weekDays: calendarService.WEEK_DAYS,
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await calendarService.createScheduleBlock(
      {
        ...data,
        classroom: '',
        userId: Number(data.userId),
        dayOfWeek: Number(data.dayOfWeek),
      },
      req.session.user
    );

    req.flash('success', 'El bloque horario se ha creado correctamente.');
    return res.redirect(`/calendario/horario/gestion?userId=${data.userId}`);
  } catch (error) {
    return next(error);
  }
}

async function showEditScheduleBlock(req, res, next) {
  try {
    const blockId = parseId(req.params.id);

    if (!blockId) {
      return renderNotFound(res);
    }

    const [block, users] = await Promise.all([
      calendarService.getScheduleBlockById(blockId),
      calendarService.getScheduleSelectableUsers(),
    ]);

    if (!block) {
      return renderNotFound(res);
    }

    return res.render('calendar/schedule/edit', {
      pageTitle: 'Editar bloque horario',
      section: 'schedule',
      block,
      values: calendarService.getScheduleBlockFormValues(block),
      fieldErrors: {},
      users,
      weekDays: calendarService.WEEK_DAYS,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateScheduleBlock(req, res, next) {
  try {
    const blockId = parseId(req.params.id);

    if (!blockId) {
      return renderNotFound(res);
    }

    const [block, users] = await Promise.all([
      calendarService.getScheduleBlockById(blockId),
      calendarService.getScheduleSelectableUsers(),
    ]);

    if (!block) {
      return renderNotFound(res);
    }

    const errors = validationResult(req);
    const values = calendarService.getScheduleBlockFormValues(req.body);

    if (!errors.isEmpty()) {
      return res.status(422).render('calendar/schedule/edit', {
        pageTitle: 'Editar bloque horario',
        section: 'schedule',
        block,
        values,
        fieldErrors: getFieldErrors(req),
        users,
        weekDays: calendarService.WEEK_DAYS,
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    await calendarService.updateScheduleBlock(blockId, {
      ...data,
      classroom: '',
      userId: Number(data.userId),
      dayOfWeek: Number(data.dayOfWeek),
    });

    req.flash('success', 'El bloque horario se ha actualizado correctamente.');
    return res.redirect(`/calendario/horario/gestion?userId=${data.userId}`);
  } catch (error) {
    return next(error);
  }
}

async function deleteScheduleBlock(req, res, next) {
  try {
    const blockId = parseId(req.params.id);

    if (!blockId) {
      return renderNotFound(res);
    }

    const block = await calendarService.getScheduleBlockById(blockId);

    if (!block) {
      return renderNotFound(res);
    }

    await calendarService.deleteScheduleBlock(blockId);

    req.flash('success', 'El bloque horario se ha eliminado correctamente.');
    return res.redirect(`/calendario/horario/gestion?userId=${block.user_id}`);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  showOwnSchedule,
  showScheduleManagement,
  showNewScheduleBlock,
  createScheduleBlock,
  showEditScheduleBlock,
  updateScheduleBlock,
  deleteScheduleBlock,
};
