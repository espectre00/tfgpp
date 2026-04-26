const centerSettingsService = require('../services/center-settings.service');

function mapErrorToFieldErrors(error) {
  if (!error || !error.isValidationError || !error.field) {
    return {};
  }

  return {
    [error.field]: {
      msg: error.message,
    },
  };
}

async function renderCenterSettingsPage(
  res,
  {
    values = null,
    fieldErrors = {},
    statusCode = 200,
  } = {}
) {
  const currentSettings = await centerSettingsService.getCenterSettings();
  const formValues = values || centerSettingsService.buildFormValues(currentSettings, currentSettings);

  return res.status(statusCode).render('center-settings/index', {
    pageTitle: 'Centro y apariencia',
    currentSettings,
    values: formValues,
    fieldErrors,
    paletteGroups: centerSettingsService.getCenterSettingsThemeGroups(),
    previewCssText: centerSettingsService.buildCenterSettingsCss({
      ...currentSettings,
      ...formValues,
    }),
    fallbackBrandAssetUrl: centerSettingsService.getBrandAssetFallbackUrl(),
  });
}

async function showCenterSettings(req, res, next) {
  try {
    return renderCenterSettingsPage(res);
  } catch (error) {
    return next(error);
  }
}

async function updateCenterSettings(req, res, next) {
  try {
    if (req.centerSettingsUploadError) {
      const currentSettings = await centerSettingsService.getCenterSettings();
      return renderCenterSettingsPage(res, {
        values: centerSettingsService.buildFormValues(req.body, currentSettings),
        fieldErrors: {
          [req.centerSettingsUploadError.field]: {
            msg: req.centerSettingsUploadError.message,
          },
        },
        statusCode: 422,
      });
    }

    await centerSettingsService.updateCenterSettings(req.body, req.files || {});
    req.flash('success', 'La configuracion del centro se ha actualizado correctamente.');
    return res.redirect('/admin/centro');
  } catch (error) {
    if (error && error.isValidationError) {
      const currentSettings = await centerSettingsService.getCenterSettings();
      return renderCenterSettingsPage(res, {
        values: centerSettingsService.buildFormValues(req.body, currentSettings),
        fieldErrors: mapErrorToFieldErrors(error),
        statusCode: 422,
      });
    }

    return next(error);
  }
}

async function serveBrandLogo(req, res, next) {
  try {
    const response = await centerSettingsService.getBrandLogoResponse();

    if (!response) {
      return res.status(404).end();
    }

    res.set('Content-Type', String(response.mimeType || 'application/octet-stream'));
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(response.buffer);
  } catch (error) {
    return next(error);
  }
}

async function serveFavicon(req, res, next) {
  try {
    const response = await centerSettingsService.getFaviconResponse();

    if (!response) {
      return res.status(404).end();
    }

    res.set('Content-Type', String(response.mimeType || 'application/octet-stream'));
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    return res.send(response.buffer);
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  showCenterSettings,
  updateCenterSettings,
  serveBrandLogo,
  serveFavicon,
};
