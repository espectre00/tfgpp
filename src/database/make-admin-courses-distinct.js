require('../config/env');

const { getDb } = require('./connection');

async function makeAdminCoursesDistinct() {
  const db = await getDb();

  const admin = await db.get("SELECT id, username FROM users WHERE username = 'admin' LIMIT 1");

  if (!admin) {
    throw new Error('No existe ningun usuario admin en la base de datos.');
  }

  const groups = await db.all(
    `
      SELECT id, level_name, section_name
      FROM academic_groups
      ORDER BY id ASC
    `
  );

  const subjects = await db.all(
    `
      SELECT id, name
      FROM academic_subjects
      ORDER BY id ASC
    `
  );

  if (!groups.length || !subjects.length) {
    console.log('No hay grupos o asignaturas academicas para reasignar.');
    return;
  }

  const subjectsPerGroup = Math.min(2, subjects.length);
  const targetPairs = [];

  groups.forEach((group, groupIndex) => {
    for (let offset = 0; offset < subjectsPerGroup; offset += 1) {
      const subject = subjects[(groupIndex + offset) % subjects.length];
      targetPairs.push({
        group,
        subject,
      });
    }
  });

  try {
    await db.exec('BEGIN TRANSACTION;');

    await db.run('DELETE FROM teaching_assignments WHERE teacher_id = ?', [admin.id]);

    for (const pair of targetPairs) {
      await db.run(
        `
          INSERT INTO teaching_assignments (teacher_id, group_id, subject_id)
          VALUES (?, ?, ?)
        `,
        [admin.id, pair.group.id, pair.subject.id]
      );
    }

    await db.exec('COMMIT;');
  } catch (error) {
    await db.exec('ROLLBACK;');
    throw error;
  }

  const assignments = await db.all(
    `
      SELECT
        teaching_assignments.id,
        academic_groups.level_name,
        academic_groups.section_name,
        academic_subjects.name AS subject_name
      FROM teaching_assignments
      INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
      INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
      WHERE teaching_assignments.teacher_id = ?
      ORDER BY teaching_assignments.group_id ASC, academic_subjects.name ASC
    `,
    [admin.id]
  );

  console.log(`Asignaciones academicas actuales de ${admin.username}: ${assignments.length}`);
  console.log(
    JSON.stringify(
      assignments.map((assignment) => ({
        id: assignment.id,
        curso: `${assignment.level_name} ${assignment.section_name}`,
        asignatura: assignment.subject_name,
      })),
      null,
      2
    )
  );
}

makeAdminCoursesDistinct().catch((error) => {
  console.error('No se pudo ajustar las asignaturas del admin por curso:', error);
  process.exit(1);
});
