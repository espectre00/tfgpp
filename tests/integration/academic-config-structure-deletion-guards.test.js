const test = require('node:test');
const assert = require('node:assert/strict');

require('../../src/config/env');

const {
  SessionClient,
  startTestServer,
  shutdownTestEnvironment,
  loginAs,
  createTempIdentity,
  createTempUser,
  deleteUser,
  findEditableEnrollmentContext,
  cleanupEditableEnrollmentContext,
  wait,
} = require('../helpers/integration-helpers');

let server;
let baseUrl;
let pool;
let tempAdmin;
let structureGuardContext;
let enrollmentContext;

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  enrollmentContext = await findEditableEnrollmentContext(pool);
  const result = await pool.query(
    `
      SELECT
        academic_years.id AS "courseId",
        academic_stages.id AS "stageId",
        academic_levels.id AS "levelId",
        academic_config_groups.id AS "groupId"
      FROM academic_years
      INNER JOIN academic_stages ON academic_stages.academic_year_id = academic_years.id
      INNER JOIN academic_levels ON academic_levels.stage_id = academic_stages.id
      INNER JOIN academic_config_groups ON academic_config_groups.level_id = academic_levels.id
      WHERE academic_years.id = $1
        AND (
          EXISTS (
            SELECT 1
            FROM academic_group_subjects
            WHERE academic_group_subjects.academic_year_id = academic_years.id
              AND academic_group_subjects.group_id = academic_config_groups.id
          )
          OR EXISTS (
            SELECT 1
            FROM academic_student_enrollments
            WHERE academic_student_enrollments.academic_year_id = academic_years.id
              AND academic_student_enrollments.group_id = academic_config_groups.id
          )
          OR EXISTS (
            SELECT 1
            FROM academic_group_tutorships
            WHERE academic_group_tutorships.academic_year_id = academic_years.id
              AND academic_group_tutorships.group_id = academic_config_groups.id
          )
        )
      ORDER BY academic_stages.id ASC, academic_levels.id ASC, academic_config_groups.id ASC
      LIMIT 1
    `,
    [enrollmentContext.courseId]
  );

  if (!result.rows[0]) {
    throw new Error('No hay una estructura academica sembrada suficiente para probar bloqueos de borrado en Config. academica.');
  }

  structureGuardContext = result.rows[0];

  const adminUsername = createTempIdentity('admin');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Structure Guards Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });
});

test.after(async () => {
  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  await cleanupEditableEnrollmentContext(pool, enrollmentContext);

  await shutdownTestEnvironment(server);
});

test('bloquea borrar etapa, nivel y grupo cuando la estructura sigue teniendo dependencias', async () => {
  const admin = new SessionClient(baseUrl);
  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const { courseId, stageId, levelId, groupId } = structureGuardContext;

  const stageDeleteResponse = await admin.form(
    `/admin/config-academica/estructura/etapas/${stageId}/eliminar`,
    { academicYearId: courseId }
  );
  assert.equal(stageDeleteResponse.status, 302);
  assert.equal(stageDeleteResponse.headers.get('location'), `/admin/config-academica/estructura?courseId=${courseId}&section=stages`);

  const stageExists = await pool.query('SELECT COUNT(*)::int AS total FROM academic_stages WHERE id = $1', [stageId]);
  assert.equal(stageExists.rows[0].total, 1);

  const stagePage = await admin.request(`/admin/config-academica/estructura?courseId=${courseId}&section=stages`);
  assert.equal(stagePage.status, 200);
  assert.match(await stagePage.text(), /no puedes eliminar la etapa porque todavía contiene/i);

  const levelDeleteResponse = await admin.form(
    `/admin/config-academica/estructura/niveles/${levelId}/eliminar`,
    { academicYearId: courseId }
  );
  assert.equal(levelDeleteResponse.status, 302);
  assert.equal(levelDeleteResponse.headers.get('location'), `/admin/config-academica/estructura?courseId=${courseId}&section=levels`);

  const levelExists = await pool.query('SELECT COUNT(*)::int AS total FROM academic_levels WHERE id = $1', [levelId]);
  assert.equal(levelExists.rows[0].total, 1);

  const levelPage = await admin.request(`/admin/config-academica/estructura?courseId=${courseId}&section=levels`);
  assert.equal(levelPage.status, 200);
  assert.match(await levelPage.text(), /no puedes eliminar el nivel porque todavía contiene/i);

  const groupDeleteResponse = await admin.form(
    `/admin/config-academica/estructura/grupos/${groupId}/eliminar`,
    { academicYearId: courseId }
  );
  assert.equal(groupDeleteResponse.status, 302);
  assert.equal(groupDeleteResponse.headers.get('location'), `/admin/config-academica/estructura?courseId=${courseId}&section=groups`);

  const groupExists = await pool.query('SELECT COUNT(*)::int AS total FROM academic_config_groups WHERE id = $1', [groupId]);
  assert.equal(groupExists.rows[0].total, 1);

  const groupPage = await admin.request(`/admin/config-academica/estructura?courseId=${courseId}&section=groups`);
  assert.equal(groupPage.status, 200);
  assert.match(await groupPage.text(), /no puedes eliminar el grupo porque sigue en uso/i);
});
