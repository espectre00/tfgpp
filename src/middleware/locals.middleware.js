const userModel = require('../models/user.model');
const dashboardModel = require('../models/dashboard.model');
const realtimeService = require('../services/realtime.service');
const chatService = require('../services/chat.service');
const incidentService = require('../services/incident.service');
const announcementService = require('../services/announcement.service');

function mapSessionUser(user) {
  return {
    id: user.id,
    fullName: user.full_name,
    username: user.username,
    email: user.email,
    role: user.role,
    profilePhotoUrl: user.profile_photo_url || null,
  };
}

function localsMiddleware(req, res, next) {
  res.locals.currentPath = req.path;
  res.locals.realtimeClientConfig = null;
  res.locals.sidebarUnreadConversationsCount = 0;
  res.locals.sidebarActiveIncidentsCount = 0;
  res.locals.sidebarUnreadAnnouncementsCount = 0;
  res.locals.topbarNotifications = {
    attentionBaseCount: 0,
    unreadConversationsCount: 0,
    recentAnnouncements: [],
    relevantIncidents: [],
    agendaItems: [],
    pendingConversations: [],
  };

  if (!req.session.user) {
    res.locals.currentUser = null;
    res.locals.isAuthenticated = false;
    return next();
  }

  (async () => {
    const currentUser = await userModel.findById(req.session.user.id);

    if (currentUser && currentUser.is_active) {
      const sessionUser = mapSessionUser(currentUser);
      const [
        unreadConversationsCount,
        unreadAnnouncementsCount,
        incidentStats,
        recentAnnouncements,
        relevantIncidents,
        todayAgenda,
        pendingConversations,
      ] = await Promise.all([
        chatService.getUnreadConversationCount(sessionUser.id),
        announcementService.getUnreadAnnouncementCount(sessionUser.id),
        incidentService.getIncidentStatsSummary(),
        dashboardModel.getRecentAnnouncements(3),
        dashboardModel.getRelevantIncidents(sessionUser.id, 3),
        dashboardModel.getTodayAgenda(sessionUser.id, 4),
        dashboardModel.getPendingConversations(sessionUser.id, 3),
      ]);
      const agendaItems = Array.isArray(todayAgenda && todayAgenda.items) ? todayAgenda.items.slice(0, 3) : [];
      const highlightedAgendaCount = agendaItems.filter((item) => item && (item.isUpcomingWindow || item.isOngoing)).length;

      req.session.user = sessionUser;
      res.locals.currentUser = sessionUser;
      res.locals.isAuthenticated = true;
      res.locals.realtimeClientConfig = realtimeService.getClientConfig();
      res.locals.sidebarUnreadConversationsCount = unreadConversationsCount;
      res.locals.sidebarActiveIncidentsCount = incidentStats.activeCount;
      res.locals.sidebarUnreadAnnouncementsCount = unreadAnnouncementsCount;
      res.locals.topbarNotifications = {
        attentionBaseCount: relevantIncidents.length + highlightedAgendaCount,
        unreadConversationsCount,
        recentAnnouncements,
        relevantIncidents,
        agendaItems,
        pendingConversations,
      };
      return next();
    }

    const fallbackUser = await userModel.findByIdentity(req.session.user.username || req.session.user.email || '');

    if (fallbackUser && fallbackUser.is_active) {
      const sessionUser = mapSessionUser(fallbackUser);
      const [
        unreadConversationsCount,
        unreadAnnouncementsCount,
        incidentStats,
        recentAnnouncements,
        relevantIncidents,
        todayAgenda,
        pendingConversations,
      ] = await Promise.all([
        chatService.getUnreadConversationCount(sessionUser.id),
        announcementService.getUnreadAnnouncementCount(sessionUser.id),
        incidentService.getIncidentStatsSummary(),
        dashboardModel.getRecentAnnouncements(3),
        dashboardModel.getRelevantIncidents(sessionUser.id, 3),
        dashboardModel.getTodayAgenda(sessionUser.id, 4),
        dashboardModel.getPendingConversations(sessionUser.id, 3),
      ]);
      const agendaItems = Array.isArray(todayAgenda && todayAgenda.items) ? todayAgenda.items.slice(0, 3) : [];
      const highlightedAgendaCount = agendaItems.filter((item) => item && (item.isUpcomingWindow || item.isOngoing)).length;

      req.session.user = sessionUser;
      res.locals.currentUser = sessionUser;
      res.locals.isAuthenticated = true;
      res.locals.realtimeClientConfig = realtimeService.getClientConfig();
      res.locals.sidebarUnreadConversationsCount = unreadConversationsCount;
      res.locals.sidebarActiveIncidentsCount = incidentStats.activeCount;
      res.locals.sidebarUnreadAnnouncementsCount = unreadAnnouncementsCount;
      res.locals.topbarNotifications = {
        attentionBaseCount: relevantIncidents.length + highlightedAgendaCount,
        unreadConversationsCount,
        recentAnnouncements,
        relevantIncidents,
        agendaItems,
        pendingConversations,
      };
      return next();
    }

    req.session.user = null;
    res.locals.currentUser = null;
    res.locals.isAuthenticated = false;
    return next();
  })().catch(next);
}

module.exports = {
  localsMiddleware,
};
