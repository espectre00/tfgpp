function flashMiddleware(req, res, next) {
  function normalizeFlashPayload(type, payload) {
    if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
      const action = payload.action && typeof payload.action === 'object'
        ? {
            label: typeof payload.action.label === 'string' ? payload.action.label.trim() : '',
            href: typeof payload.action.href === 'string' ? payload.action.href.trim() : '',
            method: String(payload.action.method || 'get').trim().toLowerCase() === 'post' ? 'post' : 'get',
            fields: payload.action.fields && typeof payload.action.fields === 'object' ? payload.action.fields : {},
          }
        : null;

      return {
        type,
        title: typeof payload.title === 'string' ? payload.title.trim() : '',
        message: typeof payload.message === 'string' ? payload.message.trim() : '',
        action: action && action.label && action.href ? action : null,
      };
    }

    return {
      type,
      title: '',
      message: String(payload || '').trim(),
      action: null,
    };
  }

  req.flash = (type, message) => {
    if (!req.session.flash) {
      req.session.flash = [];
    }

    req.session.flash.push(normalizeFlashPayload(type, message));
  };

  res.locals.flashMessages = req.session.flash || [];
  delete req.session.flash;

  next();
}

module.exports = {
  flashMiddleware,
};
