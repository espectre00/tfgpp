require('../src/config/env');

const app = require('../src/app');
const { closeDb, ensureDatabaseReady, getPostgresPool } = require('../src/database/connection');

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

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

async function startServer() {
  await ensureDatabaseReady();

  return new Promise((resolve, reject) => {
    const server = app.listen(0, () => resolve(server));
    server.on('error', reject);
  });
}

async function stopServer(server) {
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

async function main() {
  const pool = getPostgresPool();
  const marker = `smoke-${Date.now()}`;
  const created = {
    incidentId: null,
    teacherIncidentId: null,
    announcementId: null,
    personalEventId: null,
    conversationId: null,
  };

  const usersResult = await pool.query(
    `
    SELECT id, username, role, is_active
    FROM users
    WHERE is_active = true
    ORDER BY id ASC
  `
  );

  const adminUser = usersResult.rows.find((row) => row.username === 'admin');
  const teachers = usersResult.rows.filter((row) => row.role === 'profesor');
  const secretaryUser = usersResult.rows.find((row) => row.role === 'secretaria') || null;
  const teacherOne = teachers.find((row) => row.username === 'mlopez') || teachers[0] || null;
  const teacherTwo =
    teachers.find((row) => row.username === 'agarcia' && row.id !== (teacherOne ? teacherOne.id : null)) ||
    teachers.find((row) => row.id !== (teacherOne ? teacherOne.id : null)) ||
    null;

  assert(adminUser, 'No existe el usuario admin para la validacion funcional.');
  assert(teacherOne, 'No existe ningun profesor activo para la validacion funcional.');
  assert(teacherTwo, 'No existen al menos dos profesores activos para la validacion funcional.');

  const adminAssignmentResult = await pool.query(
    'SELECT id FROM teaching_assignments WHERE teacher_id = $1 ORDER BY id ASC LIMIT 1',
    [adminUser.id]
  );
  const teacherAssignmentResult = await pool.query(
    'SELECT id FROM teaching_assignments WHERE teacher_id = $1 ORDER BY id ASC LIMIT 1',
    [teacherOne.id]
  );

  assert(adminAssignmentResult.rowCount === 1, 'Admin no tiene asignaciones academicas para el smoke test.');
  assert(teacherAssignmentResult.rowCount === 1, 'mlopez no tiene asignaciones academicas para el smoke test.');

  const adminAssignmentId = adminAssignmentResult.rows[0].id;
  const teacherAssignmentId = teacherAssignmentResult.rows[0].id;

  let server;

  try {
    server = await startServer();
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const guest = new SessionClient(baseUrl);
    const admin = new SessionClient(baseUrl);
    const teacher = new SessionClient(baseUrl);

    let response = await guest.request('/dashboard');
    assert(response.status === 302, 'Dashboard sin login no redirige.');
    assert(response.headers.get('location') === '/login', 'Dashboard sin login no redirige a /login.');

    response = await guest.request('/login');
    assert(response.status === 200, 'GET /login no responde 200.');

    response = await admin.form('/login', {
      identity: 'admin',
      password: 'Admin1234',
    });
    assert(response.status === 302, 'Login admin no redirige.');
    assert(response.headers.get('location') === '/dashboard', 'Login admin no redirige a /dashboard.');
    assert(admin.getCookieHeader().includes('connect.sid='), 'El login admin no dejo cookie de sesion.');

    await wait(100);

    for (const path of [
      '/dashboard',
      '/usuarios',
      '/incidencias',
      '/comunicados',
      '/calendario/general',
      '/calendario/personal',
      '/calendario/horario',
      '/academico',
      `/academico/asignaciones/${adminAssignmentId}/resumen`,
      '/mensajeria',
    ]) {
      response = await admin.request(path);
      assert(response.status === 200, `GET ${path} no devuelve 200 para admin.`);
    }

    response = await admin.form('/incidencias', {
      title: `Incidencia ${marker}`,
      description: `Descripcion valida para ${marker}`,
      location: 'Aula humo',
      priority: 'media',
    });
    assert(response.status === 302, 'Crear incidencia no redirige.');
    created.incidentId = Number(response.headers.get('location').split('/').pop());
    assert(Number.isInteger(created.incidentId), 'No se pudo obtener el ID de la incidencia creada.');

    response = await admin.form(`/incidencias/${created.incidentId}/estado`, {
      status: 'resuelta',
    });
    assert(response.status === 302, 'Actualizar estado de incidencia no redirige.');

    response = await admin.form(`/incidencias/${created.incidentId}/asignacion`, {
      assignedTo: teacherOne.id,
    });
    assert(response.status === 302, 'Asignar responsable de incidencia no redirige.');

    if (secretaryUser) {
      response = await admin.form(`/incidencias/${created.incidentId}/asignacion`, {
        assignedTo: secretaryUser.id,
      });
      assert(response.status === 302, 'Asignar incidencia a secretaria no redirige.');
      assert(
        response.headers.get('location') === `/incidencias/${created.incidentId}`,
        'Asignar incidencia a secretaria no vuelve al detalle.'
      );
    }

    response = await admin.form('/comunicados', {
      title: `Comunicado ${marker}`,
      content: `Contenido de prueba suficiente para ${marker}`,
    });
    assert(response.status === 302, 'Crear comunicado no redirige.');
    created.announcementId = Number(response.headers.get('location').split('/').pop());
    assert(Number.isInteger(created.announcementId), 'No se pudo obtener el ID del comunicado creado.');

    response = await admin.form('/calendario/personal', {
      title: `Evento ${marker}`,
      description: `Descripcion de ${marker}`,
      eventDate: '2030-02-01',
      startTime: '09:00',
      endTime: '10:00',
      category: 'Smoke',
    });
    assert(response.status === 302, 'Crear evento personal no redirige.');
    created.personalEventId = Number(response.headers.get('location').split('/').pop());
    assert(Number.isInteger(created.personalEventId), 'No se pudo obtener el ID del evento personal creado.');

    response = await admin.form('/mensajeria/grupos', {
      name: `Grupo ${marker}`,
      memberIds: [teacherOne.id, teacherTwo.id],
    });
    assert(response.status === 302, 'Crear grupo de mensajeria no redirige.');
    created.conversationId = Number(response.headers.get('location').split('/').pop());
    assert(Number.isInteger(created.conversationId), 'No se pudo obtener el ID del grupo creado.');

    response = await admin.form(`/mensajeria/${created.conversationId}/mensajes`, {
      content: `Mensaje ${marker}`,
    });
    assert(response.status === 302, 'Enviar mensaje no redirige.');

    response = await admin.form('/logout', {});
    assert(response.status === 302, 'Logout admin no redirige.');
    assert(response.headers.get('location') === '/login', 'Logout admin no redirige a /login.');

    response = await teacher.form('/login', {
      identity: 'mlopez',
      password: 'Profesor1234',
    });
    assert(response.status === 302, 'Login profesor no redirige.');
    assert(response.headers.get('location') === '/dashboard', 'Login profesor no redirige a /dashboard.');
    assert(teacher.getCookieHeader().includes('connect.sid='), 'El login profesor no dejo cookie de sesion.');

    await wait(100);

    response = await teacher.request('/dashboard');
    if (response.status !== 200) {
      await wait(200);
      response = await teacher.request('/dashboard');
    }
    assert(response.status === 200, 'GET /dashboard no devuelve 200 para profesor.');

    response = await teacher.request('/usuarios');
    assert(response.status === 302, 'Acceso de profesor a /usuarios no redirige.');
    assert(response.headers.get('location') === '/dashboard', 'Profesor no es redirigido a /dashboard al entrar en /usuarios.');

    for (const path of [
      '/incidencias',
      '/incidencias/nueva',
      '/comunicados',
      '/calendario/personal',
      '/calendario/horario',
      '/mensajeria',
      `/mensajeria/${created.conversationId}`,
      `/academico/asignaciones/${teacherAssignmentId}/resumen`,
      `/academico/asignaciones/${teacherAssignmentId}/tareas`,
      `/academico/asignaciones/${teacherAssignmentId}/calificaciones`,
      `/academico/asignaciones/${teacherAssignmentId}/asistencia`,
    ]) {
      response = await teacher.request(path);
      assert(response.status === 200, `GET ${path} no devuelve 200 para profesor.`);
    }

    response = await teacher.form('/incidencias', {
      title: `Incidencia profesor ${marker}`,
      description: `Descripcion de incidencia del profesor ${marker}`,
      location: 'Aula TIC 2',
      priority: 'alta',
    });
    assert(response.status === 302, 'Crear incidencia como profesor no redirige.');
    created.teacherIncidentId = Number(response.headers.get('location').split('/').pop());
    assert(Number.isInteger(created.teacherIncidentId), 'No se pudo obtener el ID de la incidencia creada por profesor.');

    response = await teacher.request(`/incidencias/${created.incidentId}/editar`);
    assert(response.status === 302, 'Profesor editando incidencia ajena no redirige.');
    assert(
      response.headers.get('location') === `/incidencias/${created.incidentId}`,
      'Profesor editando incidencia ajena no vuelve al detalle.'
    );

    response = await teacher.form(`/incidencias/${created.incidentId}/estado`, {
      status: 'abierta',
    });
    assert(response.status === 302, 'Profesor cambiando estado ajeno no redirige.');
    assert(
      response.headers.get('location') === `/incidencias/${created.incidentId}`,
      'Profesor cambiando estado ajeno no vuelve al detalle.'
    );

    response = await teacher.form(`/incidencias/${created.incidentId}/asignacion`, {
      assignedTo: teacherTwo.id,
    });
    assert(response.status === 302, 'Profesor reasignando incidencia ajena no redirige.');
    assert(
      response.headers.get('location') === `/incidencias/${created.incidentId}`,
      'Profesor reasignando incidencia ajena no vuelve al detalle.'
    );

    response = await teacher.request(`/incidencias/${created.teacherIncidentId}/editar`);
    assert(response.status === 200, 'Profesor no puede entrar a editar su propia incidencia abierta.');

    response = await teacher.form(`/incidencias/${created.teacherIncidentId}`, {
      title: `Incidencia profesor ${marker} actualizada`,
      description: `Descripcion actualizada del profesor ${marker}`,
      location: 'Aula TIC 2',
      priority: 'media',
    });
    assert(response.status === 302, 'Profesor actualizando su propia incidencia no redirige.');
    assert(
      response.headers.get('location') === `/incidencias/${created.teacherIncidentId}`,
      'Profesor actualizando su propia incidencia no vuelve al detalle.'
    );

    response = await teacher.form('/logout', {});
    assert(response.status === 302, 'Logout profesor no redirige.');
    assert(response.headers.get('location') === '/login', 'Logout profesor no redirige a /login.');

    const checks = await Promise.all([
      pool.query('SELECT status, assigned_to FROM incidents WHERE id = $1', [created.incidentId]),
      pool.query('SELECT title, priority, status FROM incidents WHERE id = $1', [created.teacherIncidentId]),
      pool.query('SELECT title FROM announcements WHERE id = $1', [created.announcementId]),
      pool.query('SELECT category FROM personal_events WHERE id = $1', [created.personalEventId]),
      pool.query('SELECT COUNT(*)::int AS count FROM messages WHERE conversation_id = $1', [created.conversationId]),
    ]);

    assert(checks[0].rows[0].status === 'resuelta', 'La incidencia creada no quedo actualizada.');
    assert(checks[0].rows[0].assigned_to === teacherOne.id, 'La incidencia creada no quedo asignada al responsable esperado.');
    assert(
      checks[1].rows[0].title.includes('actualizada') && checks[1].rows[0].priority === 'media',
      'La incidencia propia del profesor no quedo editada como se esperaba.'
    );
    assert(checks[1].rows[0].status === 'abierta', 'El profesor pudo alterar indebidamente el estado de la incidencia.');
    assert(Boolean(checks[2].rows[0].title), 'El comunicado creado no existe en base de datos.');
    assert(checks[3].rows[0].category === 'Smoke', 'El evento personal creado no existe en base de datos.');
    assert(checks[4].rows[0].count === 1, 'El grupo creado no contiene el mensaje esperado.');

    console.log(
      JSON.stringify(
        {
          ok: true,
          baseUrl,
          checked: {
            adminAssignmentId,
            teacherAssignmentId,
            incidentId: created.incidentId,
            announcementId: created.announcementId,
            personalEventId: created.personalEventId,
            conversationId: created.conversationId,
          },
        },
        null,
        2
      )
    );
  } finally {
    if (created.conversationId) {
      await pool.query('DELETE FROM conversations WHERE id = $1', [created.conversationId]);
    }

    if (created.personalEventId) {
      await pool.query('DELETE FROM personal_events WHERE id = $1', [created.personalEventId]);
    }

    if (created.announcementId) {
      await pool.query('DELETE FROM announcements WHERE id = $1', [created.announcementId]);
    }

    if (created.incidentId) {
      await pool.query('DELETE FROM incidents WHERE id = $1', [created.incidentId]);
    }

    if (created.teacherIncidentId) {
      await pool.query('DELETE FROM incidents WHERE id = $1', [created.teacherIncidentId]);
    }

    if (server) {
      await stopServer(server);
    }

    await closeDb();
  }
}

main().catch((error) => {
  console.error('Smoke test funcional contra Postgres fallido:', error);
  process.exit(1);
});
