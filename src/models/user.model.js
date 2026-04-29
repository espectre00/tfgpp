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

async function ensureManagementDashboardColumn() {
  const userColumns = await getUserColumnSet();

  if (userColumns.has('can_view_management_dashboard')) {
    return userColumns;
  }

  const db = await getDb();
  await db.exec(`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS can_view_management_dashboard boolean NOT NULL DEFAULT false
  `);

  userColumnsPromise = Promise.resolve(new Set([...userColumns, 'can_view_management_dashboard']));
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
  const userColumns = await ensureManagementDashboardColumn();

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
  const userColumns = await ensureManagementDashboardColumn();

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
  const userColumns = await ensureManagementDashboardColumn();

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
  const userColumns = await ensureManagementDashboardColumn();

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
  const userColumns = await ensureManagementDashboardColumn();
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
  const userColumns = await ensureManagementDashboardColumn();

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
  const userColumns = await ensureManagementDashboardColumn();
  const result = await db.run(
    `
    INSERT INTO users (
      full_name,
      username,
      email,
      password_hash,
      role,
      is_active,
      ${userColumns.has('can_view_management_dashboard') ? 'can_view_management_dashboard' : 'can_view_management_dashboard'}
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)${db.dialect === 'postgres' ? ' RETURNING id' : ''}
  `,
    [
      data.fullName,
      data.username,
      data.email,
      data.passwordHash,
      data.role,
      Boolean(data.isActive),
      Boolean(data.canViewManagementDashboard),
    ]
  );

  return findById(result.lastID);
}

async function updateUser(id, data) {
  const db = await getDb();
  await ensureManagementDashboardColumn();
  await db.run(
    `
    UPDATE users
    SET
      full_name = ?,
      username = ?,
      email = ?,
      role = ?,
      is_active = ?,
      can_view_management_dashboard = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `,
    [
      data.fullName,
      data.username,
      data.email,
      data.role,
      Boolean(data.isActive),
      Boolean(data.canViewManagementDashboard),
      id,
    ]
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
