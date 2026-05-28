const session = require('express-session');
const connectPgSimple = require('connect-pg-simple');

const { createPostgresPool, getPostgresPool } = require('../database/connection');

const PostgresStore = connectPgSimple(session);

let sessionPool;

function normalizeBooleanConfig(value) {
  const normalizedValue = String(value || '').trim().toLowerCase();

  if (normalizedValue === 'true' || normalizedValue === '1') {
    return true;
  }

  if (normalizedValue === 'false' || normalizedValue === '0') {
    return false;
  }

  return null;
}

function resolveSessionSecret() {
  const configuredSecret = String(process.env.SESSION_SECRET || '').trim();

  if (configuredSecret) {
    return configuredSecret;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET es obligatorio cuando NODE_ENV=production.');
  }

  const fallbackSecret = 'desarrollo-no-seguro';
  console.warn('[session] SESSION_SECRET no configurado. Se usa un fallback inseguro solo para desarrollo local.');
  return fallbackSecret;
}

function resolveSessionCookieSecure() {
  const explicitValue = normalizeBooleanConfig(process.env.SESSION_COOKIE_SECURE);

  if (explicitValue !== null) {
    return explicitValue;
  }

  return process.env.NODE_ENV === 'production';
}

function getSessionStoreDialect() {
  return 'postgres';
}

function getSessionDatabaseUrl() {
  return process.env.SESSION_DATABASE_URL || process.env.DATABASE_URL;
}

function getSessionStore() {
  if (!sessionPool) {
    const sessionDatabaseUrl = getSessionDatabaseUrl();

    if (!sessionDatabaseUrl) {
      throw new Error('SESSION_DATABASE_URL o DATABASE_URL son obligatorios para las sesiones en Postgres.');
    }

    sessionPool =
      !process.env.SESSION_DATABASE_URL
        ? getPostgresPool()
        : createPostgresPool({
            connectionString: sessionDatabaseUrl,
            max: Number(process.env.SESSION_DATABASE_POOL_MAX) || 5,
          });
  }

  return new PostgresStore({
    pool: sessionPool,
    schemaName: 'public',
    tableName: process.env.SESSION_TABLE || 'user_sessions',
    createTableIfMissing: false,
    pruneSessionInterval: 15 * 60,
  });
}

const sessionMiddleware = session({
  store: getSessionStore(),
  secret: resolveSessionSecret(),
  resave: false,
  saveUninitialized: false,
  rolling: String(process.env.SESSION_ROLLING || '').trim().toLowerCase() === 'true',
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: resolveSessionCookieSecure(),
    maxAge: 1000 * 60 * 60 * 8,
  },
});

module.exports = {
  getSessionStoreDialect,
  sessionMiddleware,
};
