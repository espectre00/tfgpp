const { matchedData, validationResult } = require('express-validator');

const userService = require('../services/user.service');
const profilePhotoService = require('../services/profile-photo.service');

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

function isUsersRoleConstraintError(error) {
  const message = String(error && error.message ? error.message : '').toLowerCase();
  return (
    Boolean(error && error.code === '23514') &&
    (String(error.constraint || '') === 'users_role_check' || message.includes('users_role_check'))
  );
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
    data.canViewManagementDashboard = req.body.canViewManagementDashboard === '1' ? '1' : '0';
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
      canViewManagementDashboard: data.canViewManagementDashboard === '1' ? 1 : 0,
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
    data.canViewManagementDashboard = req.body.canViewManagementDashboard === '1' ? '1' : '0';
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
      canViewManagementDashboard: data.canViewManagementDashboard === '1' ? 1 : 0,
    });

    if (userId === req.session.user.id) {
      req.session.user = {
        ...req.session.user,
        fullName: data.fullName,
        username: data.username,
        email: data.email,
        role: data.role,
        canViewManagementDashboard: data.canViewManagementDashboard === '1',
      };
      req.session.userVerifiedAt = Date.now();
    }

    req.flash('success', 'El usuario se ha actualizado correctamente.');
    return res.redirect('/usuarios');
  } catch (error) {
    if (isUsersRoleConstraintError(error)) {
      const userId = parseUserId(req.params.id);
      const user = userId ? await userService.getUserById(userId) : null;

      if (user) {
        return renderUserEdit(res, user, userService.getUserFormValues(req.body), {
          role: {
            msg: 'La base de datos no admite todavía el rol seleccionado. Aplica la migración de roles y vuelve a intentarlo.',
          },
        });
      }
    }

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

async function updateOwnProfilePhoto(req, res, next) {
  try {
    const backPath = req.profilePhotoBackPath || '/dashboard';

    if (!req.session.user || !req.session.user.id) {
      req.flash('error', 'Debes iniciar sesión para actualizar la foto de perfil.');
      return res.redirect('/login');
    }

    if (!req.file) {
      req.flash('error', 'Debes seleccionar una imagen para actualizar la foto de perfil.');
      return res.redirect(backPath);
    }

    const currentUser = await userService.getUserById(req.session.user.id);

    if (!currentUser || !currentUser.is_active) {
      req.session.user = null;
      req.flash('error', 'No se pudo actualizar la foto de perfil. Inicia sesión de nuevo.');
      return res.redirect('/login');
    }

    const validatedPhoto = profilePhotoService.validateProfilePhoto(req.file);

    if (validatedPhoto.error) {
      req.flash('error', validatedPhoto.error);
      return res.redirect(backPath);
    }

    const updatedUser = await userService.updateUserProfilePhoto(
      currentUser.id,
      validatedPhoto.mimeType,
      validatedPhoto.photoBuffer
    );

    const nextProfilePhotoUrl = updatedUser && updatedUser.profile_photo_url
      ? updatedUser.profile_photo_url
      : profilePhotoService.getProfilePhotoPublicUrl(currentUser.id);

    req.session.user = {
      ...req.session.user,
      profilePhotoUrl: nextProfilePhotoUrl,
    };
    req.session.userVerifiedAt = Date.now();

    req.flash('success', 'La foto de perfil se ha actualizado correctamente.');
    return res.redirect(backPath);
  } catch (error) {
    return next(error);
  }
}

async function serveProfilePhoto(req, res, next) {
  try {
    const userId = parseUserId(req.params.id);

    if (!userId) {
      return res.status(404).end();
    }

    const photoRow = await userService.getUserProfilePhotoById(userId);

    if (!photoRow || !photoRow.profile_photo_data || !photoRow.profile_photo_mime_type) {
      return res.status(404).end();
    }

    if (!photoRow.is_active) {
      return res.status(404).end();
    }

    const mimeType = String(photoRow.profile_photo_mime_type || '').trim().toLowerCase();

    if (!mimeType) {
      return res.status(404).end();
    }

    res.set('Content-Type', mimeType);
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(photoRow.profile_photo_data);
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
  updateOwnProfilePhoto,
  serveProfilePhoto,
};
