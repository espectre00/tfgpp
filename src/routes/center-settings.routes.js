const express = require('express');
const multer = require('multer');

const centerSettingsController = require('../controllers/center-settings.controller');
const { multipartCsrfMiddleware } = require('../middleware/csrf.middleware');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/role.middleware');

const router = express.Router();
const centerSettingsUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter(req, file, callback) {
    if (!file || !file.mimetype) {
      const error = new Error('INVALID_MIME_TYPE');
      error.field = file && file.fieldname ? file.fieldname : 'brandLogo';
      callback(error);
      return;
    }

    const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

    if (!allowedMimeTypes.has(file.mimetype)) {
      const error = new Error('INVALID_MIME_TYPE');
      error.field = file.fieldname || 'brandLogo';
      callback(error);
      return;
    }

    callback(null, true);
  },
});

function handleCenterSettingsUpload(req, res, next) {
  centerSettingsUpload.fields([
    { name: 'brandLogo', maxCount: 1 },
    { name: 'favicon', maxCount: 1 },
  ])(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error.code === 'LIMIT_FILE_SIZE') {
      req.centerSettingsUploadError = {
        field: error.field || 'brandLogo',
        message: 'Los archivos no pueden superar 5 MB.',
      };
      return next();
    }

    if (error.message === 'INVALID_MIME_TYPE') {
      req.centerSettingsUploadError = {
        field: error.field || 'brandLogo',
        message: error.field === 'favicon' ? 'El favicon solo admite imagenes PNG o WEBP.' : 'Solo se permiten imagenes JPG, PNG o WEBP.',
      };
      return next();
    }

    req.centerSettingsUploadError = {
      field: error.field || 'brandLogo',
      message: 'No se pudo procesar el archivo seleccionado.',
    };
    return next();
  });
}

router.get('/centro/logo/v/:version', centerSettingsController.serveBrandLogo);
router.get('/centro/favicon/v/:version', centerSettingsController.serveFavicon);

router.use('/admin/centro', requireAuth, requireAdmin);
router.get('/admin/centro', centerSettingsController.showCenterSettings);
router.post('/admin/centro', handleCenterSettingsUpload, multipartCsrfMiddleware, centerSettingsController.updateCenterSettings);

module.exports = router;
