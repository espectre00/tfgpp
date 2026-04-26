function errorMiddleware(error, req, res, next) {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  const currentUser = req.session && req.session.user ? req.session.user : null;
  const isAuthenticated = Boolean(currentUser);
  const layout = isAuthenticated ? 'layouts/main' : 'layouts/auth';

  res.status(500).render('errors/500', {
    layout,
    currentUser,
    currentPath: req.path || '',
    isAuthenticated,
    pageTitle: 'Error interno',
    realtimeClientConfig: null,
    sidebarUnreadConversationsCount: 0,
    sidebarUnreadAnnouncementsCount: 0,
    sidebarActiveIncidentsCount: 0,
    topbarNotifications: {
      attentionBaseCount: 0,
      unreadConversationsCount: 0,
      recentAnnouncements: [],
      relevantIncidents: [],
      agendaItems: [],
      pendingConversations: [],
    },
    errorMessage:
      process.env.NODE_ENV === 'development'
        ? error.message
        : 'Se ha producido un error inesperado. Intentalo de nuevo mas tarde.',
  });
}

module.exports = {
  errorMiddleware,
};
