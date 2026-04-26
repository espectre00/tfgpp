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
      academic_audit_log,
      academic_year_status_history,
      part_history,
      incident_history,
      parts,
      academic_configuration_checkpoints,
      academic_planning_conflicts,
      academic_timetable_sessions,
      academic_school_days,
      academic_time_slots,
      academic_classrooms,
      academic_student_enrollments,
      academic_group_tutorships,
      academic_teacher_assignments,
      academic_group_subjects,
      academic_subject_offerings,
      academic_catalog_subjects,
      academic_config_groups,
      academic_levels,
      academic_stages,
      academic_years,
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
  const secretaryPassword = await bcrypt.hash('Secretaria1234', 10);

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

    await insertAndGetId(
      transactionDb,
      `
      INSERT INTO users (full_name, username, email, password_hash, role, is_active)
      VALUES (?, ?, ?, ?, ?, ?)
    `,
      ['Carmen Martin', 'cmartin', 'cmartin@centro.local', secretaryPassword, 'secretaria', true]
    );

    const academicYearMainId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO academic_years (name, start_date, end_date, status, created_by)
      VALUES (?, ?, ?, ?, ?)
    `,
      ['2026/2027', '2026-09-01', '2027-06-30', 'draft', adminId]
    );

    const academicYearPrevId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO academic_years (name, start_date, end_date, status, created_by)
      VALUES (?, ?, ?, ?, ?)
    `,
      ['2025/2026', '2025-09-01', '2026-06-30', 'closed', adminId]
    );

    await transactionDb.run(
      `
      UPDATE academic_years
      SET based_on_year_id = ?
      WHERE id = ?
    `,
      [academicYearPrevId, academicYearMainId]
    );

    const stageEsoId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO academic_stages (academic_year_id, code, name, stage_order)
      VALUES (?, ?, ?, ?)
    `,
      [academicYearMainId, 'ESO', 'Educacion Secundaria Obligatoria', 1]
    );

    const stageBachId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO academic_stages (academic_year_id, code, name, stage_order)
      VALUES (?, ?, ?, ?)
    `,
      [academicYearMainId, 'BACH', 'Bachillerato', 2]
    );

    const level1EsoId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO academic_levels (academic_year_id, stage_id, code, name, level_order)
      VALUES (?, ?, ?, ?, ?)
    `,
      [academicYearMainId, stageEsoId, '1ESO', '1 ESO', 1]
    );

    const level2EsoId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO academic_levels (academic_year_id, stage_id, code, name, level_order)
      VALUES (?, ?, ?, ?, ?)
    `,
      [academicYearMainId, stageEsoId, '2ESO', '2 ESO', 2]
    );

    const level1BachId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO academic_levels (academic_year_id, stage_id, code, name, level_order)
      VALUES (?, ?, ?, ?, ?)
    `,
      [academicYearMainId, stageBachId, '1BACH', '1 Bachillerato', 1]
    );

    const level2BachId = await insertAndGetId(
      transactionDb,
      `
      INSERT INTO academic_levels (academic_year_id, stage_id, code, name, level_order)
      VALUES (?, ?, ?, ?, ?)
    `,
      [academicYearMainId, stageBachId, '2BACH', '2 Bachillerato', 2]
    );

    const configGroupRows = [
      [academicYearMainId, level1EsoId, 'A', 30, 'manana', true],
      [academicYearMainId, level1EsoId, 'B', 30, 'manana', true],
      [academicYearMainId, level2EsoId, 'A', 30, 'manana', true],
      [academicYearMainId, level2EsoId, 'B', 30, 'manana', true],
      [academicYearMainId, level1BachId, 'A', 32, 'manana', true],
      [academicYearMainId, level1BachId, 'B', 32, 'manana', true],
      [academicYearMainId, level2BachId, 'A', 32, 'manana', true],
      [academicYearMainId, level2BachId, 'B', 32, 'manana', true],
    ];

    const configGroupIds = [];

    for (const row of configGroupRows) {
      configGroupIds.push(
        await insertAndGetId(
          transactionDb,
          `
          INSERT INTO academic_config_groups (academic_year_id, level_id, name, capacity, shift, is_active)
          VALUES (?, ?, ?, ?, ?, ?)
        `,
          row
        )
      );
    }

    const catalogSubjectRows = [
      ['MAT1', 'Matematicas', 'troncal', 4, true],
      ['LEN1', 'Lengua Castellana', 'troncal', 4, true],
      ['ING1', 'Ingles', 'troncal', 3, true],
      ['BIO1', 'Biologia y Geologia', 'especifica', 3, true],
      ['TEC1', 'Tecnologia', 'especifica', 2, true],
      ['FIS1', 'Fisica y Quimica', 'especifica', 3, true],
      ['MUS1', 'Musica', 'especifica', 2, true],
      ['PLA1', 'Plastica', 'especifica', 2, true],
      ['FIL1', 'Filosofia', 'troncal', 3, true],
      ['HIS1', 'Historia', 'troncal', 3, true],
      ['ECO1', 'Economia', 'optativa', 3, true],
      ['TIC1', 'Tecnologias de la Informacion', 'optativa', 2, true],
    ];

    const catalogSubjectIds = [];

    for (const row of catalogSubjectRows) {
      catalogSubjectIds.push(
        await insertAndGetId(
          transactionDb,
          `
          INSERT INTO academic_catalog_subjects (code, name, kind, weekly_hours_ref, is_active)
          VALUES (?, ?, ?, ?, ?)
        `,
          row
        )
      );
    }

    const levelIdsForOffer = [level1EsoId, level2EsoId, level1BachId, level2BachId];
    const offeringRows = [];

    for (const levelId of levelIdsForOffer) {
      for (const subjectId of catalogSubjectIds.slice(0, 8)) {
        offeringRows.push([academicYearMainId, levelId, subjectId, false, 2]);
      }

      for (const subjectId of catalogSubjectIds.slice(8, 12)) {
        offeringRows.push([academicYearMainId, levelId, subjectId, true, 2]);
      }
    }

    for (const row of offeringRows) {
      await transactionDb.run(
        `
        INSERT INTO academic_subject_offerings (academic_year_id, level_id, subject_id, is_optative, weekly_hours_target)
        VALUES (?, ?, ?, ?, ?)
      `,
        row
      );
    }

    const subjectRowsForGrouping = await transactionDb.all(
      `
      SELECT id, kind, weekly_hours_ref
      FROM academic_catalog_subjects
      WHERE is_active = true
      ORDER BY id ASC
    `
    );

    const teacherIds = [teacherOneId, teacherTwoId, teacherThreeId, adminId];
    let teacherCursor = 0;

    for (const groupId of configGroupIds) {
      for (const subjectRow of subjectRowsForGrouping) {
        const groupSubjectId = await insertAndGetId(
          transactionDb,
          `
          INSERT INTO academic_group_subjects (academic_year_id, group_id, subject_id, weekly_hours_target, is_optative)
          VALUES (?, ?, ?, ?, ?)
        `,
          [academicYearMainId, groupId, subjectRow.id, subjectRow.weekly_hours_ref || 2, subjectRow.kind === 'optativa']
        );

        const teacherId = teacherIds[teacherCursor % teacherIds.length];
        teacherCursor += 1;

        await transactionDb.run(
          `
          INSERT INTO academic_teacher_assignments (academic_year_id, group_subject_id, teacher_id, assignment_role)
          VALUES (?, ?, ?, ?)
        `,
          [academicYearMainId, groupSubjectId, teacherId, 'main']
        );

        if (teacherId !== adminId && subjectRow.kind !== 'optativa' && groupSubjectId % 3 === 0) {
          await transactionDb.run(
            `
            INSERT INTO academic_teacher_assignments (academic_year_id, group_subject_id, teacher_id, assignment_role)
            VALUES (?, ?, ?, ?)
          `,
            [academicYearMainId, groupSubjectId, adminId, 'support']
          );
        }
      }
    }

    for (let index = 0; index < configGroupIds.length; index += 1) {
      const groupId = configGroupIds[index];
      const tutorTeacherId = teacherIds[index % teacherIds.length];

      await transactionDb.run(
        `
        INSERT INTO academic_group_tutorships (academic_year_id, group_id, teacher_id, from_date, to_date, is_active)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
        [academicYearMainId, groupId, tutorTeacherId, '2026-09-01', null, true]
      );
    }

    const timeSlotRows = [
      [academicYearMainId, '1a hora', 1, '08:15', '09:10', false],
      [academicYearMainId, '2a hora', 2, '09:10', '10:05', false],
      [academicYearMainId, '3a hora', 3, '10:30', '11:25', false],
      [academicYearMainId, 'Recreo', 4, '11:25', '11:55', true],
      [academicYearMainId, '4a hora', 5, '11:55', '12:50', false],
      [academicYearMainId, '5a hora', 6, '12:50', '13:45', false],
      [academicYearMainId, '6a hora', 7, '13:45', '14:40', false],
    ];

    const timeSlotIdByOrder = new Map();

    for (const row of timeSlotRows) {
      const [yearId, label, slotOrder, startTime, endTime, isBreak] = row;
      const timeSlotId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO academic_time_slots (academic_year_id, label, slot_order, start_time, end_time, is_break)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
        [yearId, label, slotOrder, startTime, endTime, isBreak]
      );

      timeSlotIdByOrder.set(slotOrder, timeSlotId);
    }

    const schoolDayRows = [
      [academicYearMainId, 1, 'Lunes', true],
      [academicYearMainId, 2, 'Martes', true],
      [academicYearMainId, 3, 'Miercoles', true],
      [academicYearMainId, 4, 'Jueves', true],
      [academicYearMainId, 5, 'Viernes', true],
      [academicYearMainId, 6, 'Sabado', false],
      [academicYearMainId, 7, 'Domingo', false],
    ];

    for (const row of schoolDayRows) {
      await transactionDb.run(
        `
        INSERT INTO academic_school_days (academic_year_id, day_of_week, label, is_school_day)
        VALUES (?, ?, ?, ?)
      `,
        row
      );
    }

    const classroomRows = [
      ['AULA-TIC-1', 'Aula TIC 1', 'informatica', 30, true],
      ['AULA-TIC-2', 'Aula TIC 2', 'informatica', 30, true],
      ['LAB-CIEN', 'Laboratorio de Ciencias', 'lab', 28, true],
      ['TALL-TEC', 'Taller de Tecnologia', 'taller', 24, true],
      ['AULA-101', 'Aula 101', 'general', 32, true],
      ['AULA-102', 'Aula 102', 'general', 32, true],
      ['AULA-201', 'Aula 201', 'general', 32, true],
      ['AULA-202', 'Aula 202', 'general', 32, true],
      ['BIBLIO', 'Biblioteca', 'biblioteca', 40, true],
      ['GIMNASIO', 'Gimnasio', 'gimnasio', 60, true],
    ];

    const classroomIds = [];

    for (const row of classroomRows) {
      classroomIds.push(
        await insertAndGetId(
          transactionDb,
          `
          INSERT INTO academic_classrooms (code, name, kind, capacity, is_active)
          VALUES (?, ?, ?, ?, ?)
        `,
          row
        )
      );
    }

    const mainTeacherAssignments = await transactionDb.all(
      `
      SELECT
        ta.id AS teacher_assignment_id,
        ta.teacher_id,
        gs.id AS group_subject_id,
        gs.group_id,
        gs.subject_id
      FROM academic_teacher_assignments ta
      INNER JOIN academic_group_subjects gs ON gs.id = ta.group_subject_id
      WHERE ta.academic_year_id = ?
        AND ta.assignment_role = 'main'
      ORDER BY gs.group_id ASC, gs.subject_id ASC
    `,
      [academicYearMainId]
    );

    const assignmentsByGroup = new Map();
    const assignmentsByTeacher = new Map();

    for (const assignment of mainTeacherAssignments) {
      if (!assignmentsByGroup.has(assignment.group_id)) {
        assignmentsByGroup.set(assignment.group_id, []);
      }
      assignmentsByGroup.get(assignment.group_id).push(assignment);

      if (!assignmentsByTeacher.has(assignment.teacher_id)) {
        assignmentsByTeacher.set(assignment.teacher_id, []);
      }
      assignmentsByTeacher.get(assignment.teacher_id).push(assignment);
    }

    const baseWeeklyTemplate = [
      { dayOfWeek: 1, slotOrder: 1 },
      { dayOfWeek: 1, slotOrder: 2 },
      { dayOfWeek: 2, slotOrder: 1 },
      { dayOfWeek: 2, slotOrder: 2 },
      { dayOfWeek: 3, slotOrder: 1 },
      { dayOfWeek: 3, slotOrder: 2 },
      { dayOfWeek: 4, slotOrder: 1 },
      { dayOfWeek: 5, slotOrder: 1 },
    ];

    let classroomCursor = 0;

    for (const groupId of configGroupIds) {
      const groupAssignments = assignmentsByGroup.get(groupId) || [];
      const sessionsToCreate = Math.min(baseWeeklyTemplate.length, groupAssignments.length);

      for (let index = 0; index < sessionsToCreate; index += 1) {
        const template = baseWeeklyTemplate[index];
        const assignment = groupAssignments[index];
        const classroomId = classroomIds[classroomCursor % classroomIds.length];
        classroomCursor += 1;

        await transactionDb.run(
          `
          INSERT INTO academic_timetable_sessions (
            academic_year_id,
            group_subject_id,
            teacher_assignment_id,
            day_of_week,
            time_slot_id,
            classroom_id,
            session_type,
            notes,
            created_by
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
          [
            academicYearMainId,
            assignment.group_subject_id,
            assignment.teacher_assignment_id,
            template.dayOfWeek,
            timeSlotIdByOrder.get(template.slotOrder),
            classroomId,
            'lectiva',
            null,
            adminId,
          ]
        );
      }
    }

    const usedExtraAssignmentIds = new Set();

    function markAssignmentsUsed(assignments) {
      for (const assignment of assignments) {
        if (assignment) {
          usedExtraAssignmentIds.add(assignment.teacher_assignment_id);
        }
      }
    }

    function takeFreeAssignments(list, amount) {
      const picked = [];

      for (const assignment of list) {
        if (usedExtraAssignmentIds.has(assignment.teacher_assignment_id)) {
          continue;
        }

        picked.push(assignment);
        if (picked.length === amount) {
          break;
        }
      }

      return picked.length === amount ? picked : [];
    }

    let teacherOverlapSessionId = null;
    let groupOverlapSessionId = null;
    let classroomOverlapSessionId = null;
    let missingClassroomSessionId = null;
    let missingAssignmentSessionId = null;

    const teacherOverlapPair = Array.from(assignmentsByTeacher.values())
      .map((list) => takeFreeAssignments(list, 2))
      .find((pair) => pair.length === 2);

    if (teacherOverlapPair && teacherOverlapPair.length === 2) {
      markAssignmentsUsed(teacherOverlapPair);

      const sessionAId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO academic_timetable_sessions (
          academic_year_id, group_subject_id, teacher_assignment_id, day_of_week, time_slot_id, classroom_id, session_type, notes, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          teacherOverlapPair[0].group_subject_id,
          teacherOverlapPair[0].teacher_assignment_id,
          5,
          timeSlotIdByOrder.get(6),
          classroomIds[0],
          'lectiva',
          'Sesion de prueba para solape de docente',
          adminId,
        ]
      );

      const sessionBId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO academic_timetable_sessions (
          academic_year_id, group_subject_id, teacher_assignment_id, day_of_week, time_slot_id, classroom_id, session_type, notes, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          teacherOverlapPair[1].group_subject_id,
          teacherOverlapPair[1].teacher_assignment_id,
          5,
          timeSlotIdByOrder.get(6),
          classroomIds[1],
          'lectiva',
          'Sesion de prueba para solape de docente',
          adminId,
        ]
      );

      teacherOverlapSessionId = sessionAId;

      await transactionDb.run(
        `
        INSERT INTO academic_planning_conflicts (
          academic_year_id,
          conflict_type,
          severity,
          status,
          day_of_week,
          time_slot_id,
          teacher_id,
          session_id,
          details
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          'teacher_overlap',
          'blocking',
          'open',
          5,
          timeSlotIdByOrder.get(6),
          teacherOverlapPair[0].teacher_id,
          sessionAId,
          `Solape detectado para docente en sesiones ${sessionAId} y ${sessionBId}.`,
        ]
      );
    }

    const groupOverlapPair = Array.from(assignmentsByGroup.values())
      .map((list) => takeFreeAssignments(list, 2))
      .find((pair) => pair.length === 2);

    if (groupOverlapPair && groupOverlapPair.length === 2) {
      markAssignmentsUsed(groupOverlapPair);

      const sessionAId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO academic_timetable_sessions (
          academic_year_id, group_subject_id, teacher_assignment_id, day_of_week, time_slot_id, classroom_id, session_type, notes, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          groupOverlapPair[0].group_subject_id,
          groupOverlapPair[0].teacher_assignment_id,
          2,
          timeSlotIdByOrder.get(6),
          classroomIds[2],
          'lectiva',
          'Sesion de prueba para solape de grupo',
          adminId,
        ]
      );

      const sessionBId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO academic_timetable_sessions (
          academic_year_id, group_subject_id, teacher_assignment_id, day_of_week, time_slot_id, classroom_id, session_type, notes, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          groupOverlapPair[1].group_subject_id,
          groupOverlapPair[1].teacher_assignment_id,
          2,
          timeSlotIdByOrder.get(6),
          classroomIds[3],
          'lectiva',
          'Sesion de prueba para solape de grupo',
          adminId,
        ]
      );

      groupOverlapSessionId = sessionAId;

      await transactionDb.run(
        `
        INSERT INTO academic_planning_conflicts (
          academic_year_id,
          conflict_type,
          severity,
          status,
          day_of_week,
          time_slot_id,
          group_id,
          session_id,
          details
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          'group_overlap',
          'blocking',
          'open',
          2,
          timeSlotIdByOrder.get(6),
          groupOverlapPair[0].group_id,
          sessionAId,
          `Solape detectado para grupo en sesiones ${sessionAId} y ${sessionBId}.`,
        ]
      );
    }

    const freeAssignmentsForClassroomOverlap = takeFreeAssignments(mainTeacherAssignments, 2);

    if (freeAssignmentsForClassroomOverlap.length === 2) {
      markAssignmentsUsed(freeAssignmentsForClassroomOverlap);

      const sessionAId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO academic_timetable_sessions (
          academic_year_id, group_subject_id, teacher_assignment_id, day_of_week, time_slot_id, classroom_id, session_type, notes, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          freeAssignmentsForClassroomOverlap[0].group_subject_id,
          freeAssignmentsForClassroomOverlap[0].teacher_assignment_id,
          4,
          timeSlotIdByOrder.get(6),
          classroomIds[4],
          'lectiva',
          'Sesion de prueba para solape de aula',
          adminId,
        ]
      );

      const sessionBId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO academic_timetable_sessions (
          academic_year_id, group_subject_id, teacher_assignment_id, day_of_week, time_slot_id, classroom_id, session_type, notes, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          freeAssignmentsForClassroomOverlap[1].group_subject_id,
          freeAssignmentsForClassroomOverlap[1].teacher_assignment_id,
          4,
          timeSlotIdByOrder.get(6),
          classroomIds[4],
          'lectiva',
          'Sesion de prueba para solape de aula',
          adminId,
        ]
      );

      classroomOverlapSessionId = sessionAId;

      await transactionDb.run(
        `
        INSERT INTO academic_planning_conflicts (
          academic_year_id,
          conflict_type,
          severity,
          status,
          day_of_week,
          time_slot_id,
          classroom_id,
          session_id,
          details
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          'classroom_overlap',
          'blocking',
          'open',
          4,
          timeSlotIdByOrder.get(6),
          classroomIds[4],
          sessionAId,
          `Solape detectado en aula para sesiones ${sessionAId} y ${sessionBId}.`,
        ]
      );
    }

    const freeAssignmentForMissingClassroom = takeFreeAssignments(mainTeacherAssignments, 1)[0];

    if (freeAssignmentForMissingClassroom) {
      markAssignmentsUsed([freeAssignmentForMissingClassroom]);

      missingClassroomSessionId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO academic_timetable_sessions (
          academic_year_id, group_subject_id, teacher_assignment_id, day_of_week, time_slot_id, classroom_id, session_type, notes, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          freeAssignmentForMissingClassroom.group_subject_id,
          freeAssignmentForMissingClassroom.teacher_assignment_id,
          3,
          timeSlotIdByOrder.get(5),
          null,
          'lectiva',
          'Sesion de prueba sin aula asignada',
          adminId,
        ]
      );

      await transactionDb.run(
        `
        INSERT INTO academic_planning_conflicts (
          academic_year_id,
          conflict_type,
          severity,
          status,
          day_of_week,
          time_slot_id,
          teacher_id,
          group_id,
          session_id,
          details
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          'missing_classroom',
          'blocking',
          'open',
          3,
          timeSlotIdByOrder.get(5),
          freeAssignmentForMissingClassroom.teacher_id,
          freeAssignmentForMissingClassroom.group_id,
          missingClassroomSessionId,
          'Sesion sin aula asignada para una combinacion grupo-asignatura activa.',
        ]
      );
    }

    const freeAssignmentForMissingTeacher = takeFreeAssignments(mainTeacherAssignments, 1)[0];

    if (freeAssignmentForMissingTeacher) {
      markAssignmentsUsed([freeAssignmentForMissingTeacher]);

      missingAssignmentSessionId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO academic_timetable_sessions (
          academic_year_id, group_subject_id, teacher_assignment_id, day_of_week, time_slot_id, classroom_id, session_type, notes, created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          freeAssignmentForMissingTeacher.group_subject_id,
          null,
          3,
          timeSlotIdByOrder.get(6),
          classroomIds[6],
          'lectiva',
          'Sesion de prueba sin asignacion docente',
          adminId,
        ]
      );

      await transactionDb.run(
        `
        INSERT INTO academic_planning_conflicts (
          academic_year_id,
          conflict_type,
          severity,
          status,
          day_of_week,
          time_slot_id,
          group_id,
          classroom_id,
          session_id,
          details
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          'missing_assignment',
          'blocking',
          'open',
          3,
          timeSlotIdByOrder.get(6),
          freeAssignmentForMissingTeacher.group_id,
          classroomIds[6],
          missingAssignmentSessionId,
          'Sesion lectiva sin docente asignado para el tramo horario.',
        ]
      );
    }

    if (teacherOverlapSessionId) {
      await transactionDb.run(
        `
        INSERT INTO academic_planning_conflicts (
          academic_year_id,
          conflict_type,
          severity,
          status,
          session_id,
          details,
          resolved_at,
          resolved_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          academicYearMainId,
          'teacher_overlap',
          'warning',
          'resolved',
          teacherOverlapSessionId,
          'Conflicto historico resuelto durante pruebas de planificacion.',
          '2026-09-15T10:30:00Z',
          adminId,
        ]
      );
    }

    const openBlockingConflictsCountRow = await transactionDb.get(
      `
      SELECT COUNT(*)::int AS total
      FROM academic_planning_conflicts
      WHERE academic_year_id = ?
        AND status = 'open'
        AND severity = 'blocking'
    `,
      [academicYearMainId]
    );

    const openBlockingConflictsCount = Number(openBlockingConflictsCountRow?.total || 0);

    const checkpointRows = [
      [
        academicYearMainId,
        'structure',
        'Estructura academica',
        'ok',
        `Etapas: 2, niveles: 4, grupos: ${configGroupIds.length}`,
      ],
      [
        academicYearMainId,
        'teaching',
        'Asignaciones docentes y matriculas',
        'ok',
        'Cobertura docente y matriculas activas disponibles para demo.',
      ],
      [
        academicYearMainId,
        'timetable',
        'Horarios operativos',
        'ok',
        'Sesiones de horario generadas automaticamente con seed.',
      ],
      [
        academicYearMainId,
        'conflicts',
        'Conflictos de planificacion',
        openBlockingConflictsCount > 0 ? 'error' : 'ok',
        `Conflictos bloqueantes abiertos: ${openBlockingConflictsCount}`,
      ],
    ];

    for (const row of checkpointRows) {
      await transactionDb.run(
        `
        INSERT INTO academic_configuration_checkpoints (academic_year_id, checkpoint_key, label, status, details)
        VALUES (?, ?, ?, ?, ?)
      `,
        row
      );
    }

    await transactionDb.run(
      `
      INSERT INTO academic_year_status_history (academic_year_id, from_status, to_status, changed_by, reason)
      VALUES (?, ?, ?, ?, ?)
    `,
      [academicYearMainId, null, 'draft', adminId, 'Curso creado desde seed de demostracion']
    );

    const auditRows = [
      [academicYearMainId, 'seed_bootstrap', 'academic_year', academicYearMainId, adminId, JSON.stringify({ source: 'seed' })],
      [
        academicYearMainId,
        'checklist_recalculated',
        'academic_year',
        academicYearMainId,
        adminId,
        JSON.stringify({ checkpointCount: checkpointRows.length, openBlockingConflicts: openBlockingConflictsCount }),
      ],
    ];

    for (const row of auditRows) {
      await transactionDb.run(
        `
        INSERT INTO academic_audit_log (academic_year_id, action_key, entity_type, entity_id, actor_user_id, payload_json)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
        row
      );
    }

    const incidentRows = [
      {
        title: 'Proyector del aula 2A sin imagen',
        description: 'El proyector enciende pero no muestra senal desde el ordenador del aula.',
        location: 'Aula 2A',
        priority: 'alta',
        status: 'abierta',
        createdBy: teacherOneId,
        assignedTo: null,
      },
      {
        title: 'Impresora con atasco frecuente',
        description: 'La impresora de la sala de profesores se atasca al imprimir varias paginas.',
        location: 'Sala de profesores',
        priority: 'media',
        status: 'en_proceso',
        createdBy: teacherTwoId,
        assignedTo: adminId,
      },
      {
        title: 'Conexion lenta en aula de informatica',
        description: 'Los equipos tardan varios minutos en cargar recursos compartidos.',
        location: 'Aula de informatica',
        priority: 'alta',
        status: 'abierta',
        createdBy: teacherThreeId,
        assignedTo: teacherOneId,
      },
      {
        title: 'Altavoces sin sonido en biblioteca',
        description: 'El equipo multimedia no saca audio durante las presentaciones.',
        location: 'Biblioteca',
        priority: 'baja',
        status: 'resuelta',
        createdBy: adminId,
        assignedTo: adminId,
      },
    ];

    for (const row of incidentRows) {
      const incidentId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO incidents (title, description, location, priority, status, created_by, assigned_to, assigned_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          row.title,
          row.description,
          row.location,
          row.priority,
          row.status,
          row.createdBy,
          row.assignedTo,
          row.assignedTo ? '2026-04-20T09:00:00Z' : null,
        ]
      );

      await transactionDb.run(
        `
        INSERT INTO incident_history (incident_id, action_key, actor_user_id, to_status, payload_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
        [incidentId, 'created', row.createdBy, 'abierta', JSON.stringify({ source: 'seed' }), '2026-04-20T08:30:00Z']
      );

      if (row.assignedTo) {
        await transactionDb.run(
          `
          INSERT INTO incident_history (incident_id, action_key, actor_user_id, to_assigned_to, created_at)
          VALUES (?, ?, ?, ?, ?)
        `,
          [incidentId, 'assigned', adminId, row.assignedTo, '2026-04-20T09:00:00Z']
        );
      }

      if (row.status !== 'abierta') {
        await transactionDb.run(
          `
          INSERT INTO incident_history (incident_id, action_key, actor_user_id, from_status, to_status, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `,
          [incidentId, 'status_changed', adminId, 'abierta', row.status, '2026-04-20T09:30:00Z']
        );
      }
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

    const enrollmentRows = [
      [academicYearMainId, studentOneId, configGroupIds[0], 'active', '2026-09-01', null],
      [academicYearMainId, studentTwoId, configGroupIds[0], 'active', '2026-09-01', null],
      [academicYearMainId, studentThreeId, configGroupIds[1], 'active', '2026-09-01', null],
      [academicYearMainId, studentFourId, configGroupIds[1], 'active', '2026-09-01', null],
      [academicYearMainId, studentFiveId, configGroupIds[2], 'active', '2026-09-01', null],
      [academicYearMainId, studentSixId, configGroupIds[2], 'active', '2026-09-01', null],
      [academicYearMainId, studentSevenId, configGroupIds[3], 'active', '2026-09-01', null],
      [academicYearMainId, studentEightId, configGroupIds[3], 'active', '2026-09-01', null],
      [academicYearMainId, studentNineId, configGroupIds[4], 'active', '2026-09-01', null],
      [academicYearMainId, studentTenId, configGroupIds[4], 'active', '2026-09-01', null],
      [academicYearMainId, studentElevenId, configGroupIds[5], 'active', '2026-09-01', null],
      [academicYearMainId, studentTwelveId, configGroupIds[5], 'active', '2026-09-01', null],
    ];

    for (const row of enrollmentRows) {
      await transactionDb.run(
        `
        INSERT INTO academic_student_enrollments (academic_year_id, student_id, group_id, enrollment_status, start_date, end_date)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
        row
      );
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

    const partRows = [
      {
        studentId: studentOneId,
        assignmentId: assignmentOneId,
        createdBy: teacherOneId,
        incidentDate: '2026-04-18',
        partType: 'conducta',
        title: 'Interrupciones reiteradas durante la explicacion',
        description: 'El alumno interrumpe de forma repetida la explicacion y desatiende las indicaciones dadas en clase.',
        measuresTaken: 'Se realiza aviso verbal y cambio de asiento para reconducir la situacion.',
        status: 'pendiente',
      },
      {
        studentId: studentTwoId,
        assignmentId: assignmentOneId,
        createdBy: teacherOneId,
        incidentDate: '2026-04-17',
        partType: 'retraso',
        title: 'Retrasos acumulados en primera hora',
        description: 'Se registran varios retrasos consecutivos en la entrada a primera hora durante la semana.',
        measuresTaken: 'Se informa al tutor y se recuerda la norma de puntualidad al alumno.',
        status: 'revisado',
      },
      {
        studentId: studentThreeId,
        assignmentId: assignmentTwoId,
        createdBy: adminId,
        incidentDate: '2026-04-15',
        partType: 'convivencia',
        title: 'Conflicto puntual con companero en taller',
        description: 'Se detecta un conflicto verbal entre dos alumnos durante una practica en el taller.',
        measuresTaken: 'Se separa a los alumnos implicados y se deja constancia para seguimiento posterior.',
        status: 'cerrado',
      },
    ];

    for (const row of partRows) {
      const partId = await insertAndGetId(
        transactionDb,
        `
        INSERT INTO parts (
          student_id,
          assignment_id,
          created_by,
          incident_date,
          part_type,
          title,
          description,
          measures_taken,
          status,
          status_changed_at,
          status_changed_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        [
          row.studentId,
          row.assignmentId,
          row.createdBy,
          row.incidentDate,
          row.partType,
          row.title,
          row.description,
          row.measuresTaken,
          row.status,
          row.status === 'pendiente' ? null : '2026-04-20T10:00:00Z',
          row.status === 'pendiente' ? null : adminId,
        ]
      );

      await transactionDb.run(
        `
        INSERT INTO part_history (part_id, action_key, actor_user_id, to_status, payload_json, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
        [partId, 'created', row.createdBy, 'pendiente', JSON.stringify({ source: 'seed' }), '2026-04-20T08:00:00Z']
      );

      if (row.status !== 'pendiente') {
        await transactionDb.run(
          `
          INSERT INTO part_history (part_id, action_key, actor_user_id, from_status, to_status, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `,
          [partId, 'status_changed', adminId, 'pendiente', row.status, '2026-04-20T10:00:00Z']
        );
      }
    }
  });

  console.log('Base de datos inicializada con datos de ejemplo.');
}

seed().catch((error) => {
  console.error('No se pudo completar el seed:', error);
  process.exit(1);
});
