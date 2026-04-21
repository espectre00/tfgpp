const bcrypt = require('bcrypt');

const app = require('../../src/app');
const { ensureDatabaseReady, getPostgresPool, closeDb } = require('../../src/database/connection');

function extractCookies(response) {
  if (typeof response.headers.getSetCookie === 'function') {
    return response.headers.getSetCookie();
  }

  const singleCookie = response.headers.get('set-cookie');
  return singleCookie ? [singleCookie] : [];
}

class SessionClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
  }

  storeCookies(response) {
    for (const cookie of extractCookies(response)) {
      const [pair] = cookie.split(';');
      const separatorIndex = pair.indexOf('=');

      if (separatorIndex === -1) {
        continue;
      }

      const name = pair.slice(0, separatorIndex).trim();
      const value = pair.slice(separatorIndex + 1).trim();

      if (!value) {
        this.cookies.delete(name);
        continue;
      }

      this.cookies.set(name, value);
    }
  }

  getCookieHeader() {
    return Array.from(this.cookies.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join('; ');
  }

  async request(path, options = {}) {
    const headers = {
      ...(options.headers || {}),
    };
    const cookieHeader = this.getCookieHeader();

    if (cookieHeader) {
      headers.cookie = cookieHeader;
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      redirect: options.redirect || 'manual',
      ...options,
      headers,
    });

    this.storeCookies(response);
    return response;
  }

  async form(path, data, options = {}) {
    const body = new URLSearchParams();

    for (const [key, value] of Object.entries(data)) {
      if (Array.isArray(value)) {
        for (const item of value) {
          body.append(key, String(item));
        }
        continue;
      }

      body.append(key, String(value));
    }

    return this.request(path, {
      method: 'POST',
      body,
      headers: {
        'content-type': 'application/x-www-form-urlencoded',
        ...(options.headers || {}),
      },
      redirect: options.redirect || 'manual',
    });
  }
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function startTestServer() {
  await ensureDatabaseReady();

  const server = await new Promise((resolve, reject) => {
    const instance = app.listen(0, () => resolve(instance));
    instance.on('error', reject);
  });

  return {
    server,
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    pool: getPostgresPool(),
  };
}

async function stopTestServer(server) {
  if (!server) {
    return;
  }

  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve();
    });
  });
}

async function shutdownTestEnvironment(server) {
  await stopTestServer(server);
  await closeDb();
}

async function loginAs(client, identity, password) {
  return client.form('/login', {
    identity,
    password,
  });
}

async function createTempUser(pool, { fullName, username, email, password, role }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `
    INSERT INTO users (full_name, username, email, password_hash, role, is_active)
    VALUES ($1, $2, $3, $4, $5, true)
    RETURNING id, full_name, username, email, role, is_active
  `,
    [fullName, username, email, passwordHash, role]
  );

  return result.rows[0];
}

async function deleteUser(pool, userId) {
  await pool.query('DELETE FROM users WHERE id = $1', [userId]);
}

function createTempIdentity(prefix = 'testuser') {
  const marker = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${marker}`;
}

async function findEditableEnrollmentContext(pool) {
  const result = await pool.query(
    `
    SELECT
      academic_years.id AS "courseId",
      academic_years.name AS "courseName",
      academic_years.status,
      academic_config_groups.id AS "groupId",
      academic_config_groups.name AS "groupName"
    FROM academic_years
    INNER JOIN academic_config_groups ON academic_config_groups.academic_year_id = academic_years.id
    WHERE academic_years.status <> 'closed'
    ORDER BY academic_years.id DESC, academic_config_groups.id ASC
    LIMIT 1
  `
  );

  if (!result.rows[0]) {
    throw new Error('No hay ningun curso editable con grupos disponibles para ejecutar tests de matricula.');
  }

  return result.rows[0];
}

module.exports = {
  SessionClient,
  startTestServer,
  stopTestServer,
  shutdownTestEnvironment,
  loginAs,
  createTempUser,
  deleteUser,
  createTempIdentity,
  findEditableEnrollmentContext,
  wait,
};
