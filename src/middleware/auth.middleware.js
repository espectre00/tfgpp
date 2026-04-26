function requireAuth(req, res, next) {
  if (!req.session.user) {
    req.flash('error', 'Debes iniciar sesión para continuar.');
    return res.redirect('/login');
  }

  return next();
}

function requireAuthApi(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({
      ok: false,
      error: 'Debes iniciar sesión para continuar.',
    });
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
  requireAuthApi,
  requireGuest,
};
