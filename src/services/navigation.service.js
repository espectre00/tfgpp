const userModel = require('../models/user.model');
const dashboardModel = require('../models/dashboard.model');
const realtimeService = require('./realtime.service');
const chatService = require('./chat.service');
const incidentService = require('./incident.service');
const partService = require('./part.service');
const announcementService = require('./announcement.service');

const SESSION_USER_REFRESH_MS = Math.max(Number(process.env.SESSION_USER_REFRESH_MS) || 60000, 0);

function mapSessionUser(user) {
  return {
    id: user.id,
    fullName: user.full_name,
    username: user.username,
    email: user.email,
    role: user.role,
    canViewManagementDashboard: Boolean(user.can_view_management_dashboard),
    profilePhotoUrl: user.profile_photo_url || null,
  };
}

function getSessionVerificationState(req) {
  const verifiedAt = Number(req.session.userVerifiedAt) || 0;
  return {
    verifiedAt,
    isFresh: verifiedAt > 0 && Date.now() - verifiedAt < SESSION_USER_REFRESH_MS,
  };
}

function setVerifiedSessionUser(req, sessionUser) {
  req.session.user = sessionUser;
  req.session.userVerifiedAt = Date.now();
  return sessionUser;
}

function clearSessionUser(req) {
  req.session.user = null;
  req.session.userVerifiedAt = null;
}

async function hydrateSessionUser(req) {
  if (!req.session.user) {
    return null;
  }

  const { isFresh } = getSessionVerificationState(req);

  if (isFresh) {
    return req.session.user;
  }

  if (req.session.user.id) {
    const currentUser = await userModel.findById(req.session.user.id);

    if (currentUser && currentUser.is_active) {
      return setVerifiedSessionUser(req, mapSessionUser(currentUser));
    }
  }

  const fallbackIdentity = req.session.user.username || req.session.user.email || '';

  if (fallbackIdentity) {
    const fallbackUser = await userModel.findByIdentity(fallbackIdentity);

    if (fallbackUser && fallbackUser.is_active) {
      return setVerifiedSessionUser(req, mapSessionUser(fallbackUser));
    }
  }

  clearSessionUser(req);
  return null;
}

async function getNavigationCounts(currentUser) {
  const userId = currentUser && currentUser.id;
  const [unreadConversationsCount, unreadAnnouncementsCount, incidentStats, pendingPartsCount] = await Promise.all([
    chatService.getUnreadConversationCount(userId),
    announcementService.getUnreadAnnouncementCount(userId),
    incidentService.getIncidentStatsSummary(),
    partService.getPendingPartsCount(currentUser),
  ]);

  const activeIncidentsCount = incidentStats.activeCount;

  return {
    unreadConversationsCount,
    unreadAnnouncementsCount,
    activeIncidentsCount,
    pendingPartsCount,
    topbarAttentionBaseCount: unreadAnnouncementsCount + activeIncidentsCount + pendingPartsCount,
    realtimeClientConfig: realtimeService.getClientConfig(),
  };
}

async function getTopbarNotifications(currentUser, navigationCounts = null) {
  const counts = navigationCounts || await getNavigationCounts(currentUser);
  const [recentAnnouncements, relevantIncidents, todayAgenda, pendingConversations, pendingParts] = await Promise.all([
    dashboardModel.getRecentAnnouncements(3),
    dashboardModel.getRelevantIncidents(currentUser.id, 3),
    dashboardModel.getTodayAgenda(currentUser.id, 4),
    dashboardModel.getPendingConversations(currentUser.id, 3),
    partService.getPendingPartsForNotifications(currentUser, 3),
  ]);

  const agendaItems = Array.isArray(todayAgenda && todayAgenda.items) ? todayAgenda.items.slice(0, 3) : [];

  return {
    totalAttentionCount: counts.topbarAttentionBaseCount + counts.unreadConversationsCount,
    attentionBaseCount: counts.topbarAttentionBaseCount,
    unreadConversationsCount: counts.unreadConversationsCount,
    unreadAnnouncementsCount: counts.unreadAnnouncementsCount,
    activeIncidentsCount: counts.activeIncidentsCount,
    pendingPartsCount: counts.pendingPartsCount,
    recentAnnouncements,
    relevantIncidents,
    pendingParts,
    agendaItems,
    pendingConversations,
  };
}

module.exports = {
  clearSessionUser,
  getNavigationCounts,
  getTopbarNotifications,
  hydrateSessionUser,
  mapSessionUser,
};
