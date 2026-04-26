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
  wait,
} = require('../helpers/integration-helpers');

let server;
let baseUrl;
let pool;
let tempAdmin;
const createdCourseIds = new Set();
const createdSubjectCodes = new Set();

test.before(async () => {
  const started = await startTestServer();
  server = started.server;
  baseUrl = started.baseUrl;
  pool = started.pool;

  const adminUsername = createTempIdentity('adminwizard');
  tempAdmin = await createTempUser(pool, {
    fullName: 'Admin Wizard Tests',
    username: adminUsername,
    email: `${adminUsername}@centro.local`,
    password: 'Admin1234!',
    role: 'admin',
  });
});

test.after(async () => {
  for (const courseId of createdCourseIds) {
    await pool.query('DELETE FROM academic_years WHERE id = $1', [courseId]);
  }

  for (const subjectCode of createdSubjectCodes) {
    await pool.query('DELETE FROM academic_catalog_subjects WHERE code = $1', [subjectCode]);
  }

  if (tempAdmin) {
    await deleteUser(pool, tempAdmin.id);
  }

  await shutdownTestEnvironment(server);
});

test('guarda el borrador en sesion al salir sin persistir datos en base de datos', async () => {
  const admin = new SessionClient(baseUrl);
  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);

  const marker = createTempIdentity('wizardexit');
  const courseName = `Curso Wizard ${marker}`;

  const saveAndExitResponse = await admin.form('/admin/config-academica/wizard/step/course', {
    name: courseName,
    startDate: '2027-09-01',
    endDate: '2028-06-30',
    intent: 'save_and_exit',
  });
  assert.equal(saveAndExitResponse.status, 302);
  assert.equal(saveAndExitResponse.headers.get('location'), '/admin/config-academica');

  const persistedCourseResult = await pool.query(
    'SELECT COUNT(*)::int AS total FROM academic_years WHERE name = $1',
    [courseName]
  );
  assert.equal(persistedCourseResult.rows[0].total, 0);

  const resumedWizardResponse = await admin.request('/admin/config-academica/wizard');
  assert.equal(resumedWizardResponse.status, 200);
  const resumedWizardHtml = await resumedWizardResponse.text();
  assert.match(resumedWizardHtml, /Como se organiza/);
  assert.match(resumedWizardHtml, /Dibuja etapas, niveles y grupos reales/);
});

test('permite anadir una segunda etapa sin perder la estructura ya escrita', async () => {
  const admin = new SessionClient(baseUrl);
  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  await wait(100);

  await admin.form('/admin/config-academica/wizard/step/course', {
    name: `Curso Etapas ${createTempIdentity('wizardstage')}`,
    startDate: '2027-09-01',
    endDate: '2028-06-30',
    intent: 'save_and_continue',
  });

  const addStageResponse = await admin.form('/admin/config-academica/wizard/step/structure', {
    'stages[0][id]': 'stage_1',
    'stages[0][code]': 'ESO',
    'stages[0][name]': 'Educacion Secundaria',
    'stages[0][defaultCapacity]': '30',
    'stages[0][defaultShift]': 'manana',
    'stages[0][levels][0][id]': 'stage_1_level_1',
    'stages[0][levels][0][code]': '1ESO',
    'stages[0][levels][0][name]': '1 ESO',
    structureAction: 'add_stage',
  });
  assert.equal(addStageResponse.status, 302);
  assert.equal(addStageResponse.headers.get('location'), '/admin/config-academica/wizard?step=structure');

  const structurePageResponse = await admin.request('/admin/config-academica/wizard?step=structure');
  assert.equal(structurePageResponse.status, 200);
  const structurePageHtml = await structurePageResponse.text();
  assert.match(structurePageHtml, /Etapa 2/);
  assert.match(structurePageHtml, /name="stages\[1\]\[id\]"/);
});

