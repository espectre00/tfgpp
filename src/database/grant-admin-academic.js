require('../config/env');

const { getDb } = require('./connection');

function getInsertAssignmentSql(db) {
  if (db.dialect === 'postgres') {
    return `
      INSERT INTO teaching_assignments (teacher_id, group_id, subject_id)
      VALUES (?, ?, ?)
      ON CONFLICT (teacher_id, group_id, subject_id) DO NOTHING
    `;
  }

  return `
    INSERT OR IGNORE INTO teaching_assignments (teacher_id, group_id, subject_id)
    VALUES (?, ?, ?)
  `;
}

async function grantAdminAcademicAssignments() {
  const db = await getDb();

  const admin = await db.get("SELECT id, username FROM users WHERE username = 'admin' LIMIT 1");

  if (!admin) {
    throw new Error('No existe ningun usuario admin en la base de datos.');
  }

  const groups = await db.all('SELECT id FROM academic_groups ORDER BY id ASC');
  const subjects = await db.all('SELECT id FROM academic_subjects ORDER BY id ASC');

  if (!groups.length || !subjects.length) {
    console.log('No hay grupos o asignaturas academicas para asignar al admin.');
    return;
  }

  const insertSql = getInsertAssignmentSql(db);
  let inserted = 0;

  await db.transaction(async (transactionDb) => {
    for (const group of groups) {
      for (const subject of subjects) {
        const result = await transactionDb.run(insertSql, [admin.id, group.id, subject.id]);
        inserted += result.changes || 0;
      }
    }
  });

  const totalAssignments = await db.get('SELECT COUNT(*) AS count FROM teaching_assignments WHERE teacher_id = ?', [admin.id]);

  console.log(`Asignaciones academicas anadidas para admin: ${inserted}`);
  console.log(`Total de asignaciones academicas del admin: ${totalAssignments.count}`);
}

grantAdminAcademicAssignments().catch((error) => {
  console.error('No se pudo asignar la carga academica al admin:', error);
  process.exit(1);
});
