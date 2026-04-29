const { getDb } = require('../database/connection');

const MANAGEMENT_PERIOD_OPTIONS = ['30d', '90d', 'all'];

function parseId(value) {
  const parsed = Number.parseInt(String(value || ''), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function toCount(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function toNullableNumber(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildAttendanceRate(attendedCount, totalCount) {
  const total = toCount(totalCount);

  if (!total) {
    return null;
  }

  return Math.round(((toCount(attendedCount) / total) * 100) * 100) / 100;
}

function clampPercentage(value) {
  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round(parsed * 100) / 100));
}

function formatGroupLabel(row) {
  return `${String(row.level_name || '').trim()} ${String(row.section_name || '').trim()}`.trim();
}

function normalizeManagementDashboardFilters(query = {}) {
  const level = typeof query.level === 'string' ? query.level.trim().slice(0, 120) : '';

  return {
    period: normalizeManagementDashboardPeriod(query.period),
    level,
    groupId: parseId(query.groupId),
  };
}

function normalizeManagementDashboardPeriod(period) {
  return MANAGEMENT_PERIOD_OPTIONS.includes(String(period || '').trim()) ? String(period).trim() : '30d';
}

function resolvePeriodCutoff(period) {
  const normalizedPeriod = normalizeManagementDashboardPeriod(period);

  if (normalizedPeriod === 'all') {
    return null;
  }

  const now = new Date();
  const cutoffDate = new Date(now);
  cutoffDate.setDate(cutoffDate.getDate() - (normalizedPeriod === '90d' ? 90 : 30));
  return cutoffDate;
}

function getManagementDashboardPeriodMeta(period) {
  const normalizedPeriod = normalizeManagementDashboardPeriod(period);

  return {
    value: normalizedPeriod,
    label:
      normalizedPeriod === '90d'
        ? 'Últimos 90 días'
        : normalizedPeriod === 'all'
          ? 'Todo el histórico'
          : 'Últimos 30 días',
    options: [
      { value: '30d', label: '30 días' },
      { value: '90d', label: '90 días' },
      { value: 'all', label: 'Todo' },
    ],
  };
}

function buildGroupScopeClause(filters, groupAlias = 'academic_groups') {
  const clauses = [];
  const params = [];

  if (filters.level) {
    clauses.push(`${groupAlias}.level_name = ?`);
    params.push(filters.level);
  }

  if (filters.groupId) {
    clauses.push(`${groupAlias}.id = ?`);
    params.push(filters.groupId);
  }

  return {
    sql: clauses.length ? ` AND ${clauses.join(' AND ')}` : '',
    params,
  };
}

function buildCutoffIso(cutoffDate) {
  if (!cutoffDate) {
    return null;
  }

  return cutoffDate.toISOString();
}

function buildCutoffDateString(cutoffDate) {
  if (!cutoffDate) {
    return null;
  }

  return cutoffDate.toISOString().slice(0, 10);
}

async function buildManagementDashboardRadarData(period, filters, headline) {
  const db = await getDb();
  const cutoffDateString = buildCutoffDateString(resolvePeriodCutoff(period));
  const groupScope = buildGroupScopeClause(filters);

  const [studentsRow, partsRow, evaluationRow, gradingRow, atRiskRow] = await Promise.all([
    db.get(
      `
      SELECT COUNT(DISTINCT group_students.student_id) AS total
      FROM group_students
      INNER JOIN academic_groups ON academic_groups.id = group_students.group_id
      WHERE 1 = 1
      ${groupScope.sql}
    `,
      [...groupScope.params]
    ),
    db.get(
      `
      SELECT COUNT(parts.id) AS total
      FROM parts
      INNER JOIN teaching_assignments ON teaching_assignments.id = parts.assignment_id
      LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
        ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
      INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
      WHERE (
        teaching_assignments.source_config_assignment_id IS NULL
        OR source_academic_teacher_assignments.id IS NOT NULL
      )
      ${groupScope.sql}
      ${cutoffDateString ? 'AND COALESCE(parts.incident_date, CAST(parts.created_at AS date)) >= ?' : ''}
    `,
      [...groupScope.params, ...(cutoffDateString ? [cutoffDateString] : [])]
    ),
    db.get(
      `
      SELECT AVG(weight_total) AS average_weight
      FROM (
        SELECT COALESCE(SUM(evaluation_categories.weight), 0) AS weight_total
        FROM teaching_assignments
        LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
          ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
        INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
        LEFT JOIN evaluation_categories ON evaluation_categories.assignment_id = teaching_assignments.id
        WHERE (
          teaching_assignments.source_config_assignment_id IS NULL
          OR source_academic_teacher_assignments.id IS NOT NULL
        )
        ${groupScope.sql}
        GROUP BY teaching_assignments.id
      ) assignment_weights
    `,
      [...groupScope.params]
    ),
    db.get(
      `
      SELECT
        COALESCE(SUM(task_scope.student_count), 0) AS expected_grades,
        COALESCE(SUM(task_scope.graded_count), 0) AS graded_count
      FROM (
        SELECT
          evaluation_tasks.id,
          (SELECT COUNT(*) FROM group_students WHERE group_students.group_id = teaching_assignments.group_id) AS student_count,
          (SELECT COUNT(*) FROM student_grades WHERE student_grades.task_id = evaluation_tasks.id) AS graded_count
        FROM evaluation_tasks
        INNER JOIN teaching_assignments ON teaching_assignments.id = evaluation_tasks.assignment_id
        LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
          ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
        INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
        WHERE (
          teaching_assignments.source_config_assignment_id IS NULL
          OR source_academic_teacher_assignments.id IS NOT NULL
        )
        ${groupScope.sql}
        ${cutoffDateString ? 'AND evaluation_tasks.task_date >= ?' : ''}
      ) task_scope
    `,
      [...groupScope.params, ...(cutoffDateString ? [cutoffDateString] : [])]
    ),
    db.get(
      `
      WITH scoped_students AS (
        SELECT DISTINCT students.id AS student_id
        FROM students
        INNER JOIN group_students ON group_students.student_id = students.id
        INNER JOIN academic_groups ON academic_groups.id = group_students.group_id
        WHERE 1 = 1
        ${groupScope.sql}
      ),
      student_attendance AS (
        SELECT
          attendance_records.student_id,
          COUNT(attendance_records.id) AS total_records,
          SUM(CASE WHEN attendance_records.status = 'present' THEN 1 ELSE 0 END) AS present_count,
          SUM(CASE WHEN attendance_records.status = 'late' THEN 1 ELSE 0 END) AS late_count
        FROM attendance_records
        INNER JOIN attendance_sessions ON attendance_sessions.id = attendance_records.session_id
        WHERE 1 = 1
          ${cutoffDateString ? 'AND attendance_sessions.session_date >= ?' : ''}
        GROUP BY attendance_records.student_id
      ),
      student_parts AS (
        SELECT
          parts.student_id,
          COUNT(parts.id) AS total_parts,
          SUM(CASE WHEN parts.status = 'pendiente' THEN 1 ELSE 0 END) AS pending_parts
        FROM parts
        LEFT JOIN teaching_assignments ON teaching_assignments.id = parts.assignment_id
        LEFT JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
        WHERE 1 = 1
          ${cutoffDateString ? 'AND COALESCE(parts.incident_date, CAST(parts.created_at AS date)) >= ?' : ''}
          ${groupScope.sql}
        GROUP BY parts.student_id
      )
      SELECT COUNT(*) AS total
      FROM scoped_students
      LEFT JOIN student_attendance ON student_attendance.student_id = scoped_students.student_id
      LEFT JOIN student_parts ON student_parts.student_id = scoped_students.student_id
      WHERE (
        CASE
          WHEN COALESCE(student_attendance.total_records, 0) > 0
            THEN (((COALESCE(student_attendance.present_count, 0) + COALESCE(student_attendance.late_count, 0))::numeric / student_attendance.total_records::numeric) * 100) < 85
          ELSE false
        END
      )
      OR COALESCE(student_parts.pending_parts, 0) > 0
      OR COALESCE(student_parts.total_parts, 0) >= 2
    `,
      [
        ...groupScope.params,
        ...(cutoffDateString ? [cutoffDateString] : []),
        ...(cutoffDateString ? [cutoffDateString] : []),
        ...groupScope.params,
      ]
    ),
  ]);

  const scopedStudentCount = toCount(studentsRow && studentsRow.total);
  const partsPerStudent = scopedStudentCount ? toCount(partsRow && partsRow.total) / scopedStudentCount : 0;
  const atRiskStudentPct = scopedStudentCount ? (toCount(atRiskRow && atRiskRow.total) / scopedStudentCount) * 100 : 0;
  const gradingCoverageRate = buildAttendanceRate(gradingRow && gradingRow.graded_count, gradingRow && gradingRow.expected_grades);
  const evaluationModelScore = clampPercentage(evaluationRow && evaluationRow.average_weight);
  const coexistenceScore = clampPercentage(100 - Math.min(partsPerStudent, 1) * 100);
  const followUpScore = clampPercentage(100 - Math.min(atRiskStudentPct, 50) * 2);

  return {
    title: 'Salud del ámbito',
    axes: [
      {
        key: 'attendance',
        label: 'Asistencia',
        score: clampPercentage(headline && headline.attendanceRate),
        rawLabel: headline && headline.attendanceRate != null ? `${Number(headline.attendanceRate).toFixed(2)}%` : '-',
      },
      {
        key: 'grading',
        label: 'Calificación',
        score: clampPercentage(gradingCoverageRate),
        rawLabel: gradingCoverageRate != null ? `${gradingCoverageRate.toFixed(2)}% cobertura` : '-',
      },
      {
        key: 'evaluationModel',
        label: 'Modelo evaluación',
        score: evaluationModelScore,
        rawLabel: `${evaluationModelScore.toFixed(2)}% cierre`,
      },
      {
        key: 'coexistence',
        label: 'Convivencia',
        score: coexistenceScore,
        rawLabel: `${partsPerStudent.toFixed(2)} partes/alumno`,
      },
      {
        key: 'followUp',
        label: 'Seguimiento',
        score: followUpScore,
        rawLabel: `${atRiskStudentPct.toFixed(2)}% alumnado en riesgo`,
      },
    ],
  };
}

async function getHeadlineData(period, filters) {
  const db = await getDb();
  const cutoffDate = resolvePeriodCutoff(period);
  const cutoffIso = buildCutoffIso(cutoffDate);
  const cutoffDateString = buildCutoffDateString(cutoffDate);
  const groupScope = buildGroupScopeClause(filters);

  const [studentsRow, assignmentsRow, incidentsRow, partsRow, usersRow, attendanceRow, incompleteAssignmentsRow] = await Promise.all([
    db.get(
      `
      SELECT COUNT(DISTINCT group_students.student_id) AS total
      FROM group_students
      INNER JOIN academic_groups ON academic_groups.id = group_students.group_id
      WHERE 1 = 1
      ${groupScope.sql}
    `,
      [...groupScope.params]
    ),
    db.get(
      `
      SELECT COUNT(*) AS total
      FROM teaching_assignments
      LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
        ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
      INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
      WHERE (
        teaching_assignments.source_config_assignment_id IS NULL
        OR source_academic_teacher_assignments.id IS NOT NULL
      )
      ${groupScope.sql}
    `,
      [...groupScope.params]
    ),
    db.get(
      `
      SELECT COUNT(*) AS total
      FROM incidents
      WHERE status IN ('abierta', 'en_proceso')
      ${cutoffIso ? 'AND created_at >= ?' : ''}
    `,
      [...(cutoffIso ? [cutoffIso] : [])]
    ),
    db.get(
      `
      SELECT COUNT(*) AS total
      FROM parts
      INNER JOIN teaching_assignments ON teaching_assignments.id = parts.assignment_id
      LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
        ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
      INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
      WHERE parts.status = 'pendiente'
        AND (
          teaching_assignments.source_config_assignment_id IS NULL
          OR source_academic_teacher_assignments.id IS NOT NULL
        )
        ${groupScope.sql}
        ${cutoffDateString ? 'AND COALESCE(parts.incident_date, CAST(parts.created_at AS date)) >= ?' : ''}
    `,
      [...groupScope.params, ...(cutoffDateString ? [cutoffDateString] : [])]
    ),
    db.get('SELECT COUNT(*) AS total FROM users WHERE is_active = true'),
    db.get(
      `
      SELECT
        COUNT(attendance_records.id) AS total_records,
        SUM(CASE WHEN attendance_records.status IN ('present', 'late') THEN 1 ELSE 0 END) AS attended_records
      FROM attendance_records
      INNER JOIN attendance_sessions ON attendance_sessions.id = attendance_records.session_id
      INNER JOIN teaching_assignments ON teaching_assignments.id = attendance_sessions.assignment_id
      LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
        ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
      INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
      WHERE (
        teaching_assignments.source_config_assignment_id IS NULL
        OR source_academic_teacher_assignments.id IS NOT NULL
      )
      ${groupScope.sql}
      ${cutoffDateString ? 'AND attendance_sessions.session_date >= ?' : ''}
    `,
      [...groupScope.params, ...(cutoffDateString ? [cutoffDateString] : [])]
    ),
    db.get(
      `
      SELECT COUNT(*) AS total
      FROM teaching_assignments
      LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
        ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
      INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
      WHERE (
        teaching_assignments.source_config_assignment_id IS NULL
        OR source_academic_teacher_assignments.id IS NOT NULL
      )
        ${groupScope.sql}
        AND COALESCE((SELECT SUM(weight) FROM evaluation_categories WHERE evaluation_categories.assignment_id = teaching_assignments.id), 0) < 100
    `,
      [...groupScope.params]
    ),
  ]);

  return {
    totalStudents: toCount(studentsRow && studentsRow.total),
    totalAssignments: toCount(assignmentsRow && assignmentsRow.total),
    activeIncidents: toCount(incidentsRow && incidentsRow.total),
    pendingParts: toCount(partsRow && partsRow.total),
    activeUsers: toCount(usersRow && usersRow.total),
    incompleteAssignments: toCount(incompleteAssignmentsRow && incompleteAssignmentsRow.total),
    attendanceRate: buildAttendanceRate(attendanceRow && attendanceRow.attended_records, attendanceRow && attendanceRow.total_records),
  };
}

async function listManagementDashboardScopeOptions(filters) {
  const db = await getDb();
  const rows = await db.all(
    `
    SELECT DISTINCT
      academic_groups.id,
      academic_groups.level_name,
      academic_groups.section_name
    FROM teaching_assignments
    LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
      ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    WHERE (
      teaching_assignments.source_config_assignment_id IS NULL
      OR source_academic_teacher_assignments.id IS NOT NULL
    )
    ORDER BY academic_groups.level_name ASC, academic_groups.section_name ASC, academic_groups.id ASC
  `
  );

  const selectedGroup = filters.groupId ? rows.find((row) => Number(row.id) === Number(filters.groupId)) || null : null;
  const effectiveLevel = filters.level || (selectedGroup ? String(selectedGroup.level_name || '').trim() : '');
  const levelOptions = Array.from(new Set(rows.map((row) => String(row.level_name || '').trim()).filter(Boolean))).map((value) => ({
    value,
    label: value,
  }));
  const groupOptions = rows
    .filter((row) => !effectiveLevel || String(row.level_name || '').trim() === effectiveLevel)
    .map((row) => ({
      value: Number(row.id),
      label: formatGroupLabel(row),
    }));

  return {
    level: effectiveLevel,
    groupId: selectedGroup ? Number(selectedGroup.id) : filters.groupId,
    levelOptions,
    groupOptions,
  };
}

async function listLowestAttendanceGroups(period, filters, limit = 5) {
  const db = await getDb();
  const cutoffDateString = buildCutoffDateString(resolvePeriodCutoff(period));
  const groupScope = buildGroupScopeClause(filters);
  const rows = await db.all(
    `
    SELECT
      academic_groups.id AS group_id,
      academic_groups.level_name,
      academic_groups.section_name,
      COUNT(attendance_records.id) AS total_records,
      SUM(CASE WHEN attendance_records.status = 'present' THEN 1 ELSE 0 END) AS present_count,
      SUM(CASE WHEN attendance_records.status = 'late' THEN 1 ELSE 0 END) AS late_count,
      SUM(CASE WHEN attendance_records.status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
      SUM(CASE WHEN attendance_records.status = 'justified' THEN 1 ELSE 0 END) AS justified_count,
      COUNT(DISTINCT attendance_sessions.id) AS session_count
    FROM attendance_records
    INNER JOIN attendance_sessions ON attendance_sessions.id = attendance_records.session_id
    INNER JOIN teaching_assignments ON teaching_assignments.id = attendance_sessions.assignment_id
    LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
      ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    WHERE
      (
        teaching_assignments.source_config_assignment_id IS NULL
        OR source_academic_teacher_assignments.id IS NOT NULL
      )
      ${groupScope.sql}
      ${cutoffDateString ? 'AND attendance_sessions.session_date >= ?' : ''}
    GROUP BY academic_groups.id, academic_groups.level_name, academic_groups.section_name
    ORDER BY absent_count DESC, late_count DESC, academic_groups.level_name ASC, academic_groups.section_name ASC
    LIMIT ?
  `,
    [...groupScope.params, ...(cutoffDateString ? [cutoffDateString] : []), limit]
  );

  return rows
    .map((row) => ({
      id: Number(row.group_id),
      groupLabel: formatGroupLabel(row),
      sessionCount: toCount(row.session_count),
      totalRecords: toCount(row.total_records),
      absentCount: toCount(row.absent_count),
      lateCount: toCount(row.late_count),
      justifiedCount: toCount(row.justified_count),
      attendanceRate: buildAttendanceRate(toCount(row.present_count) + toCount(row.late_count), row.total_records),
    }))
    .sort((left, right) => {
      const leftRate = left.attendanceRate == null ? Infinity : left.attendanceRate;
      const rightRate = right.attendanceRate == null ? Infinity : right.attendanceRate;
      return leftRate - rightRate || right.absentCount - left.absentCount || left.groupLabel.localeCompare(right.groupLabel);
    });
}

async function listAssignmentsWithIncompleteEvaluation(filters, limit = 6) {
  const db = await getDb();
  const groupScope = buildGroupScopeClause(filters);
  const rows = await db.all(
    `
    SELECT
      teaching_assignments.id AS assignment_id,
      academic_groups.level_name,
      academic_groups.section_name,
      academic_subjects.name AS subject_name,
      COALESCE((SELECT SUM(weight) FROM evaluation_categories WHERE evaluation_categories.assignment_id = teaching_assignments.id), 0) AS total_weight,
      (SELECT COUNT(*) FROM evaluation_categories WHERE evaluation_categories.assignment_id = teaching_assignments.id) AS category_count,
      (SELECT COUNT(*) FROM evaluation_tasks WHERE evaluation_tasks.assignment_id = teaching_assignments.id) AS task_count
    FROM teaching_assignments
    LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
      ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    WHERE (
      teaching_assignments.source_config_assignment_id IS NULL
      OR source_academic_teacher_assignments.id IS NOT NULL
    )
      ${groupScope.sql}
    ORDER BY academic_groups.level_name ASC, academic_groups.section_name ASC, academic_subjects.name ASC
  `,
    [...groupScope.params]
  );

  return rows
    .map((row) => ({
      assignmentId: Number(row.assignment_id),
      groupLabel: formatGroupLabel(row),
      subjectName: row.subject_name,
      totalWeight: toNullableNumber(row.total_weight) || 0,
      categoryCount: toCount(row.category_count),
      taskCount: toCount(row.task_count),
    }))
    .filter((row) => row.totalWeight < 100)
    .sort((left, right) => left.totalWeight - right.totalWeight || left.groupLabel.localeCompare(right.groupLabel))
    .slice(0, limit);
}

async function listPendingGradingTasks(period, filters, limit = 6) {
  const db = await getDb();
  const cutoffDateString = buildCutoffDateString(resolvePeriodCutoff(period));
  const groupScope = buildGroupScopeClause(filters);
  const rows = await db.all(
    `
    SELECT
      evaluation_tasks.id AS task_id,
      evaluation_tasks.title,
      evaluation_tasks.task_date,
      academic_groups.level_name,
      academic_groups.section_name,
      academic_subjects.name AS subject_name,
      (SELECT COUNT(*) FROM group_students WHERE group_students.group_id = teaching_assignments.group_id) AS student_count,
      (SELECT COUNT(*) FROM student_grades WHERE student_grades.task_id = evaluation_tasks.id) AS graded_count
    FROM evaluation_tasks
    INNER JOIN teaching_assignments ON teaching_assignments.id = evaluation_tasks.assignment_id
    LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
      ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    INNER JOIN academic_subjects ON academic_subjects.id = teaching_assignments.subject_id
    WHERE
      (
        teaching_assignments.source_config_assignment_id IS NULL
        OR source_academic_teacher_assignments.id IS NOT NULL
      )
      ${groupScope.sql}
      ${cutoffDateString ? 'AND evaluation_tasks.task_date >= ?' : ''}
    ORDER BY evaluation_tasks.task_date DESC, evaluation_tasks.id DESC
  `,
    [...groupScope.params, ...(cutoffDateString ? [cutoffDateString] : [])]
  );

  return rows
    .map((row) => {
      const studentCount = toCount(row.student_count);
      const gradedCount = toCount(row.graded_count);
      const pendingCount = Math.max(studentCount - gradedCount, 0);

      return {
        taskId: Number(row.task_id),
        title: row.title,
        taskDate: row.task_date,
        groupLabel: formatGroupLabel(row),
        subjectName: row.subject_name,
        studentCount,
        gradedCount,
        pendingCount,
        coverageRate: buildAttendanceRate(gradedCount, studentCount),
      };
    })
    .filter((row) => row.pendingCount > 0)
    .sort((left, right) => right.pendingCount - left.pendingCount || left.groupLabel.localeCompare(right.groupLabel))
    .slice(0, limit);
}

async function listAtRiskStudents(period, filters, limit = 8) {
  const db = await getDb();
  const cutoffDateString = buildCutoffDateString(resolvePeriodCutoff(period));
  const groupScope = buildGroupScopeClause(filters);
  const hasGroupScope = Boolean(filters.level || filters.groupId);
  const rows = await db.all(
    `
    WITH student_groups AS (
      SELECT
        group_students.student_id,
        academic_groups.id AS group_id,
        academic_groups.level_name,
        academic_groups.section_name,
        ROW_NUMBER() OVER (
          PARTITION BY group_students.student_id
          ORDER BY academic_groups.level_name ASC, academic_groups.section_name ASC, academic_groups.id ASC
        ) AS row_number
      FROM group_students
      INNER JOIN academic_groups ON academic_groups.id = group_students.group_id
      WHERE 1 = 1
      ${groupScope.sql}
    ),
    student_attendance AS (
      SELECT
        attendance_records.student_id,
        COUNT(attendance_records.id) AS total_records,
        SUM(CASE WHEN attendance_records.status = 'present' THEN 1 ELSE 0 END) AS present_count,
        SUM(CASE WHEN attendance_records.status = 'late' THEN 1 ELSE 0 END) AS late_count,
        SUM(CASE WHEN attendance_records.status = 'absent' THEN 1 ELSE 0 END) AS absent_count,
        SUM(CASE WHEN attendance_records.status = 'justified' THEN 1 ELSE 0 END) AS justified_count
      FROM attendance_records
      INNER JOIN attendance_sessions ON attendance_sessions.id = attendance_records.session_id
      WHERE 1 = 1 ${cutoffDateString ? 'AND attendance_sessions.session_date >= ?' : ''}
      GROUP BY attendance_records.student_id
    ),
    student_parts AS (
      SELECT
        parts.student_id,
        COUNT(parts.id) AS total_parts,
        SUM(CASE WHEN parts.status = 'pendiente' THEN 1 ELSE 0 END) AS pending_parts,
        SUM(CASE WHEN parts.status = 'revisado' THEN 1 ELSE 0 END) AS reviewed_parts,
        SUM(CASE WHEN parts.status = 'cerrado' THEN 1 ELSE 0 END) AS closed_parts
      FROM parts
      LEFT JOIN teaching_assignments ON teaching_assignments.id = parts.assignment_id
      LEFT JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
      WHERE 1 = 1 ${cutoffDateString ? 'AND COALESCE(parts.incident_date, CAST(parts.created_at AS date)) >= ?' : ''}
      ${groupScope.sql}
      GROUP BY parts.student_id
    )
    SELECT
      students.id AS student_id,
      students.first_name,
      students.last_name,
      student_groups.level_name,
      student_groups.section_name,
      COALESCE(student_attendance.total_records, 0) AS total_records,
      COALESCE(student_attendance.present_count, 0) AS present_count,
      COALESCE(student_attendance.late_count, 0) AS late_count,
      COALESCE(student_attendance.absent_count, 0) AS absent_count,
      COALESCE(student_attendance.justified_count, 0) AS justified_count,
      COALESCE(student_parts.total_parts, 0) AS total_parts,
      COALESCE(student_parts.pending_parts, 0) AS pending_parts,
      COALESCE(student_parts.reviewed_parts, 0) AS reviewed_parts,
      COALESCE(student_parts.closed_parts, 0) AS closed_parts
    FROM students
    LEFT JOIN student_groups ON student_groups.student_id = students.id AND student_groups.row_number = 1
    LEFT JOIN student_attendance ON student_attendance.student_id = students.id
    LEFT JOIN student_parts ON student_parts.student_id = students.id
    WHERE 1 = 1
      ${hasGroupScope ? 'AND student_groups.student_id IS NOT NULL' : ''}
    ORDER BY students.last_name ASC, students.first_name ASC, students.id ASC
  `,
    [
      ...groupScope.params,
      ...(cutoffDateString ? [cutoffDateString] : []),
      ...(cutoffDateString ? [cutoffDateString] : []),
      ...groupScope.params,
    ]
  );

  return rows
    .map((row) => {
      const absentCount = toCount(row.absent_count);
      const lateCount = toCount(row.late_count);
      const pendingParts = toCount(row.pending_parts);
      const reviewedParts = toCount(row.reviewed_parts);
      const totalParts = toCount(row.total_parts);
      const attendanceRate = buildAttendanceRate(toCount(row.present_count) + lateCount, row.total_records);
      const riskScore = absentCount * 4 + lateCount * 2 + pendingParts * 5 + reviewedParts * 3 + totalParts;

      return {
        studentId: Number(row.student_id),
        fullName: `${String(row.first_name || '').trim()} ${String(row.last_name || '').trim()}`.trim(),
        groupLabel: formatGroupLabel(row),
        attendanceRate,
        absentCount,
        lateCount,
        pendingParts,
        totalParts,
        riskScore,
      };
    })
    .filter((row) => row.attendanceRate != null || row.totalParts > 0)
    .filter((row) => (row.attendanceRate != null && row.attendanceRate < 85) || row.pendingParts > 0 || row.totalParts >= 2)
    .sort((left, right) => right.riskScore - left.riskScore || (left.attendanceRate ?? 101) - (right.attendanceRate ?? 101) || left.fullName.localeCompare(right.fullName))
    .slice(0, limit);
}

async function listGroupsWithMostParts(period, filters, limit = 6) {
  const db = await getDb();
  const cutoffDateString = buildCutoffDateString(resolvePeriodCutoff(period));
  const groupScope = buildGroupScopeClause(filters);
  const rows = await db.all(
    `
    SELECT
      academic_groups.id AS group_id,
      academic_groups.level_name,
      academic_groups.section_name,
      COUNT(parts.id) AS total_parts,
      SUM(CASE WHEN parts.status = 'pendiente' THEN 1 ELSE 0 END) AS pending_parts,
      SUM(CASE WHEN parts.status = 'revisado' THEN 1 ELSE 0 END) AS reviewed_parts,
      SUM(CASE WHEN parts.status = 'cerrado' THEN 1 ELSE 0 END) AS closed_parts
    FROM parts
    INNER JOIN teaching_assignments ON teaching_assignments.id = parts.assignment_id
    LEFT JOIN academic_teacher_assignments source_academic_teacher_assignments
      ON source_academic_teacher_assignments.id = teaching_assignments.source_config_assignment_id
    INNER JOIN academic_groups ON academic_groups.id = teaching_assignments.group_id
    WHERE (
      teaching_assignments.source_config_assignment_id IS NULL
      OR source_academic_teacher_assignments.id IS NOT NULL
    )
      ${groupScope.sql}
      ${cutoffDateString ? 'AND COALESCE(parts.incident_date, CAST(parts.created_at AS date)) >= ?' : ''}
    GROUP BY academic_groups.id, academic_groups.level_name, academic_groups.section_name
    ORDER BY COUNT(parts.id) DESC, academic_groups.level_name ASC, academic_groups.section_name ASC
    LIMIT ?
  `,
    [...groupScope.params, ...(cutoffDateString ? [cutoffDateString] : []), limit]
  );

  return rows.map((row) => ({
    groupId: Number(row.group_id),
    groupLabel: formatGroupLabel(row),
    totalParts: toCount(row.total_parts),
    pendingParts: toCount(row.pending_parts),
    reviewedParts: toCount(row.reviewed_parts),
    closedParts: toCount(row.closed_parts),
  }));
}

async function getManagementDashboardData(query) {
  const filters = normalizeManagementDashboardFilters(query);
  const periodMeta = getManagementDashboardPeriodMeta(filters.period);
  const scopeOptions = await listManagementDashboardScopeOptions(filters);
  const scopedFilters = {
    ...filters,
    level: scopeOptions.level,
    groupId: scopeOptions.groupId,
  };

  const [headline, lowestAttendanceGroups, incompleteEvaluationAssignments, pendingGradingTasks, atRiskStudents, groupsWithMostParts] = await Promise.all([
    getHeadlineData(periodMeta.value, scopedFilters),
    listLowestAttendanceGroups(periodMeta.value, scopedFilters),
    listAssignmentsWithIncompleteEvaluation(scopedFilters),
    listPendingGradingTasks(periodMeta.value, scopedFilters),
    listAtRiskStudents(periodMeta.value, scopedFilters),
    listGroupsWithMostParts(periodMeta.value, scopedFilters),
  ]);
  const radar = await buildManagementDashboardRadarData(periodMeta.value, scopedFilters, headline);

  return {
    period: periodMeta,
    filters: {
      level: scopeOptions.level,
      groupId: scopeOptions.groupId,
      levelOptions: scopeOptions.levelOptions,
      groupOptions: scopeOptions.groupOptions,
    },
    headline,
    radar,
    lowestAttendanceGroups,
    incompleteEvaluationAssignments,
    pendingGradingTasks,
    atRiskStudents,
    groupsWithMostParts,
  };
}

module.exports = {
  MANAGEMENT_PERIOD_OPTIONS,
  normalizeManagementDashboardPeriod,
  normalizeManagementDashboardFilters,
  getManagementDashboardData,
};