test('permite crear un curso completo hasta docencia desde el wizard academico', async () => {
  const admin = new SessionClient(baseUrl);
  const loginResponse = await loginAs(admin, tempAdmin.username, 'Admin1234!');
  assert.equal(loginResponse.status, 302);
  assert.equal(loginResponse.headers.get('location'), '/dashboard');
  await wait(100);

  const wizardPageResponse = await admin.request('/admin/config-academica/wizard');
  assert.equal(wizardPageResponse.status, 200);
  const wizardPageHtml = await wizardPageResponse.text();
  assert.match(wizardPageHtml, /Mesa de creacion del curso/);

  const marker = createTempIdentity('wizardcurso');
  const courseName = `Curso Wizard ${marker}`;
  const newSubjectCode = createTempIdentity('wzdsubject')
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 24);
  createdSubjectCodes.add(newSubjectCode);

  const courseStepResponse = await admin.form('/admin/config-academica/wizard/step/course', {
    name: courseName,
    startDate: '2027-09-01',
    endDate: '2028-06-30',
    intent: 'save_and_continue',
  });
  assert.equal(courseStepResponse.status, 302);
  assert.equal(courseStepResponse.headers.get('location'), '/admin/config-academica/wizard?step=structure');

  const structureStepResponse = await admin.form('/admin/config-academica/wizard/step/structure', {
    'stages[0][id]': 'stage_1',
    'stages[0][code]': 'ESO',
    'stages[0][name]': 'Educacion Secundaria',
    'stages[0][defaultCapacity]': '28',
    'stages[0][defaultShift]': 'manana',
    'stages[0][levels][0][id]': 'stage_1_level_1',
    'stages[0][levels][0][code]': '1ESO',
    'stages[0][levels][0][name]': '1 ESO',
    'stages[0][levels][0][groups][0][id]': 'stage_1_level_1_group_1',
    'stages[0][levels][0][groups][0][name]': 'A',
    'stages[0][levels][0][groups][1][id]': 'stage_1_level_1_group_2',
    'stages[0][levels][0][groups][1][name]': 'B',
    'stages[0][levels][1][id]': 'stage_1_level_2',
    'stages[0][levels][1][code]': '2ESO',
    'stages[0][levels][1][name]': '2 ESO',
    'stages[0][levels][1][groups][0][id]': 'stage_1_level_2_group_1',
    'stages[0][levels][1][groups][0][name]': 'A',
    intent: 'save_and_continue',
  });
  assert.equal(structureStepResponse.status, 302);
  assert.equal(structureStepResponse.headers.get('location'), '/admin/config-academica/wizard?step=offerings');

  const existingSubjectResult = await pool.query(
    `
    SELECT id, code, name
    FROM academic_catalog_subjects
    WHERE is_active = true
    ORDER BY id ASC
    LIMIT 1
  `
  );
  assert.equal(existingSubjectResult.rows.length, 1);
  const existingSubject = existingSubjectResult.rows[0];

  const addNewOfferingResponse = await admin.form('/admin/config-academica/wizard/step/offerings', {
    levelKey: 'stage_1_level_1',
    code: newSubjectCode,
    name: 'Taller de automatizacion',
    kind: 'modulo',
    weeklyHoursTarget: '3',
    isOptative: '0',
    intent: 'add_new_offering',
  });
  assert.equal(addNewOfferingResponse.status, 302);
  assert.equal(addNewOfferingResponse.headers.get('location'), '/admin/config-academica/wizard?step=offerings');

  const addExistingOfferingResponse = await admin.form('/admin/config-academica/wizard/step/offerings', {
    levelKey: 'stage_1_level_2',
    [`catalogSelections[subject_${existingSubject.id}][selected]`]: '1',
    [`catalogSelections[subject_${existingSubject.id}][weeklyHoursTarget]`]: '2',
    [`catalogSelections[subject_${existingSubject.id}][isOptative]`]: '0',
    intent: 'save_catalog',
  });
  assert.equal(addExistingOfferingResponse.status, 302);
  assert.equal(addExistingOfferingResponse.headers.get('location'), '/admin/config-academica/wizard?step=offerings');

  const continueOfferingsResponse = await admin.form('/admin/config-academica/wizard/step/offerings', {
    intent: 'save_and_continue',
  });
  assert.equal(continueOfferingsResponse.status, 302);
  assert.equal(continueOfferingsResponse.headers.get('location'), '/admin/config-academica/wizard?step=teaching');

  const teachingStepResponse = await admin.form('/admin/config-academica/wizard/step/teaching', {
    'tutors[stage_1_level_1_group_1][teacherId]': String(tempAdmin.id),
    'tutors[stage_1_level_1_group_1][fromDate]': '2027-09-01',
    'tutors[stage_1_level_1_group_1][toDate]': '',
    'tutors[stage_1_level_1_group_2][teacherId]': String(tempAdmin.id),
    'tutors[stage_1_level_1_group_2][fromDate]': '2027-09-01',
    'tutors[stage_1_level_1_group_2][toDate]': '',
    'tutors[stage_1_level_2_group_1][teacherId]': String(tempAdmin.id),
    'tutors[stage_1_level_2_group_1][fromDate]': '2027-09-01',
    'tutors[stage_1_level_2_group_1][toDate]': '',
    'assignments[stage_1_level_1_group_1][offering_2][mainTeacherId]': String(tempAdmin.id),
    'assignments[stage_1_level_1_group_1][offering_2][supportTeacherId]': '',
    'assignments[stage_1_level_1_group_2][offering_2][mainTeacherId]': String(tempAdmin.id),
    'assignments[stage_1_level_1_group_2][offering_2][supportTeacherId]': '',
    'assignments[stage_1_level_2_group_1][offering_3][mainTeacherId]': String(tempAdmin.id),
    'assignments[stage_1_level_2_group_1][offering_3][supportTeacherId]': '',
    intent: 'save_and_continue',
  });
  assert.equal(teachingStepResponse.status, 302);
  assert.equal(teachingStepResponse.headers.get('location'), '/admin/config-academica/wizard?step=review');

  const finalizeResponse = await admin.form('/admin/config-academica/wizard/finalizar', {});
  assert.equal(finalizeResponse.status, 302);
  assert.match(finalizeResponse.headers.get('location') || '', /^\/admin\/config-academica\?courseId=\d+$/);

  const createdCourseResult = await pool.query(
    'SELECT id, name, status FROM academic_years WHERE name = $1 LIMIT 1',
    [courseName]
  );
  assert.equal(createdCourseResult.rows.length, 1);
  const createdCourse = createdCourseResult.rows[0];
  createdCourseIds.add(createdCourse.id);
  assert.equal(createdCourse.status, 'draft');

  const countsResult = await pool.query(
    `
    SELECT
      (SELECT COUNT(*)::int FROM academic_stages WHERE academic_year_id = $1) AS stages_count,
      (SELECT COUNT(*)::int FROM academic_levels WHERE academic_year_id = $1) AS levels_count,
      (SELECT COUNT(*)::int FROM academic_config_groups WHERE academic_year_id = $1) AS groups_count,
      (SELECT COUNT(*)::int FROM academic_subject_offerings WHERE academic_year_id = $1) AS offerings_count,
      (SELECT COUNT(*)::int FROM academic_group_subjects WHERE academic_year_id = $1) AS group_subjects_count,
      (SELECT COUNT(*)::int FROM academic_teacher_assignments WHERE academic_year_id = $1) AS assignments_count,
      (SELECT COUNT(*)::int FROM academic_group_tutorships WHERE academic_year_id = $1) AS tutorships_count
  `,
    [createdCourse.id]
  );
  const counts = countsResult.rows[0];
  assert.equal(counts.stages_count, 1);
  assert.equal(counts.levels_count, 2);
  assert.equal(counts.groups_count, 3);
  assert.equal(counts.offerings_count, 2);
  assert.equal(counts.group_subjects_count, 3);
  assert.equal(counts.assignments_count, 3);
  assert.equal(counts.tutorships_count, 3);

  const createdSubjectResult = await pool.query(
    'SELECT id, code, name FROM academic_catalog_subjects WHERE code = $1 LIMIT 1',
    [newSubjectCode]
  );
  assert.equal(createdSubjectResult.rows.length, 1);
  assert.equal(createdSubjectResult.rows[0].name, 'Taller de automatizacion');
});
