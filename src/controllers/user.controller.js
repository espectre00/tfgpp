const { matchedData, validationResult } = require('express-validator');

const userService = require('../services/user.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parseUserId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function renderUserNotFound(res) {
  return res.status(404).render('errors/404', {
    pageTitle: 'Usuario no encontrado',
  });
}

function renderUserCreate(res, values, fieldErrors) {
  return res.status(422).render('users/new', {
    pageTitle: 'Nuevo usuario',
    values,
    fieldErrors,
    roleOptions: userService.USER_ROLES,
  });
}

function renderUserEdit(res, user, values, fieldErrors, passwordValues = userService.getPasswordFormValues(), passwordErrors = {}) {
  return res.status(422).render('users/edit', {
    pageTitle: 'Editar usuario',
    user,
    values,
    fieldErrors,
    passwordValues,
    passwordErrors,
    roleOptions: userService.USER_ROLES,
  });
}

async function listUsers(req, res, next) {
  try {
    const { filters, stats, users } = await userService.getUserListData(req.query);

    return res.render('users/index', {
      pageTitle: 'Usuarios',
      filters,
      stats,
      users,
      roleOptions: userService.USER_ROLES,
    });
  } catch (error) {
    return next(error);
  }
}

function showNewUser(req, res) {
  return res.render('users/new', {
    pageTitle: 'Nuevo usuario',
    values: userService.getUserFormValues(),
    fieldErrors: {},
    roleOptions: userService.USER_ROLES,
  });
}

async function createUser(req, res, next) {
  try {
    const errors = validationResult(req);
    const values = userService.getUserFormValues(req.body);

    if (!errors.isEmpty()) {
      return renderUserCreate(res, values, getFieldErrors(req));
    }

    const data = matchedData(req, { locations: ['body'] });
    const conflict = await userService.validateUniqueUserFields({
      username: data.username,
      email: data.email,
    });

    if (conflict) {
      return renderUserCreate(res, values, {
        [conflict.field]: { msg: conflict.message },
      });
    }

    await userService.createUser({
      ...data,
      isActive: data.isActive === '0' ? 0 : 1,
    });

    req.flash('success', 'El usuario se ha creado correctamente.');
    return res.redirect('/usuarios');
  } catch (error) {
    return next(error);
  }
}

async function showEditUser(req, res, next) {
  try {
    const userId = parseUserId(req.params.id);

    if (!userId) {
      return renderUserNotFound(res);
    }

    const user = await userService.getUserById(userId);

    if (!user) {
      return renderUserNotFound(res);
    }

    return res.render('users/edit', {
      pageTitle: 'Editar usuario',
      user,
      values: userService.getUserFormValues(user),
      fieldErrors: {},
      passwordValues: userService.getPasswordFormValues(),
      passwordErrors: {},
      roleOptions: userService.USER_ROLES,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateUser(req, res, next) {
  try {
    const userId = parseUserId(req.params.id);

    if (!userId) {
      return renderUserNotFound(res);
    }

    const user = await userService.getUserById(userId);

    if (!user) {
      return renderUserNotFound(res);
    }

    const errors = validationResult(req);
    const values = userService.getUserFormValues(req.body);

    if (!errors.isEmpty()) {
      return renderUserEdit(res, user, values, getFieldErrors(req));
    }

    const data = matchedData(req, { locations: ['body'] });
    const conflict = await userService.validateUniqueUserFields({
      username: data.username,
      email: data.email,
      excludeId: userId,
    });

    if (conflict) {
      return renderUserEdit(res, user, values, {
        [conflict.field]: { msg: conflict.message },
      });
    }

    if (!userService.canChangeOwnAdminRole(user, req.session.user, data.role)) {
      return renderUserEdit(res, user, values, {
        role: { msg: 'No puedes cambiar tu propio rol de administrador.' },
      });
    }

    if (!userService.canChangeOwnActiveState(user, req.session.user, data.isActive)) {
      return renderUserEdit(res, user, values, {
        isActive: { msg: 'No puedes desactivar tu propia cuenta.' },
      });
    }

    await userService.updateUser(userId, {
      ...data,
      isActive: data.isActive === '0' ? 0 : 1,
    });

    if (userId === req.session.user.id) {
      req.session.user = {
        ...req.session.user,
        fullName: data.fullName,
        username: data.username,
        email: data.email,
      };
    }

    req.flash('success', 'El usuario se ha actualizado correctamente.');
    return res.redirect('/usuarios');
  } catch (error) {
    return next(error);
  }
}

async function toggleUserStatus(req, res, next) {
  try {
    const userId = parseUserId(req.params.id);

    if (!userId) {
      return renderUserNotFound(res);
    }

    const user = await userService.getUserById(userId);

    if (!user) {
      return renderUserNotFound(res);
    }

    const result = await userService.toggleUserStatus(user, req.session.user);

    if (result.error) {
      req.flash('error', result.error);
      return res.redirect('/usuarios');
    }

    req.flash('success', `El usuario ha sido ${result.nextStatus ? 'activado' : 'desactivado'} correctamente.`);
    return res.redirect('/usuarios');
  } catch (error) {
    return next(error);
  }
}

async function resetUserPassword(req, res, next) {
  try {
    const userId = parseUserId(req.params.id);

    if (!userId) {
      return renderUserNotFound(res);
    }

    const user = await userService.getUserById(userId);

    if (!user) {
      return renderUserNotFound(res);
    }

    const errors = validationResult(req);
    const passwordValues = userService.getPasswordFormValues(req.body);

    if (!errors.isEmpty()) {
      return renderUserEdit(
        res,
        user,
        userService.getUserFormValues(user),
        {},
        passwordValues,
        getFieldErrors(req)
      );
    }

    const data = matchedData(req, { locations: ['body'] });
    await userService.resetUserPassword(userId, data.newPassword);

    req.flash('success', 'La contraseña se ha restablecido correctamente.');
    return res.redirect(`/usuarios/${userId}/editar`);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  listUsers,
  showNewUser,
  createUser,
  showEditUser,
  updateUser,
  toggleUserStatus,
  resetUserPassword,
};
