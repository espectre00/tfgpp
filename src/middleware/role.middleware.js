function requireAdmin(req, res, next) {
  if (!req.session.user) {
    req.flash('error', 'Debes iniciar sesion para continuar.');
    return res.redirect('/login');
  }

  if (req.session.user.role !== 'admin') {
    req.flash('error', 'No tienes permisos para realizar esta accion.');
    return res.redirect('/dashboard');
  }

  return next();
}

module.exports = {
  requireAdmin,
};
