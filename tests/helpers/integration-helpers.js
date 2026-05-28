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
    this.csrfToken = '';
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

  storeCsrfTokenFromHtml(html) {
    if (!html) {
      return;
    }

    const hiddenMatch = html.match(/name=["']_csrf["']\s+value=["']([^"']+)["']/i);
    if (hiddenMatch && hiddenMatch[1]) {
      this.csrfToken = hiddenMatch[1];
      return;
    }

    const metaMatch = html.match(/<meta\s+name=["']csrf-token["']\s+content=["']([^"']*)["']/i);
    if (metaMatch && typeof metaMatch[1] === 'string') {
      this.csrfToken = metaMatch[1];
    }
  }

  async storeCsrfToken(response) {
    const contentType = String(response.headers.get('content-type') || '').toLowerCase();

    if (!contentType.includes('text/html')) {
      return;
    }

    try {
      const html = await response.clone().text();
      this.storeCsrfTokenFromHtml(html);
    } catch (error) {
      return;
    }
  }

  async request(path, options = {}) {
    const headers = {
      ...(options.headers || {}),
    };
    const cookieHeader = this.getCookieHeader();

    if (cookieHeader) {
      headers.cookie = cookieHeader;
    }

    const method = String(options.method || 'GET').toUpperCase();
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && this.csrfToken && !headers['X-CSRF-Token'] && !headers['x-csrf-token']) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      redirect: options.redirect || 'manual',
      ...options,
      headers,
    });

    this.storeCookies(response);
    await this.storeCsrfToken(response);
    return response;
  }

  async form(path, data, options = {}) {
    const body = new URLSearchParams();

    if (this.csrfToken && !Object.prototype.hasOwnProperty.call(data, '_csrf')) {
      body.append('_csrf', this.csrfToken);
    }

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
  await client.request('/login');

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
    const marker = createTempIdentity('ctx');

    const academicYearResult = await pool.query(
      `
      INSERT INTO academic_years (name, start_date, end_date, status)
      VALUES ($1, $2, $3, 'draft')
      RETURNING id, name
    `,
      [`Curso Test ${marker}`, '2026-09-01', '2027-06-30']
    );
    const courseId = Number(academicYearResult.rows[0].id);

    const stageResult = await pool.query(
      `
      INSERT INTO academic_stages (academic_year_id, code, name, stage_order)
      VALUES ($1, $2, $3, 1)
      RETURNING id
    `,
      [courseId, `STG_${marker}`.slice(0, 20), `Etapa ${marker}`]
    );
    const stageId = Number(stageResult.rows[0].id);

    const levelResult = await pool.query(
      `
      INSERT INTO academic_levels (academic_year_id, stage_id, code, name, level_order)
      VALUES ($1, $2, $3, $4, 1)
      RETURNING id
    `,
      [courseId, stageId, `LVL_${marker}`.slice(0, 20), `Nivel ${marker}`]
    );
    const levelId = Number(levelResult.rows[0].id);

    const groupResult = await pool.query(
      `
      INSERT INTO academic_config_groups (academic_year_id, level_id, name, capacity, shift, is_active)
      VALUES ($1, $2, $3, 30, 'manana', true)
      RETURNING id, name
    `,
      [courseId, levelId, `Grupo ${marker}`]
    );
    const groupId = Number(groupResult.rows[0].id);

    const studentResult = await pool.query(
      `
      INSERT INTO students (first_name, last_name)
      VALUES ($1, $2)
      RETURNING id
    `,
      ['Alumno', `Contexto ${marker}`]
    );
    const studentId = Number(studentResult.rows[0].id);

    await pool.query(
      `
      INSERT INTO academic_student_enrollments (academic_year_id, student_id, group_id, enrollment_status, start_date)
      VALUES ($1, $2, $3, 'active', $4)
    `,
      [courseId, studentId, groupId, '2026-09-01']
    );

    const subjectResult = await pool.query(
      `
      INSERT INTO academic_catalog_subjects (code, name, kind, weekly_hours_ref, is_active)
      VALUES ($1, $2, 'troncal', 2, true)
      RETURNING id
    `,
      [`SUBJ_${marker}`.slice(0, 30), `Asignatura ${marker}`]
    );
    const subjectId = Number(subjectResult.rows[0].id);

    await pool.query(
      `
      INSERT INTO academic_group_subjects (academic_year_id, group_id, subject_id, weekly_hours_target, is_optative)
      VALUES ($1, $2, $3, 2, false)
    `,
      [courseId, groupId, subjectId]
    );

    return {
      courseId,
      courseName: academicYearResult.rows[0].name,
      groupId,
      groupName: groupResult.rows[0].name,
      isTemporaryContext: true,
      cleanup: {
        courseId,
        studentId,
        subjectId,
      },
    };
  }

  return result.rows[0];
}

async function cleanupEditableEnrollmentContext(pool, context) {
  if (!context || !context.isTemporaryContext || !context.cleanup) {
    return;
  }

  const { studentId, subjectId, courseId } = context.cleanup;

  if (studentId) {
    await pool.query('DELETE FROM students WHERE id = $1', [studentId]);
  }

  if (subjectId) {
    await pool.query('DELETE FROM academic_catalog_subjects WHERE id = $1', [subjectId]);
  }

  if (courseId) {
    await pool.query('DELETE FROM academic_years WHERE id = $1', [courseId]);
  }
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
  cleanupEditableEnrollmentContext,
  wait,
};
