const path = require('path');

const session = require('express-session');
const connectSqlite3 = require('connect-sqlite3');

const SQLiteStore = connectSqlite3(session);

const sessionMiddleware = session({
  store: new SQLiteStore({
    db: 'sessions.sqlite',
    dir: path.resolve(process.cwd(), 'data'),
  }),
  secret: process.env.SESSION_SECRET || 'desarrollo-no-seguro',
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 8,
  },
});

module.exports = {
  sessionMiddleware,
};
