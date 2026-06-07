/*
 * Crea una clase de demostración "2º Bachillerato A" (asignada al usuario admin)
 * con categorías ponderadas, tareas, 7 alumnos y sus calificaciones, para las capturas.
 * Es idempotente: si el grupo ya tiene alumnos, no hace nada.
 * Uso: node scripts/seed-clase-2bach.js
 */
require('../src/config/env');
const { ensureDatabaseReady, getDb } = require('../src/database/connection');

const LEVEL = '2º Bachillerato';
const SECTION = 'A';
const SUBJECT = 'Tecnologías de la Información y la Comunicación';

const CATEGORIES = [
  { name: 'Exámenes', weight: 50 },
  { name: 'Proyectos', weight: 30 },
  { name: 'Tareas', weight: 20 },
];

// Tareas: [categoría índice, tipo, título, fecha, max]
const TASKS = [
  [0, 'examen', 'Examen temas 1-3', '2026-10-15', 10],
  [0, 'examen', 'Examen temas 4-6', '2026-11-19', 10],
  [1, 'proyecto', 'Proyecto: aplicación web', '2026-11-28', 10],
  [2, 'tarea', 'Tareas y participación', '2026-12-05', 10],
];

const STUDENTS = [
  ['Adrián', 'Gil Romero'],
  ['Noa', 'Ramos Díaz'],
  ['Hugo', 'Castro Iglesias'],
  ['Valeria', 'Núñez Ferrer'],
  ['Mario', 'Prieto Cano'],
  ['Daniela', 'Vargas León'],
  ['Iván', 'Soto Méndez'],
];

// Notas por alumno y tarea (mismo orden que STUDENTS y TASKS).
const GRADES = [
  [8.5, 7.75, 9, 8],
  [6, 5.5, 7.25, 6.5],
  [9.25, 9.5, 9, 9.75],
  [4.5, 5, 6, 5.5],
  [7, 6.75, 8, 7.5],
  [8, 8.25, 7.5, 9],
  [3.5, 4.25, 5.5, 6],
];

async function getOrInsertId(db, selectSql, params, insertSql, insertParams) {
  const existing = await db.get(selectSql, params);
  if (existing && existing.id) return existing.id;
  const result = await db.run(`${insertSql} RETURNING id`, insertParams);
  return result.lastID;
}

async function main() {
  await ensureDatabaseReady();
  const db = await getDb();

  await db.transaction(async (tx) => {
    const admin = await tx.get("SELECT id FROM users WHERE username = 'admin'");
    if (!admin) throw new Error('No existe el usuario admin. Ejecuta antes npm run seed.');
    const adminId = admin.id;

    const groupId = await getOrInsertId(
      tx,
      'SELECT id FROM academic_groups WHERE level_name = ? AND section_name = ?',
      [LEVEL, SECTION],
      'INSERT INTO academic_groups (level_name, section_name) VALUES (?, ?)',
      [LEVEL, SECTION]
    );

    const studentCount = await tx.get('SELECT COUNT(*)::int AS n FROM group_students WHERE group_id = ?', [groupId]);
    if (Number(studentCount.n) > 0) {
      console.log(`La clase ${LEVEL} ${SECTION} ya tiene ${studentCount.n} alumnos. No se modifica nada.`);
      return;
    }

    const subjectId = await getOrInsertId(
      tx,
      'SELECT id FROM academic_subjects WHERE name = ?',
      [SUBJECT],
      'INSERT INTO academic_subjects (name) VALUES (?)',
      [SUBJECT]
    );

    const assignmentId = await getOrInsertId(
      tx,
      'SELECT id FROM teaching_assignments WHERE teacher_id = ? AND group_id = ? AND subject_id = ?',
      [adminId, groupId, subjectId],
      'INSERT INTO teaching_assignments (teacher_id, group_id, subject_id) VALUES (?, ?, ?)',
      [adminId, groupId, subjectId]
    );

    const categoryIds = [];
    for (const c of CATEGORIES) {
      const r = await tx.run(
        'INSERT INTO evaluation_categories (assignment_id, name, weight) VALUES (?, ?, ?) RETURNING id',
        [assignmentId, c.name, c.weight]
      );
      categoryIds.push(r.lastID);
    }

    const taskIds = [];
    for (const [catIdx, type, title, date, max] of TASKS) {
      const r = await tx.run(
        `INSERT INTO evaluation_tasks (assignment_id, category_id, task_type, title, description, task_date, max_score, observations)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
        [assignmentId, categoryIds[catIdx], type, title, `${title} (2.º Bachillerato A)`, date, max, null]
      );
      taskIds.push(r.lastID);
    }

    const studentIds = [];
    for (const [first, last] of STUDENTS) {
      const r = await tx.run('INSERT INTO students (first_name, last_name) VALUES (?, ?) RETURNING id', [first, last]);
      studentIds.push(r.lastID);
      await tx.run('INSERT INTO group_students (group_id, student_id) VALUES (?, ?)', [groupId, r.lastID]);
    }

    let gradeCount = 0;
    for (let s = 0; s < studentIds.length; s += 1) {
      for (let t = 0; t < taskIds.length; t += 1) {
        const score = GRADES[s][t];
        if (score === null || score === undefined) continue;
        await tx.run('INSERT INTO student_grades (task_id, student_id, score) VALUES (?, ?, ?)', [taskIds[t], studentIds[s], score]);
        gradeCount += 1;
      }
    }

    console.log(`Clase "${LEVEL} ${SECTION}" creada: asignatura "${SUBJECT}", ${CATEGORIES.length} categorías, ${TASKS.length} tareas, ${STUDENTS.length} alumnos, ${gradeCount} calificaciones (profesor: admin).`);
  });
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('No se pudo crear la clase de demostración:', error.message);
    process.exit(1);
  });
