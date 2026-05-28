const { getDb } = require('../database/connection');

let userColumnsPromise;

async function getUserColumnSet() {
  if (!userColumnsPromise) {
    userColumnsPromise = (async () => {
      const db = await getDb();
      const rows = await db.all(
        `
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'users'
      `
      );

      return new Set(rows.map((row) => String(row.column_name || '').trim()));
    })();
  }

  return userColumnsPromise;
}

function buildUserManagementDashboardSelect(userColumns) {
  return userColumns.has('can_view_management_dashboard')
    ? 'can_view_management_dashboard'
    : 'false AS can_view_management_dashboard';
}

function normalizeStatusFilter(status) {
  if (status === '' || status === null || typeof status === 'undefined') {
    return null;
  }

  return String(status) === '1';
}

async function findByIdentity(identity) {
  const db = await getDb();
  const userColumns = await getUserColumnSet();

  return db.get(
    `
    SELECT id, full_name, username, email, password_hash, role, is_active,
      ${buildUserManagementDashboardSelect(userColumns)},
      CASE
        WHEN profile_photo_data IS NULL THEN NULL
        ELSE CONCAT('/perfil/foto/', id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(updated_at, created_at)) * 1000 AS BIGINT))
      END AS profile_photo_url,
      created_at
    FROM users
    WHERE username = ? OR email = ?
    LIMIT 1
  `,
    [identity, identity]
  );
}

async function findById(id) {
  const db = await getDb();
  const userColumns = await getUserColumnSet();

  return db.get(
    `
    SELECT id, full_name, username, email, role, is_active,
      ${buildUserManagementDashboardSelect(userColumns)},
      CASE
        WHEN profile_photo_data IS NULL THEN NULL
        ELSE CONCAT('/perfil/foto/', id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(updated_at, created_at)) * 1000 AS BIGINT))
      END AS profile_photo_url,
      created_at,
      updated_at
    FROM users
    WHERE id = ?
  `,
    [id]
  );
}

async function listActiveUsersExcluding(userId) {
  const db = await getDb();
  const userColumns = await getUserColumnSet();

  return db.all(
    `
    SELECT id, full_name, username, email, role,
      ${buildUserManagementDashboardSelect(userColumns)},
      CASE
        WHEN profile_photo_data IS NULL THEN NULL
        ELSE CONCAT('/perfil/foto/', id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(updated_at, created_at)) * 1000 AS BIGINT))
      END AS profile_photo_url
    FROM users
    WHERE is_active = true AND id != ?
    ORDER BY full_name ASC, username ASC
  `,
    [userId]
  );
}

async function listActiveUsers() {
  const db = await getDb();
  const userColumns = await getUserColumnSet();

  return db.all(`
    SELECT id, full_name, username, email, role,
      ${buildUserManagementDashboardSelect(userColumns)},
      CASE
        WHEN profile_photo_data IS NULL THEN NULL
        ELSE CONCAT('/perfil/foto/', id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(updated_at, created_at)) * 1000 AS BIGINT))
      END AS profile_photo_url
    FROM users
    WHERE is_active = true
    ORDER BY full_name ASC, username ASC
  `);
}

async function listUsers(filters = {}) {
  const db = await getDb();
  const userColumns = await getUserColumnSet();
  const clauses = [];
  const params = [];

  if (filters.search) {
    const searchTerm = `%${filters.search}%`;
    clauses.push(`(
      LOWER(full_name) LIKE LOWER(?) OR
      LOWER(username) LIKE LOWER(?) OR
      LOWER(email) LIKE LOWER(?)
    )`);
    params.push(searchTerm, searchTerm, searchTerm);
  }

  if (filters.role) {
    clauses.push('role = ?');
    params.push(filters.role);
  }

  if (filters.status !== '') {
    clauses.push('is_active = ?');
    params.push(normalizeStatusFilter(filters.status));
  }

  const whereClause = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  return db.all(
    `
    SELECT id, full_name, username, email, role, is_active,
      ${buildUserManagementDashboardSelect(userColumns)},
      CASE
        WHEN profile_photo_data IS NULL THEN NULL
        ELSE CONCAT('/perfil/foto/', id, '/v/', CAST(EXTRACT(EPOCH FROM COALESCE(updated_at, created_at)) * 1000 AS BIGINT))
      END AS profile_photo_url,
      created_at,
      updated_at
    FROM users
    ${whereClause}
    ORDER BY is_active DESC, full_name ASC, id ASC
  `,
    params
  );
}

async function getUserStats() {
  const db = await getDb();
  const userColumns = await getUserColumnSet();

  return db.get(`
    SELECT
      COUNT(*) AS "total",
      COALESCE(SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END), 0) AS "adminCount",
      COALESCE(SUM(CASE WHEN role = 'profesor' THEN 1 ELSE 0 END), 0) AS "teacherCount",
      COALESCE(SUM(CASE WHEN role = 'secretaria' THEN 1 ELSE 0 END), 0) AS "secretaryCount",
      COALESCE(SUM(CASE WHEN ${userColumns.has('can_view_management_dashboard') ? 'can_view_management_dashboard' : 'false'} THEN 1 ELSE 0 END), 0) AS "managementDashboardCount",
      COALESCE(SUM(CASE WHEN is_active THEN 1 ELSE 0 END), 0) AS "activeCount"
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
  const userColumns = await getUserColumnSet();
  const insertColumns = ['full_name', 'username', 'email', 'password_hash', 'role', 'is_active'];
  const insertValues = [data.fullName, data.username, data.email, data.passwordHash, data.role, Boolean(data.isActive)];

  if (userColumns.has('can_view_management_dashboard')) {
    insertColumns.push('can_view_management_dashboard');
    insertValues.push(Boolean(data.canViewManagementDashboard));
  }

  const placeholders = insertColumns.map(() => '?').join(', ');
  const result = await db.run(
    `
    INSERT INTO users (
      ${insertColumns.join(', ')}
    )
    VALUES (${placeholders})${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    insertValues
  );

  return findById(result.lastID);
}

async function updateUser(id, data) {
  const db = await getDb();
  const userColumns = await getUserColumnSet();
  const clauses = [
    'full_name = ?',
    'username = ?',
    'email = ?',
    'role = ?',
    'is_active = ?',
  ];
  const params = [data.fullName, data.username, data.email, data.role, Boolean(data.isActive)];

  if (userColumns.has('can_view_management_dashboard')) {
    clauses.push('can_view_management_dashboard = ?');
    params.push(Boolean(data.canViewManagementDashboard));
  }

  await db.run(
    `
    UPDATE users
    SET
      ${clauses.join(', ')},
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [...params, id]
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
    [Boolean(isActive), id]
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

async function updateUserProfilePhoto(id, profilePhotoMimeType, profilePhotoData) {
  const db = await getDb();
  await db.run(
    `
    UPDATE users
    SET
      profile_photo_mime_type = ?,
      profile_photo_data = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [profilePhotoMimeType, profilePhotoData, id]
  );

  return findById(id);
}

async function findProfilePhotoByUserId(id) {
  const db = await getDb();

  return db.get(
    `
    SELECT id, is_active, profile_photo_mime_type, profile_photo_data
    FROM users
    WHERE id = ?
    LIMIT 1
  `,
    [id]
  );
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
  updateUserProfilePhoto,
  findProfilePhotoByUserId,
  countUsers,
};
