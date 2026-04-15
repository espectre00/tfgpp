const { getDb } = require('../database/connection');

async function findByIdentity(identity) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, full_name, username, email, password_hash, role, is_active, created_at
    FROM users
    WHERE username = ? OR email = ?
    LIMIT 1
  `,
    [identity, identity]
  );
}

async function findById(id) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, full_name, username, email, role, is_active, created_at, updated_at
    FROM users
    WHERE id = ?
  `,
    [id]
  );
}

async function listActiveUsersExcluding(userId) {
  const db = await getDb();

  return db.all(
    `
    SELECT id, full_name, username, email, role
    FROM users
    WHERE is_active = 1 AND id != ?
    ORDER BY full_name ASC, username ASC
  `,
    [userId]
  );
}

async function listActiveUsers() {
  const db = await getDb();

  return db.all(`
    SELECT id, full_name, username, email, role
    FROM users
    WHERE is_active = 1
    ORDER BY full_name ASC, username ASC
  `);
}

async function listUsers(filters = {}) {
  const db = await getDb();
  const clauses = [];
  const params = [];

  if (filters.search) {
    const searchTerm = `%${filters.search}%`;
    clauses.push(`(
      full_name LIKE ? OR
      username LIKE ? OR
      email LIKE ?
    )`);
    params.push(searchTerm, searchTerm, searchTerm);
  }

  if (filters.role) {
    clauses.push('role = ?');
    params.push(filters.role);
  }

  if (filters.status !== '') {
    clauses.push('is_active = ?');
    params.push(filters.status);
  }

  const whereClause = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  return db.all(
    `
    SELECT id, full_name, username, email, role, is_active, created_at, updated_at
    FROM users
    ${whereClause}
    ORDER BY is_active DESC, full_name ASC, id ASC
  `,
    params
  );
}

async function getUserStats() {
  const db = await getDb();

  return db.get(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) AS adminCount,
      SUM(CASE WHEN role = 'profesor' THEN 1 ELSE 0 END) AS teacherCount,
      SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS activeCount
    FROM users
  `);
}

async function findUserConflict({ username, email, excludeId = null }) {
  const db = await getDb();

  if (excludeId) {
    return db.get(
      `
      SELECT id, username, email
      FROM users
      WHERE (username = ? OR email = ?) AND id != ?
      LIMIT 1
    `,
      [username, email, excludeId]
    );
  }

  return db.get(
    `
    SELECT id, username, email
    FROM users
    WHERE username = ? OR email = ?
    LIMIT 1
  `,
    [username, email]
  );
}

async function createUser(data) {
  const db = await getDb();
  const result = await db.run(
    `
    INSERT INTO users (full_name, username, email, password_hash, role, is_active)
    VALUES (?, ?, ?, ?, ?, ?)
  `,
    [data.fullName, data.username, data.email, data.passwordHash, data.role, data.isActive]
  );

  return findById(result.lastID);
}

async function updateUser(id, data) {
  const db = await getDb();
  await db.run(
    `
    UPDATE users
    SET
      full_name = ?,
      username = ?,
      email = ?,
      role = ?,
      is_active = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [data.fullName, data.username, data.email, data.role, data.isActive, id]
  );

  return findById(id);
}

async function updateUserStatus(id, isActive) {
  const db = await getDb();
  await db.run(
    `
    UPDATE users
    SET
      is_active = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [isActive, id]
  );

  return findById(id);
}

async function updateUserPassword(id, passwordHash) {
  const db = await getDb();
  await db.run(
    `
    UPDATE users
    SET
      password_hash = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [passwordHash, id]
  );

  return findById(id);
}

async function countUsers() {
  const db = await getDb();
  const result = await db.get('SELECT COUNT(*) AS total FROM users');
  return result.total;
}

module.exports = {
  findByIdentity,
  findById,
  listActiveUsers,
  listActiveUsersExcluding,
  listUsers,
  getUserStats,
  findUserConflict,
  createUser,
  updateUser,
  updateUserStatus,
  updateUserPassword,
  countUsers,
};
