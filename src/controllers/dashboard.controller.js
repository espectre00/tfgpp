const dashboardModel = require('../models/dashboard.model');
const navigationService = require('../services/navigation.service');

async function showDashboard(req, res, next) {
  try {
    const [recentAnnouncements, relevantIncidents, todayAgenda, pendingConversations] = await Promise.all([
      dashboardModel.getRecentAnnouncements(6),
      dashboardModel.getRelevantIncidents(req.session.user.id, 6),
      dashboardModel.getTodayAgenda(req.session.user.id, 4),
      dashboardModel.getPendingConversations(req.session.user.id, 5),
    ]);

    res.render('dashboard/index', {
      pageTitle: 'Dashboard',
      recentAnnouncements,
      relevantIncidents,
      todayAgenda,
      pendingConversations,
    });
  } catch (error) {
    next(error);
  }
}

async function getTopbarNotifications(req, res, next) {
  try {
    const navigationCounts = {
      unreadConversationsCount: Number(res.locals.sidebarUnreadConversationsCount) || 0,
      unreadAnnouncementsCount: Number(res.locals.sidebarUnreadAnnouncementsCount) || 0,
      activeIncidentsCount: Number(res.locals.sidebarActiveIncidentsCount) || 0,
      pendingPartsCount: Number(res.locals.sidebarPendingPartsCount) || 0,
      topbarAttentionBaseCount: Number(res.locals.topbarAttentionBaseCount) || 0,
    };
    const notifications = await navigationService.getTopbarNotifications(req.session.user, navigationCounts);

    return res.json({
      ok: true,
      notifications,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  showDashboard,
  getTopbarNotifications,
};
