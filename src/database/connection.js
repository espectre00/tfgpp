const fs = require('fs');
const path = require('path');

const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

const dbPath = path.resolve(process.cwd(), process.env.DB_PATH || './data/app.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

let dbPromise;

async function getDb() {
  if (!dbPromise) {
    dbPromise = open({
      filename: dbPath,
      driver: sqlite3.Database,
    }).then(async (db) => {
      await db.exec('PRAGMA journal_mode = WAL;');
      await db.exec('PRAGMA foreign_keys = ON;');
      return db;
    });
  }

  return dbPromise;
}

module.exports = {
  getDb,
};
