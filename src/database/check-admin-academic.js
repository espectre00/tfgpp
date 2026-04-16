require('../config/env');

const { getDb } = require('./connection');

async function checkAdminAcademic() {
  const db = await getDb();

  const admin = await db.get("SELECT id, username, role FROM users WHERE username = 'admin' LIMIT 1");

  if (!admin) {
    throw new Error('No existe ningun usuario admin en la base de datos.');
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
    ORDER BY academic_groups.level_name ASC, academic_groups.section_name ASC, academic_subjects.name ASC
  `,
    [admin.id]
  );

  console.log(JSON.stringify({ admin, count: assignments.length, assignments }, null, 2));
}

checkAdminAcademic().catch((error) => {
  console.error(error);
  process.exit(1);
});
