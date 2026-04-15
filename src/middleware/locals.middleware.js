function localsMiddleware(req, res, next) {
  res.locals.currentUser = req.session.user || null;
  res.locals.isAuthenticated = Boolean(req.session.user);
  res.locals.currentPath = req.path;
  next();
}

module.exports = {
  localsMiddleware,
};
