const express = require('express');
const multer = require('multer');

const userController = require('../controllers/user.controller');
const { multipartCsrfMiddleware } = require('../middleware/csrf.middleware');
const { requireAdmin } = require('../middleware/role.middleware');
const { requireAuth } = require('../middleware/auth.middleware');
const {
  createUserValidator,
  updateUserValidator,
  resetPasswordValidator,
} = require('../validators/user.validators');

const router = express.Router();
const profilePhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter(req, file, callback) {
    if (!file || !file.mimetype) {
      callback(new Error('INVALID_MIME_TYPE'));
      return;
    }

    const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new Error('INVALID_MIME_TYPE'));
      return;
    }

    callback(null, true);
  },
});

function getBackPath(req) {
  const fallback = '/dashboard';
  const referer = req.get('referer');

  if (!referer || typeof referer !== 'string') {
    return fallback;
  }

  try {
    const parsed = new URL(referer);
    return parsed.pathname ? `${parsed.pathname}${parsed.search || ''}` : fallback;
  } catch (error) {
    return referer.startsWith('/') ? referer : fallback;
  }
}

function handleProfilePhotoUpload(req, res, next) {
  req.profilePhotoBackPath = getBackPath(req);

  profilePhotoUpload.single('profilePhoto')(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error.code === 'LIMIT_FILE_SIZE') {
      req.flash('error', 'La imagen supera el tamano maximo permitido (5 MB).');
    } else if (error.message === 'INVALID_MIME_TYPE') {
      req.flash('error', 'Solo se permiten imagenes JPG, PNG o WEBP.');
    } else {
      req.flash('error', 'No se pudo procesar el archivo seleccionado.');
    }

    return res.redirect(req.profilePhotoBackPath || '/dashboard');
  });
}

router.post('/perfil/foto', requireAuth, handleProfilePhotoUpload, multipartCsrfMiddleware, userController.updateOwnProfilePhoto);
router.get('/perfil/foto/:id/v/:version', requireAuth, userController.serveProfilePhoto);

router.use('/usuarios', requireAdmin);

router.get('/usuarios', userController.listUsers);
router.get('/usuarios/nuevo', userController.showNewUser);
router.post('/usuarios', createUserValidator, userController.createUser);
router.get('/usuarios/:id/editar', userController.showEditUser);
router.post('/usuarios/:id', updateUserValidator, userController.updateUser);
router.post('/usuarios/:id/toggle', userController.toggleUserStatus);
router.post('/usuarios/:id/reset-password', resetPasswordValidator, userController.resetUserPassword);

module.exports = router;
