function requireAuth(req, res, next) {
  if (!req.session.user) {
    req.flash('error', 'Debes iniciar sesion para continuar.');
    return res.redirect('/login');
  }

  return next();
}

function requireGuest(req, res, next) {
  if (req.session.user) {
    return res.redirect('/dashboard');
  }

  return next();
}

module.exports = {
  requireAuth,
  requireGuest,
};
