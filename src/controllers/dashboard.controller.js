const dashboardModel = require('../models/dashboard.model');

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

module.exports = {
  showDashboard,
};
