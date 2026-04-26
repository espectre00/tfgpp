const navigationService = require('../services/navigation.service');

function localsMiddleware(req, res, next) {
  res.locals.currentPath = req.path;
  res.locals.currentUser = null;
  res.locals.isAuthenticated = false;
  res.locals.realtimeClientConfig = null;
  res.locals.sidebarUnreadConversationsCount = 0;
  res.locals.sidebarActiveIncidentsCount = 0;
  res.locals.sidebarUnreadAnnouncementsCount = 0;
  res.locals.topbarAttentionBaseCount = 0;
  res.locals.topbarUnreadConversationsCount = 0;
  res.locals.topbarNotificationsEndpoint = '/dashboard/notificaciones';

  if (!req.session.user) {
    return next();
  }

  (async () => {
    const currentUser = await navigationService.hydrateSessionUser(req);

    if (!currentUser) {
      return next();
    }

    const navigationCounts = await navigationService.getNavigationCounts(currentUser.id);

    res.locals.currentUser = currentUser;
    res.locals.isAuthenticated = true;
    res.locals.realtimeClientConfig = navigationCounts.realtimeClientConfig;
    res.locals.sidebarUnreadConversationsCount = navigationCounts.unreadConversationsCount;
    res.locals.sidebarActiveIncidentsCount = navigationCounts.activeIncidentsCount;
    res.locals.sidebarUnreadAnnouncementsCount = navigationCounts.unreadAnnouncementsCount;
    res.locals.topbarAttentionBaseCount = navigationCounts.topbarAttentionBaseCount;
    res.locals.topbarUnreadConversationsCount = navigationCounts.unreadConversationsCount;
    return next();
  })().catch(next);
}

module.exports = {
  localsMiddleware,
};
