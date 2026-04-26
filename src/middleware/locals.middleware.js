const navigationService = require('../services/navigation.service');
const centerSettingsService = require('../services/center-settings.service');

function localsMiddleware(req, res, next) {
  res.locals.currentPath = req.path;
  res.locals.currentUser = null;
  res.locals.isAuthenticated = false;
  res.locals.realtimeClientConfig = null;
  res.locals.sidebarUnreadConversationsCount = 0;
  res.locals.sidebarActiveIncidentsCount = 0;
  res.locals.sidebarUnreadAnnouncementsCount = 0;
  res.locals.sidebarPendingPartsCount = 0;
  res.locals.topbarAttentionBaseCount = 0;
  res.locals.topbarUnreadConversationsCount = 0;
  res.locals.topbarNotificationsEndpoint = '/dashboard/notificaciones';
  res.locals.centerSettings = centerSettingsService.DEFAULT_CENTER_SETTINGS;
  res.locals.appName = centerSettingsService.DEFAULT_CENTER_SETTINGS.centerName;
  res.locals.brandLogoUrl = centerSettingsService.getBrandAssetFallbackUrl();
  res.locals.faviconUrl = centerSettingsService.getBrandAssetFallbackUrl();
  res.locals.centerSettingsCssText = centerSettingsService.buildCenterSettingsCss(centerSettingsService.DEFAULT_CENTER_SETTINGS);

  (async () => {
    const centerSettings = await centerSettingsService.getCenterSettings();

    res.locals.centerSettings = centerSettings;
    res.locals.appName = centerSettings.centerName;
    res.locals.brandLogoUrl = centerSettings.brandLogoUrl;
    res.locals.faviconUrl = centerSettings.faviconUrl;
    res.locals.centerSettingsCssText = centerSettings.cssText;

    if (!req.session.user) {
      return next();
    }

    const currentUser = await navigationService.hydrateSessionUser(req);

    if (!currentUser) {
      return next();
    }

    const navigationCounts = await navigationService.getNavigationCounts(currentUser);

    res.locals.currentUser = currentUser;
    res.locals.isAuthenticated = true;
    res.locals.realtimeClientConfig = navigationCounts.realtimeClientConfig;
    res.locals.sidebarUnreadConversationsCount = navigationCounts.unreadConversationsCount;
    res.locals.sidebarActiveIncidentsCount = navigationCounts.activeIncidentsCount;
    res.locals.sidebarUnreadAnnouncementsCount = navigationCounts.unreadAnnouncementsCount;
    res.locals.sidebarPendingPartsCount = navigationCounts.pendingPartsCount;
    res.locals.topbarAttentionBaseCount = navigationCounts.topbarAttentionBaseCount;
    res.locals.topbarUnreadConversationsCount = navigationCounts.unreadConversationsCount;
    return next();
  })().catch(next);
}

module.exports = {
  localsMiddleware,
};
