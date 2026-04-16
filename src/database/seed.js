require('../config/env');

const bcrypt = require('bcrypt');

const { getDb } = require('./connection');
const { ensureSchema } = require('./schema');

async function seed() {
  await ensureSchema();
  const db = await getDb();

  const adminPassword = await bcrypt.hash('Admin1234', 10);
  const teacherPassword = await bcrypt.hash('Profesor1234', 10);

  try {
    await db.exec('BEGIN TRANSACTION;');
    await db.exec(`
      DELETE FROM attendance_records;
      DELETE FROM attendance_sessions;
      DELETE FROM student_grades;
      DELETE FROM evaluation_tasks;
      DELETE FROM evaluation_categories;
      DELETE FROM group_students;
      DELETE FROM students;
      DELETE FROM teaching_assignments;
      DELETE FROM academic_subjects;
      DELETE FROM academic_groups;
      DELETE FROM schedule_blocks;
      DELETE FROM personal_events;
      DELETE FROM general_events;
      DELETE FROM messages;
      DELETE FROM conversation_participants;
      DELETE FROM conversations;
      DELETE FROM announcements;
      DELETE FROM incidents;
      DELETE FROM users;
      DELETE FROM sqlite_sequence;
    `);

    const insertUser = await db.prepare(`
      INSERT INTO users (full_name, username, email, password_hash, role, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const admin = await insertUser.run(
      'Administrador General',
      'admin',
      'admin@centro.local',
      adminPassword,
      'admin',
      1
    );

    const teacherOne = await insertUser.run(
      'Maria Lopez',
      'mlopez',
      'mlopez@centro.local',
      teacherPassword,
      'profesor',
      1
    );

    const teacherTwo = await insertUser.run(
      'Antonio Garcia',
      'agarcia',
      'agarcia@centro.local',
      teacherPassword,
      'profesor',
      1
    );

    const teacherThree = await insertUser.run(
      'Laura Sanchez',
      'lsanchez',
      'lsanchez@centro.local',
      teacherPassword,
      'profesor',
      1
    );

    await insertUser.finalize();

    const insertIncident = await db.prepare(`
      INSERT INTO incidents (title, description, location, priority, status, created_by)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    await insertIncident.run(
      'Proyector del aula 2A sin imagen',
      'El proyector enciende pero no muestra senal desde el ordenador del aula.',
      'Aula 2A',
      'alta',
      'abierta',
      teacherOne.lastID
    );

    await insertIncident.run(
      'Impresora con atasco frecuente',
      'La impresora de la sala de profesores se atasca al imprimir varias paginas.',
      'Sala de profesores',
      'media',
      'en_proceso',
      teacherTwo.lastID
    );

    await insertIncident.run(
      'Conexion lenta en aula de informatica',
      'Los equipos tardan varios minutos en cargar recursos compartidos.',
      'Aula de informatica',
      'alta',
      'abierta',
      teacherThree.lastID
    );

    await insertIncident.run(
      'Altavoces sin sonido en biblioteca',
      'El equipo multimedia no saca audio durante las presentaciones.',
      'Biblioteca',
      'baja',
      'resuelta',
      admin.lastID
    );

    await insertIncident.finalize();

    const insertAnnouncement = await db.prepare(`
      INSERT INTO announcements (title, content, author_id)
      VALUES (?, ?, ?)
    `);

    await insertAnnouncement.run(
      'Revision de equipos el viernes',
      'El viernes por la tarde se realizara una revision preventiva de los equipos del ala norte.',
      admin.lastID
    );

    await insertAnnouncement.run(
      'Nueva norma de uso de aulas TIC',
      'Se recuerda registrar cualquier incidencia tecnica en el panel interno antes de comunicarla por otros medios.',
      teacherOne.lastID
    );

    await insertAnnouncement.run(
      'Actualizacion de credenciales de red',
      'El personal debe comprobar el acceso a los recursos compartidos antes del lunes.',
      admin.lastID
    );

    await insertAnnouncement.finalize();

    const insertGeneralEvent = await db.prepare(`
      INSERT INTO general_events (title, description, event_date, start_time, end_time, event_type, location, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    await insertGeneralEvent.run(
      'Reunion de coordinacion TIC',
      'Puesta en comun de incidencias tecnicas, estado de equipos y necesidades del trimestre.',
      '2026-04-20',
      '10:30',
      '11:30',
      'reunion',
      'Sala de profesores',
      admin.lastID
    );

    await insertGeneralEvent.run(
      'Evaluacion del segundo trimestre',
      'Sesion de evaluacion con el equipo docente para revision de resultados y medidas de apoyo.',
      '2026-04-24',
      '12:00',
      '14:00',
      'evaluacion',
      'Aula multiusos',
      admin.lastID
    );

    await insertGeneralEvent.run(
      'Reserva del salon de actos',
      'Reserva del salon de actos para la charla de orientacion del departamento.',
      '2026-04-28',
      '09:00',
      '11:00',
      'reserva_espacio',
      'Salon de actos',
      teacherOne.lastID
    );

    await insertGeneralEvent.finalize();

    const insertPersonalEvent = await db.prepare(`
      INSERT INTO personal_events (user_id, title, description, event_date, start_time, end_time, category)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    await insertPersonalEvent.run(
      teacherOne.lastID,
      'Preparar materiales de redes',
      'Revisar practicas y adaptar guion para la sesion del jueves.',
      '2026-04-21',
      '16:00',
      '17:30',
      'Preparacion'
    );

    await insertPersonalEvent.run(
      teacherTwo.lastID,
      'Tutoria con familias',
      'Reunion con familias del grupo para seguimiento academico.',
      '2026-04-22',
      '17:00',
      '18:00',
      'Tutoria'
    );

    await insertPersonalEvent.finalize();

    const insertScheduleBlock = await db.prepare(`
      INSERT INTO schedule_blocks (user_id, day_of_week, start_time, end_time, group_name, subject_name, classroom, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    await insertScheduleBlock.run(teacherOne.lastID, 1, '08:15', '09:10', '1º SMR', 'Montaje y mantenimiento', 'Taller 1', admin.lastID);
    await insertScheduleBlock.run(teacherOne.lastID, 1, '09:10', '10:05', '2º SMR', 'Redes locales', 'Aula TIC 1', admin.lastID);
    await insertScheduleBlock.run(teacherOne.lastID, 3, '11:35', '12:30', '2º SMR', 'Servicios en red', 'Aula TIC 2', admin.lastID);
    await insertScheduleBlock.run(teacherOne.lastID, 5, '10:30', '11:25', '1º SMR', 'Sistemas operativos en red', 'Aula TIC 1', admin.lastID);
    await insertScheduleBlock.run(teacherTwo.lastID, 2, '08:15', '09:10', '1º SMR', 'Aplicaciones ofimaticas', 'Aula 3B', admin.lastID);
    await insertScheduleBlock.run(teacherTwo.lastID, 4, '12:30', '13:25', '2º SMR', 'Seguridad informatica', 'Aula TIC 2', admin.lastID);
    await insertScheduleBlock.run(teacherThree.lastID, 1, '12:30', '13:25', '1º SMR', 'Redes locales', 'Aula TIC 1', admin.lastID);
    await insertScheduleBlock.run(teacherThree.lastID, 3, '08:15', '09:10', '2º SMR', 'Aplicaciones web', 'Aula TIC 2', admin.lastID);

    await insertScheduleBlock.finalize();

    const insertAcademicGroup = await db.prepare(`
      INSERT INTO academic_groups (level_name, section_name)
      VALUES (?, ?)
    `);

    const groupOne = await insertAcademicGroup.run('1º ESO', 'A');
    const groupTwo = await insertAcademicGroup.run('1º ESO', 'B');
    const groupThree = await insertAcademicGroup.run('2º ESO', 'B');

    await insertAcademicGroup.finalize();

    const insertAcademicSubject = await db.prepare(`
      INSERT INTO academic_subjects (name)
      VALUES (?)
    `);

    const subjectInformatica = await insertAcademicSubject.run('Informatica');
    const subjectTecnologia = await insertAcademicSubject.run('Tecnologia');
    const subjectRedes = await insertAcademicSubject.run('Redes');
    const subjectSistemas = await insertAcademicSubject.run('Sistemas operativos');

    await insertAcademicSubject.finalize();

    const insertTeachingAssignment = await db.prepare(`
      INSERT INTO teaching_assignments (teacher_id, group_id, subject_id)
      VALUES (?, ?, ?)
    `);

    const assignmentOne = await insertTeachingAssignment.run(teacherOne.lastID, groupOne.lastID, subjectInformatica.lastID);
    const assignmentTwo = await insertTeachingAssignment.run(teacherOne.lastID, groupOne.lastID, subjectTecnologia.lastID);
    const assignmentThree = await insertTeachingAssignment.run(teacherOne.lastID, groupTwo.lastID, subjectInformatica.lastID);
    const assignmentFour = await insertTeachingAssignment.run(teacherTwo.lastID, groupThree.lastID, subjectRedes.lastID);
    const assignmentFive = await insertTeachingAssignment.run(teacherThree.lastID, groupThree.lastID, subjectSistemas.lastID);

    const academicGroups = [groupOne.lastID, groupTwo.lastID, groupThree.lastID];
    const academicSubjects = [
      subjectInformatica.lastID,
      subjectTecnologia.lastID,
      subjectRedes.lastID,
      subjectSistemas.lastID,
    ];

    for (const groupId of academicGroups) {
      for (const subjectId of academicSubjects) {
        await insertTeachingAssignment.run(admin.lastID, groupId, subjectId);
      }
    }

    await insertTeachingAssignment.finalize();

    const insertStudent = await db.prepare(`
      INSERT INTO students (first_name, last_name)
      VALUES (?, ?)
    `);

    const studentOne = await insertStudent.run('Carlos', 'Ruiz');
    const studentTwo = await insertStudent.run('Elena', 'Torres');
    const studentThree = await insertStudent.run('Marta', 'Vega');
    const studentFour = await insertStudent.run('Pablo', 'Navas');
    const studentFive = await insertStudent.run('Alicia', 'Moreno');
    const studentSix = await insertStudent.run('Bruno', 'Leon');
    const studentSeven = await insertStudent.run('Celia', 'Ortiz');
    const studentEight = await insertStudent.run('Diego', 'Serrano');
    const studentNine = await insertStudent.run('Irene', 'Campos');
    const studentTen = await insertStudent.run('Javier', 'Molina');
    const studentEleven = await insertStudent.run('Lucia', 'Perez');
    const studentTwelve = await insertStudent.run('Sergio', 'Dominguez');

    await insertStudent.finalize();

    const insertGroupStudent = await db.prepare(`
      INSERT INTO group_students (group_id, student_id)
      VALUES (?, ?)
    `);

    await insertGroupStudent.run(groupOne.lastID, studentOne.lastID);
    await insertGroupStudent.run(groupOne.lastID, studentTwo.lastID);
    await insertGroupStudent.run(groupOne.lastID, studentThree.lastID);
    await insertGroupStudent.run(groupOne.lastID, studentFour.lastID);
    await insertGroupStudent.run(groupTwo.lastID, studentFive.lastID);
    await insertGroupStudent.run(groupTwo.lastID, studentSix.lastID);
    await insertGroupStudent.run(groupTwo.lastID, studentSeven.lastID);
    await insertGroupStudent.run(groupTwo.lastID, studentEight.lastID);
    await insertGroupStudent.run(groupThree.lastID, studentNine.lastID);
    await insertGroupStudent.run(groupThree.lastID, studentTen.lastID);
    await insertGroupStudent.run(groupThree.lastID, studentEleven.lastID);
    await insertGroupStudent.run(groupThree.lastID, studentTwelve.lastID);

    await insertGroupStudent.finalize();

    const insertCategory = await db.prepare(`
      INSERT INTO evaluation_categories (assignment_id, name, weight)
      VALUES (?, ?, ?)
    `);

    const categoryExamenes = await insertCategory.run(assignmentOne.lastID, 'Examenes', 0);
    const categoryProyectos = await insertCategory.run(assignmentOne.lastID, 'Proyectos', 0);
    const categoryTareas = await insertCategory.run(assignmentOne.lastID, 'Tareas', 0);

    await insertCategory.run(assignmentTwo.lastID, 'Examenes', 0);
    await insertCategory.run(assignmentTwo.lastID, 'Proyectos', 0);
    await insertCategory.run(assignmentTwo.lastID, 'Tareas', 0);

    await insertCategory.run(assignmentThree.lastID, 'Examenes', 0);
    await insertCategory.run(assignmentThree.lastID, 'Proyectos', 0);
    await insertCategory.run(assignmentThree.lastID, 'Tareas', 0);

    await insertCategory.finalize();

    const insertTask = await db.prepare(`
      INSERT INTO evaluation_tasks (assignment_id, category_id, task_type, title, description, task_date, max_score, observations)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const taskOne = await insertTask.run(
      assignmentOne.lastID,
      categoryExamenes.lastID,
      'examen',
      'Prueba diagnostica',
      'Primer control de conceptos basicos de hardware y software.',
      '2026-04-18',
      10,
      'Actividad inicial de seguimiento.'
    );

    const taskTwo = await insertTask.run(
      assignmentOne.lastID,
      categoryProyectos.lastID,
      'proyecto',
      'Montaje de equipo basico',
      'Practica de identificacion de componentes y montaje guiado.',
      '2026-04-22',
      10,
      'Trabajo por parejas.'
    );

    const taskThree = await insertTask.run(
      assignmentOne.lastID,
      categoryTareas.lastID,
      'tarea',
      'Participacion del mes',
      'Seguimiento del trabajo diario, actitud y colaboracion.',
      '2026-04-30',
      10,
      'Evaluacion continua.'
    );

    await insertTask.finalize();

    const insertGrade = await db.prepare(`
      INSERT INTO student_grades (task_id, student_id, score)
      VALUES (?, ?, ?)
    `);

    await insertGrade.run(taskOne.lastID, studentOne.lastID, 8.5);
    await insertGrade.run(taskOne.lastID, studentTwo.lastID, 6.75);
    await insertGrade.run(taskOne.lastID, studentThree.lastID, 9.25);
    await insertGrade.run(taskOne.lastID, studentFour.lastID, 7.5);
    await insertGrade.run(taskTwo.lastID, studentOne.lastID, 9);
    await insertGrade.run(taskTwo.lastID, studentTwo.lastID, 7.25);
    await insertGrade.run(taskTwo.lastID, studentThree.lastID, 8.75);
    await insertGrade.run(taskTwo.lastID, studentFour.lastID, 6.5);
    await insertGrade.run(taskThree.lastID, studentOne.lastID, 8);
    await insertGrade.run(taskThree.lastID, studentTwo.lastID, 7);
    await insertGrade.run(taskThree.lastID, studentThree.lastID, 9.5);
    await insertGrade.run(taskThree.lastID, studentFour.lastID, 7.75);

    await insertGrade.finalize();

    const insertAttendanceSession = await db.prepare(`
      INSERT INTO attendance_sessions (assignment_id, session_date, created_by)
      VALUES (?, ?, ?)
    `);

    const attendanceSessionOne = await insertAttendanceSession.run(assignmentOne.lastID, '2026-04-14', teacherOne.lastID);
    const attendanceSessionTwo = await insertAttendanceSession.run(assignmentOne.lastID, '2026-04-16', teacherOne.lastID);

    await insertAttendanceSession.finalize();

    const insertAttendanceRecord = await db.prepare(`
      INSERT INTO attendance_records (session_id, student_id, status, note)
      VALUES (?, ?, ?, ?)
    `);

    await insertAttendanceRecord.run(attendanceSessionOne.lastID, studentOne.lastID, 'present', '');
    await insertAttendanceRecord.run(attendanceSessionOne.lastID, studentTwo.lastID, 'late', 'Llega cinco minutos tarde');
    await insertAttendanceRecord.run(attendanceSessionOne.lastID, studentThree.lastID, 'present', '');
    await insertAttendanceRecord.run(attendanceSessionOne.lastID, studentFour.lastID, 'absent', 'Sin justificar');

    await insertAttendanceRecord.run(attendanceSessionTwo.lastID, studentOne.lastID, 'present', '');
    await insertAttendanceRecord.run(attendanceSessionTwo.lastID, studentTwo.lastID, 'present', '');
    await insertAttendanceRecord.run(attendanceSessionTwo.lastID, studentThree.lastID, 'justified', 'Cita medica');
    await insertAttendanceRecord.run(attendanceSessionTwo.lastID, studentFour.lastID, 'present', '');

    await insertAttendanceRecord.finalize();

    await db.exec('COMMIT;');
  } catch (error) {
    await db.exec('ROLLBACK;');
    throw error;
  }

  console.log('Base de datos inicializada con datos de ejemplo.');
}

seed().catch((error) => {
  console.error('No se pudo completar el seed:', error);
  process.exit(1);
});
