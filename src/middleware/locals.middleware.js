const userModel = require('../models/user.model');
const realtimeService = require('../services/realtime.service');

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

  if (!req.session.user) {
    res.locals.currentUser = null;
    res.locals.isAuthenticated = false;
    return next();
  }

  (async () => {
    const currentUser = await userModel.findById(req.session.user.id);

    if (currentUser && currentUser.is_active) {
      const sessionUser = mapSessionUser(currentUser);
      req.session.user = sessionUser;
      res.locals.currentUser = sessionUser;
      res.locals.isAuthenticated = true;
      res.locals.realtimeClientConfig = realtimeService.getClientConfig();
      return next();
    }

    const fallbackUser = await userModel.findByIdentity(req.session.user.username || req.session.user.email || '');

    if (fallbackUser && fallbackUser.is_active) {
      const sessionUser = mapSessionUser(fallbackUser);
      req.session.user = sessionUser;
      res.locals.currentUser = sessionUser;
      res.locals.isAuthenticated = true;
      res.locals.realtimeClientConfig = realtimeService.getClientConfig();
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
