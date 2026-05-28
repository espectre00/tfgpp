function errorMiddleware(error, req, res, next) {
  console.error(error);

  if (res.headersSent) {
    return next(error);
  }

  if (error && error.code === 'EBADCSRFTOKEN') {
    const acceptsJson = req.xhr || String(req.headers.accept || '').includes('application/json');

    if (acceptsJson) {
      return res.status(403).json({
        ok: false,
        error: error.message,
      });
    }

    if (req.flash) {
      req.flash('error', error.message);
    }

    const redirectPath = req.get('referer') || '/dashboard';
    return res.redirect(redirectPath);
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
    topbarAttentionBaseCount: 0,
    topbarUnreadConversationsCount: 0,
    topbarNotificationsEndpoint: '/dashboard/notificaciones',
    errorMessage:
      process.env.NODE_ENV === 'development'
        ? error.message
        : 'Se ha producido un error inesperado. Intentalo de nuevo mas tarde.',
  });
}

module.exports = {
  errorMiddleware,
};
