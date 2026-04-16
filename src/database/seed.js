require('../config/env');

const bcrypt = require('bcrypt');

const { ensureDatabaseReady, getDb } = require('./connection');

function withReturningId(sql) {
  return `${sql} RETURNING id`;
}

async function insertAndGetId(db, sql, params) {
  const result = await db.run(withReturningId(sql), params);
  return result.lastID;
}

async function resetSeedData(db) {
  await db.exec(`
    TRUNCATE TABLE
      user_sessions,
      attendance_records,
      attendance_sessions,
      student_grades,
      evaluation_tasks,
      evaluation_categories,
      group_students,
      students,
      teaching_assignments,
      academic_subjects,
      academic_groups,
      schedule_blocks,
      personal_events,
      general_events,
      messages,
      conversation_participants,
      conversations,
      announcements,
      incidents,
      users
    RESTART IDENTITY CASCADE;
  `);
}

async function seed() {
  await ensureDatabaseReady();
  const db = await getDb();

  const adminPassword = await bcrypt.hash('Admin1234', 10);
  const teacherPassword = await bcrypt.hash('Profesor1234', 10);

  await db.transaction(async (transactionDb) => {
    await resetSeedData(transactionDb);

    const adminId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO users (full_name, username, email, password_hash, role, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
      ['Administrador General', 'admin', 'admin@centro.local', adminPassword, 'admin', true]
    );

    const teacherOneId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO users (full_name, username, email, password_hash, role, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
      ['Maria Lopez', 'mlopez', 'mlopez@centro.local', teacherPassword, 'profesor', true]
    );

    const teacherTwoId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO users (full_name, username, email, password_hash, role, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
      ['Antonio Garcia', 'agarcia', 'agarcia@centro.local', teacherPassword, 'profesor', true]
    );

    const teacherThreeId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO users (full_name, username, email, password_hash, role, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
      ['Laura Sanchez', 'lsanchez', 'lsanchez@centro.local', teacherPassword, 'profesor', true]
    );

    const incidentRows = [
      ['Proyector del aula 2A sin imagen', 'El proyector enciende pero no muestra senal desde el ordenador del aula.', 'Aula 2A', 'alta', 'abierta', teacherOneId],
      ['Impresora con atasco frecuente', 'La impresora de la sala de profesores se atasca al imprimir varias paginas.', 'Sala de profesores', 'media', 'en_proceso', teacherTwoId],
      ['Conexion lenta en aula de informatica', 'Los equipos tardan varios minutos en cargar recursos compartidos.', 'Aula de informatica', 'alta', 'abierta', teacherThreeId],
      ['Altavoces sin sonido en biblioteca', 'El equipo multimedia no saca audio durante las presentaciones.', 'Biblioteca', 'baja', 'resuelta', adminId],
    ];

    for (const row of incidentRows) {
      await transactionDb.run(
        `
        INSERT INTO incidents (title, description, location, priority, status, created_by)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
        row
      );
    }

    const announcementRows = [
      ['Revision de equipos el viernes', 'El viernes por la tarde se realizara una revision preventiva de los equipos del ala norte.', adminId],
      ['Nueva norma de uso de aulas TIC', 'Se recuerda registrar cualquier incidencia tecnica en el panel interno antes de comunicarla por otros medios.', teacherOneId],
      ['Actualizacion de credenciales de red', 'El personal debe comprobar el acceso a los recursos compartidos antes del lunes.', adminId],
    ];

    for (const row of announcementRows) {
      await transactionDb.run(
        `
        INSERT INTO announcements (title, content, author_id)
        VALUES (?, ?, ?)
      `,
        row
      );
    }

    const generalEventRows = [
      ['Reunion de coordinacion TIC', 'Puesta en comun de incidencias tecnicas, estado de equipos y necesidades del trimestre.', '2026-04-20', '10:30', '11:30', 'reunion', 'Sala de profesores', adminId],
      ['Evaluacion del segundo trimestre', 'Sesion de evaluacion con el equipo docente para revision de resultados y medidas de apoyo.', '2026-04-24', '12:00', '14:00', 'evaluacion', 'Aula multiusos', adminId],
      ['Reserva del salon de actos', 'Reserva del salon de actos para la charla de orientacion del departamento.', '2026-04-28', '09:00', '11:00', 'reserva_espacio', 'Salon de actos', teacherOneId],
    ];

    for (const row of generalEventRows) {
      await transactionDb.run(
        `
        INSERT INTO general_events (title, description, event_date, start_time, end_time, event_type, location, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
        row
      );
    }

    const personalEventRows = [
      [teacherOneId, 'Preparar materiales de redes', 'Revisar practicas y adaptar guion para la sesion del jueves.', '2026-04-21', '16:00', '17:30', 'Preparacion'],
      [teacherTwoId, 'Tutoria con familias', 'Reunion con familias del grupo para seguimiento academico.', '2026-04-22', '17:00', '18:00', 'Tutoria'],
    ];

    for (const row of personalEventRows) {
      await transactionDb.run(
        `
        INSERT INTO personal_events (user_id, title, description, event_date, start_time, end_time, category)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
        row
      );
    }

    const scheduleRows = [
      [teacherOneId, 1, '08:15', '09:10', '1º SMR', 'Montaje y mantenimiento', 'Taller 1', adminId],
      [teacherOneId, 1, '09:10', '10:05', '2º SMR', 'Redes locales', 'Aula TIC 1', adminId],
      [teacherOneId, 3, '11:35', '12:30', '2º SMR', 'Servicios en red', 'Aula TIC 2', adminId],
      [teacherOneId, 5, '10:30', '11:25', '1º SMR', 'Sistemas operativos en red', 'Aula TIC 1', adminId],
      [teacherTwoId, 2, '08:15', '09:10', '1º SMR', 'Aplicaciones ofimaticas', 'Aula 3B', adminId],
      [teacherTwoId, 4, '12:30', '13:25', '2º SMR', 'Seguridad informatica', 'Aula TIC 2', adminId],
      [teacherThreeId, 1, '12:30', '13:25', '1º SMR', 'Redes locales', 'Aula TIC 1', adminId],
      [teacherThreeId, 3, '08:15', '09:10', '2º SMR', 'Aplicaciones web', 'Aula TIC 2', adminId],
    ];

    for (const row of scheduleRows) {
      await transactionDb.run(
        `
        INSERT INTO schedule_blocks (user_id, day_of_week, start_time, end_time, group_name, subject_name, classroom, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
        row
      );
    }

    const groupOneId = await insertAndGetId(
      transactionDb,
      'INSERT INTO academic_groups (level_name, section_name) VALUES (?, ?)',
      ['1º ESO', 'A']
    );
    const groupTwoId = await insertAndGetId(
      transactionDb,
      'INSERT INTO academic_groups (level_name, section_name) VALUES (?, ?)',
      ['1º ESO', 'B']
    );
    const groupThreeId = await insertAndGetId(
      transactionDb,
      'INSERT INTO academic_groups (level_name, section_name) VALUES (?, ?)',
      ['2º ESO', 'B']
    );

    const subjectInformaticaId = await insertAndGetId(transactionDb, 'INSERT INTO academic_subjects (name) VALUES (?)', ['Informatica']);
    const subjectTecnologiaId = await insertAndGetId(transactionDb, 'INSERT INTO academic_subjects (name) VALUES (?)', ['Tecnologia']);
    const subjectRedesId = await insertAndGetId(transactionDb, 'INSERT INTO academic_subjects (name) VALUES (?)', ['Redes']);
    const subjectSistemasId = await insertAndGetId(transactionDb, 'INSERT INTO academic_subjects (name) VALUES (?)', ['Sistemas operativos']);

    const assignmentOneId = await insertAndGetId(
      transactionDb,
      'INSERT INTO teaching_assignments (teacher_id, group_id, subject_id) VALUES (?, ?, ?)',
      [teacherOneId, groupOneId, subjectInformaticaId]
    );
    const assignmentTwoId = await insertAndGetId(
      transactionDb,
      'INSERT INTO teaching_assignments (teacher_id, group_id, subject_id) VALUES (?, ?, ?)',
      [teacherOneId, groupOneId, subjectTecnologiaId]
    );
    const assignmentThreeId = await insertAndGetId(
      transactionDb,
      'INSERT INTO teaching_assignments (teacher_id, group_id, subject_id) VALUES (?, ?, ?)',
      [teacherOneId, groupTwoId, subjectInformaticaId]
    );
    await insertAndGetId(
      transactionDb,
      'INSERT INTO teaching_assignments (teacher_id, group_id, subject_id) VALUES (?, ?, ?)',
      [teacherTwoId, groupThreeId, subjectRedesId]
    );
    await insertAndGetId(
      transactionDb,
      'INSERT INTO teaching_assignments (teacher_id, group_id, subject_id) VALUES (?, ?, ?)',
      [teacherThreeId, groupThreeId, subjectSistemasId]
    );

    const academicGroups = [groupOneId, groupTwoId, groupThreeId];
    const academicSubjects = [subjectInformaticaId, subjectTecnologiaId, subjectRedesId, subjectSistemasId];

    for (const groupId of academicGroups) {
      for (const subjectId of academicSubjects) {
        await transactionDb.run(
          `
          INSERT INTO teaching_assignments (teacher_id, group_id, subject_id)
          VALUES (?, ?, ?)
        `,
          [adminId, groupId, subjectId]
        );
      }
    }

    const studentIds = [];
    const studentRows = [
      ['Carlos', 'Ruiz'],
      ['Elena', 'Torres'],
      ['Marta', 'Vega'],
      ['Pablo', 'Navas'],
      ['Alicia', 'Moreno'],
      ['Bruno', 'Leon'],
      ['Celia', 'Ortiz'],
      ['Diego', 'Serrano'],
      ['Irene', 'Campos'],
      ['Javier', 'Molina'],
      ['Lucia', 'Perez'],
      ['Sergio', 'Dominguez'],
    ];

    for (const row of studentRows) {
      studentIds.push(await insertAndGetId(transactionDb, 'INSERT INTO students (first_name, last_name) VALUES (?, ?)', row));
    }

    const [studentOneId, studentTwoId, studentThreeId, studentFourId, studentFiveId, studentSixId, studentSevenId, studentEightId, studentNineId, studentTenId, studentElevenId, studentTwelveId] = studentIds;

    const groupStudentRows = [
      [groupOneId, studentOneId],
      [groupOneId, studentTwoId],
      [groupOneId, studentThreeId],
      [groupOneId, studentFourId],
      [groupTwoId, studentFiveId],
      [groupTwoId, studentSixId],
      [groupTwoId, studentSevenId],
      [groupTwoId, studentEightId],
      [groupThreeId, studentNineId],
      [groupThreeId, studentTenId],
      [groupThreeId, studentElevenId],
      [groupThreeId, studentTwelveId],
    ];

    for (const row of groupStudentRows) {
      await transactionDb.run('INSERT INTO group_students (group_id, student_id) VALUES (?, ?)', row);
    }

    const categoryExamenesId = await insertAndGetId(
      transactionDb,
      'INSERT INTO evaluation_categories (assignment_id, name, weight) VALUES (?, ?, ?)',
      [assignmentOneId, 'Examenes', 0]
    );
    const categoryProyectosId = await insertAndGetId(
      transactionDb,
      'INSERT INTO evaluation_categories (assignment_id, name, weight) VALUES (?, ?, ?)',
      [assignmentOneId, 'Proyectos', 0]
    );
    const categoryTareasId = await insertAndGetId(
      transactionDb,
      'INSERT INTO evaluation_categories (assignment_id, name, weight) VALUES (?, ?, ?)',
      [assignmentOneId, 'Tareas', 0]
    );

    for (const assignmentId of [assignmentTwoId, assignmentThreeId]) {
      await insertAndGetId(transactionDb, 'INSERT INTO evaluation_categories (assignment_id, name, weight) VALUES (?, ?, ?)', [assignmentId, 'Examenes', 0]);
      await insertAndGetId(transactionDb, 'INSERT INTO evaluation_categories (assignment_id, name, weight) VALUES (?, ?, ?)', [assignmentId, 'Proyectos', 0]);
      await insertAndGetId(transactionDb, 'INSERT INTO evaluation_categories (assignment_id, name, weight) VALUES (?, ?, ?)', [assignmentId, 'Tareas', 0]);
    }

    const taskOneId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO evaluation_tasks (assignment_id, category_id, task_type, title, description, task_date, max_score, observations)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      [assignmentOneId, categoryExamenesId, 'examen', 'Prueba diagnostica', 'Primer control de conceptos basicos de hardware y software.', '2026-04-18', 10, 'Actividad inicial de seguimiento.']
    );

    const taskTwoId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO evaluation_tasks (assignment_id, category_id, task_type, title, description, task_date, max_score, observations)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      [assignmentOneId, categoryProyectosId, 'proyecto', 'Montaje de equipo basico', 'Practica de identificacion de componentes y montaje guiado.', '2026-04-22', 10, 'Trabajo por parejas.']
    );

    const taskThreeId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO evaluation_tasks (assignment_id, category_id, task_type, title, description, task_date, max_score, observations)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `,
      [assignmentOneId, categoryTareasId, 'tarea', 'Participacion del mes', 'Seguimiento del trabajo diario, actitud y colaboracion.', '2026-04-30', 10, 'Evaluacion continua.']
    );

    const gradeRows = [
      [taskOneId, studentOneId, 8.5],
      [taskOneId, studentTwoId, 6.75],
      [taskOneId, studentThreeId, 9.25],
      [taskOneId, studentFourId, 7.5],
      [taskTwoId, studentOneId, 9],
      [taskTwoId, studentTwoId, 7.25],
      [taskTwoId, studentThreeId, 8.75],
      [taskTwoId, studentFourId, 6.5],
      [taskThreeId, studentOneId, 8],
      [taskThreeId, studentTwoId, 7],
      [taskThreeId, studentThreeId, 9.5],
      [taskThreeId, studentFourId, 7.75],
    ];

    for (const row of gradeRows) {
      await transactionDb.run('INSERT INTO student_grades (task_id, student_id, score) VALUES (?, ?, ?)', row);
    }

    const attendanceSessionOneId = await insertAndGetId(
      transactionDb,
      'INSERT INTO attendance_sessions (assignment_id, session_date, created_by) VALUES (?, ?, ?)',
      [assignmentOneId, '2026-04-14', teacherOneId]
    );
    const attendanceSessionTwoId = await insertAndGetId(
      transactionDb,
      'INSERT INTO attendance_sessions (assignment_id, session_date, created_by) VALUES (?, ?, ?)',
      [assignmentOneId, '2026-04-16', teacherOneId]
    );

    const attendanceRows = [
      [attendanceSessionOneId, studentOneId, 'present', ''],
      [attendanceSessionOneId, studentTwoId, 'late', 'Llega cinco minutos tarde'],
      [attendanceSessionOneId, studentThreeId, 'present', ''],
      [attendanceSessionOneId, studentFourId, 'absent', 'Sin justificar'],
      [attendanceSessionTwoId, studentOneId, 'present', ''],
      [attendanceSessionTwoId, studentTwoId, 'present', ''],
      [attendanceSessionTwoId, studentThreeId, 'justified', 'Cita medica'],
      [attendanceSessionTwoId, studentFourId, 'present', ''],
    ];

    for (const row of attendanceRows) {
      await transactionDb.run(
        'INSERT INTO attendance_records (session_id, student_id, status, note) VALUES (?, ?, ?, ?)',
        row
      );
    }
  });

  console.log('Base de datos inicializada con datos de ejemplo.');
}

seed().catch((error) => {
  console.error('No se pudo completar el seed:', error);
  process.exit(1);
});
