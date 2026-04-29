function requireRoles(roles) {
  const allowedRoles = Array.isArray(roles) ? roles.filter(Boolean) : [];

  return function roleGuard(req, res, next) {
    if (!req.session.user) {
      req.flash('error', 'Debes iniciar sesión para continuar.');
      return res.redirect('/login');
    }

    if (!allowedRoles.includes(req.session.user.role)) {
      req.flash('error', 'No tienes permisos para realizar esta acción.');
      return res.redirect('/dashboard');
    }

    return next();
  };
}

function requireManagementDashboardAccess(req, res, next) {
  if (!req.session.user) {
    req.flash('error', 'Debes iniciar sesión para continuar.');
    return res.redirect('/login');
  }

  if (!req.session.user.canViewManagementDashboard) {
    req.flash('error', 'No tienes permisos para acceder al panel de dirección.');
    return res.redirect('/dashboard');
  }

  return next();
}

const requireAdmin = requireRoles(['admin']);
const requireAdminOrTeacher = requireRoles(['admin', 'profesor']);

module.exports = {
  requireRoles,
  requireAdmin,
  requireAdminOrTeacher,
  requireManagementDashboardAccess,
};
