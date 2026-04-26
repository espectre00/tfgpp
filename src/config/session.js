const session = require('express-session');
const connectPgSimple = require('connect-pg-simple');

const { createPostgresPool, getPostgresPool } = require('../database/connection');

const PostgresStore = connectPgSimple(session);

let sessionPool;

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
  secret: process.env.SESSION_SECRET || 'desarrollo-no-seguro',
  resave: false,
  saveUninitialized: false,
  rolling: String(process.env.SESSION_ROLLING || '').trim().toLowerCase() === 'true',
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 8,
  },
});

module.exports = {
  getSessionStoreDialect,
  sessionMiddleware,
};
