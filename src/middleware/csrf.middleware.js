const crypto = require('crypto');

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const CSRF_BODY_FIELD = '_csrf';
const CSRF_HEADER_NAMES = ['x-csrf-token', 'csrf-token'];

class CsrfError extends Error {
  constructor(message = 'La sesion de seguridad del formulario ha caducado. Vuelve a intentarlo.') {
    super(message);
    this.name = 'CsrfError';
    this.code = 'EBADCSRFTOKEN';
    this.statusCode = 403;
  }
}

function isMutatingRequest(req) {
  return MUTATING_METHODS.has(String(req.method || '').toUpperCase());
}

function isMultipartRequest(req) {
  return String(req.headers['content-type'] || '').toLowerCase().includes('multipart/form-data');
}

function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

function ensureSessionCsrfToken(req) {
  if (!req.session) {
    return '';
  }

  if (!req.session.csrfToken) {
    req.session.csrfToken = generateCsrfToken();
  }

  return req.session.csrfToken;
}

function getRequestCsrfToken(req) {
  if (req.body && typeof req.body === 'object' && req.body[CSRF_BODY_FIELD]) {
    return String(req.body[CSRF_BODY_FIELD]);
  }

  for (const headerName of CSRF_HEADER_NAMES) {
    const headerValue = req.get(headerName);
    if (headerValue) {
      return String(headerValue);
    }
  }

  return '';
}

function tokensMatch(expectedToken, receivedToken) {
  if (!expectedToken || !receivedToken) {
    return false;
  }

  const expectedBuffer = Buffer.from(String(expectedToken));
  const receivedBuffer = Buffer.from(String(receivedToken));

  if (expectedBuffer.length !== receivedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}

function validateCsrfRequest(req) {
  const expectedToken = ensureSessionCsrfToken(req);
  const receivedToken = getRequestCsrfToken(req);

  if (!tokensMatch(expectedToken, receivedToken)) {
    throw new CsrfError();
  }

  return true;
}

function csrfMiddleware(req, res, next) {
  const csrfToken = ensureSessionCsrfToken(req);

  req.csrfToken = csrfToken;
  res.locals.csrfToken = csrfToken;
  res.locals.csrfField = `<input type="hidden" name="${CSRF_BODY_FIELD}" value="${csrfToken}" />`;

  if (!isMutatingRequest(req)) {
    return next();
  }

  if (isMultipartRequest(req)) {
    return next();
  }

  try {
    validateCsrfRequest(req);
    return next();
  } catch (error) {
    return next(error);
  }
}

function multipartCsrfMiddleware(req, res, next) {
  try {
    validateCsrfRequest(req);
    return next();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  CSRF_BODY_FIELD,
  CsrfError,
  csrfMiddleware,
  multipartCsrfMiddleware,
};
