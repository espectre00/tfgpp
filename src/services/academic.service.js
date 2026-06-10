const academicModel = require('../models/academic.model');
const scheduleModel = require('../models/schedule.model');

const ATTENDANCE_STATUSES = ['present', 'absent', 'late', 'justified'];

const ATTENDANCE_STATUS_LABELS = {
  present: 'Presente',
  absent: 'Ausente',
  late: 'Retraso',
  justified: 'Justificada',
};

const TASK_TYPES = ['examen', 'proyecto', 'practica', 'tarea', 'oral'];

const TASK_TYPE_LABELS = {
  examen: 'Examen',
  proyecto: 'Proyecto',
  practica: 'Práctica',
  tarea: 'Tarea',
  oral: 'Oral',
};

const TASK_TYPE_CTA = {
  examen: 'Nuevo examen',
  proyecto: 'Nuevo proyecto',
  practica: 'Nueva práctica',
  tarea: 'Nueva tarea',
  oral: 'Nueva oral',
};

const TASK_TYPE_HELP = {
  examen: 'Control escrito o prueba objetiva con calificación directa.',
  proyecto: 'Trabajo de desarrollo sostenido, individual o grupal.',
  practica: 'Actividad aplicada de laboratorio o resolución guiada.',
  tarea: 'Trabajo habitual de clase o para casa con seguimiento continuo.',
  oral: 'Exposición, lectura, defensa o intervención oral evaluable.',
};

const DEFAULT_CATEGORY_TEMPLATES = ['Exámenes', 'Proyectos', 'Tareas'];
const TASK_CRITERIA_MARKER = '[[CRITERIOS]]';
const TASK_NOTES_MARKER = '[[OBSERVACIONES]]';

const TASK_TYPE_ALIASES = {
  examen: 'examen',
  examenes: 'examen',
  control: 'examen',
  controles: 'examen',
  prueba: 'examen',
  pruebas: 'examen',
  proyecto: 'proyecto',
  proyectos: 'proyecto',
  practica: 'practica',
  practicas: 'practica',
  laboratorio: 'practica',
  laboratorios: 'practica',
  tarea: 'tarea',
  tareas: 'tarea',
  deber: 'tarea',
  deberes: 'tarea',
  oral: 'oral',
  orales: 'oral',
  participacion: 'oral',
};

function createAcademicValidationError(field, message) {
  const error = new Error(message);
  error.isValidationError = true;
  error.field = field;
  return error;
}

function normalizeLabel(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizeTaskType(value) {
  const normalized = normalizeLabel(value);
  const nextType = TASK_TYPE_ALIASES[normalized] || normalized;
  return TASK_TYPES.includes(nextType) ? nextType : 'tarea';
}

function inferTaskTypeFromCategoryName(categoryName) {
  const normalized = normalizeLabel(categoryName);

  if (!normalized) {
    return null;
  }

  if (TASK_TYPE_ALIASES[normalized]) {
    return TASK_TYPE_ALIASES[normalized];
  }

  if (normalized.includes('examen') || normalized.includes('control') || normalized.includes('prueba')) {
    return 'examen';
  }

  if (normalized.includes('proyect')) {
    return 'proyecto';
  }

  if (normalized.includes('practic') || normalized.includes('laboratorio')) {
    return 'practica';
  }

  if (normalized.includes('oral') || normalized.includes('particip')) {
    return 'oral';
  }

  if (normalized.includes('tarea') || normalized.includes('deber') || normalized.includes('trabajo')) {
    return 'tarea';
  }

  return null;
}

function resolveCategoryForTaskType(categories, taskType) {
  const normalizedTaskType = normalizeTaskType(taskType);
  return (categories || []).find((category) => inferTaskTypeFromCategoryName(category.name) === normalizedTaskType) || null;
}

function getTaskTypeOptions() {
  return TASK_TYPES.map((type) => ({
    id: type,
    label: TASK_TYPE_LABELS[type],
    cta: TASK_TYPE_CTA[type],
    help: TASK_TYPE_HELP[type],
  }));
}

function getTaskTypeOptionsForCategories(categories) {
  return (categories || []).map((category) => ({
    id: String(category.id),
    label: category.name,
    cta: `Nuevo ${category.name}`,
    help: `Actividad vinculada a la categoria ${category.name}.`,
    categoryId: Number(category.id),
    categoryName: category.name,
    categoryWeight: Number(category.weight || 0),
    isConfigured: true,
  }));
}

function getDefaultCategoryTemplates() {
  return [...DEFAULT_CATEGORY_TEMPLATES];
}

function getPendingDefaultCategoryTemplates(categories) {
  const existingNames = new Set((categories || []).map((category) => normalizeLabel(category.name)));
  return DEFAULT_CATEGORY_TEMPLATES.filter((templateName) => !existingNames.has(normalizeLabel(templateName)));
}

function formatGroupLabel(group) {
  return `${group.level_name} ${group.section_name}`;
}

function buildGroupLabel(levelName, sectionName) {
  return `${String(levelName || '').trim()} ${String(sectionName || '').trim()}`.trim();
}

function normalizeClockLabel(value) {
  const raw = String(value || '').trim();
  if (!raw) {
    return '';
  }

  const matched = raw.match(/^(\d{2}:\d{2})/);
  return matched ? matched[1] : raw;
}

function roundGrade(value) {
  return value == null ? null : Math.round(value * 100) / 100;
}

function getEvaluationStatusLabel(status) {
  return status === 'closed' ? 'Cerrada' : 'Abierta';
}

function normalizeCriteriaLines(value) {
  return String(value || '')
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^[-*]\s*/, ''))
    .filter(Boolean);
}

function parseTaskSupportFields(rawValue) {
  const raw = String(rawValue || '').trim();
  const criteriaIndex = raw.indexOf(TASK_CRITERIA_MARKER);
  const notesIndex = raw.indexOf(TASK_NOTES_MARKER);
  const isEncoded = criteriaIndex !== -1 || notesIndex !== -1;

  if (!isEncoded) {
    return {
      isEncoded: false,
      criteriaText: '',
      criteriaItems: [],
      teacherNotes: raw,
    };
  }

  let criteriaBlock = '';
  let notesBlock = '';

  if (criteriaIndex !== -1) {
    const criteriaStart = criteriaIndex + TASK_CRITERIA_MARKER.length;
    const criteriaEnd = notesIndex !== -1 && notesIndex > criteriaIndex ? notesIndex : raw.length;
    criteriaBlock = raw.slice(criteriaStart, criteriaEnd).trim();
  }

  if (notesIndex !== -1) {
    const notesStart = notesIndex + TASK_NOTES_MARKER.length;
    const notesEnd = criteriaIndex !== -1 && criteriaIndex > notesIndex ? criteriaIndex : raw.length;
    notesBlock = raw.slice(notesStart, notesEnd).trim();
  }

  const criteriaItems = normalizeCriteriaLines(criteriaBlock);

  return {
    isEncoded: true,
    criteriaText: criteriaItems.join('\n'),
    criteriaItems,
    teacherNotes: notesBlock,
  };
}

function encodeTaskSupportFields(criteriaText, teacherNotes) {
  const criteriaItems = normalizeCriteriaLines(criteriaText);
  const normalizedNotes = String(teacherNotes || '').trim();
  const sections = [];

  if (criteriaItems.length) {
    sections.push(`${TASK_CRITERIA_MARKER}\n${criteriaItems.join('\n')}`);
  }

  if (normalizedNotes) {
    sections.push(`${TASK_NOTES_MARKER}\n${normalizedNotes}`);
  }

  return sections.join('\n\n');
}

function normalizeTaskRecord(task) {
  if (!task) {
    return null;
  }

  const support = parseTaskSupportFields(task.observations);

  return {
    ...task,
    criteriaText: support.criteriaText,
    criteriaItems: support.criteriaItems,
    teacherNotes: support.teacherNotes,
  };
}

function normalizeTaskRecords(tasks) {
  return (tasks || []).map((task) => normalizeTaskRecord(task));
}

function getCategoryFormValues(input = {}) {
  return {
    name: typeof input.name === 'string' ? input.name.trim() : '',
    weight: typeof input.weight === 'string' ? input.weight : input.weight != null ? String(input.weight) : '',
  };
}

function getTaskFormValues(input = {}) {
  const taskSupport = parseTaskSupportFields(input.observations);

  return {
    taskType:
      typeof input.taskType === 'string'
        ? input.taskType.trim()
        : typeof input.categoryId === 'string'
          ? input.categoryId
          : input.category_id != null
            ? String(input.category_id)
            : typeof input.task_type === 'string'
              ? normalizeTaskType(input.task_type)
              : '',
    title: typeof input.title === 'string' ? input.title.trim() : '',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    taskDate: typeof input.taskDate === 'string' ? input.taskDate : typeof input.task_date === 'string' ? input.task_date : '',
    categoryId: typeof input.categoryId === 'string' ? input.categoryId : input.category_id != null ? String(input.category_id) : '',
    maxScore: typeof input.maxScore === 'string' ? input.maxScore : input.max_score != null ? String(input.max_score) : '10',
    criteriaText: typeof input.criteriaText === 'string' ? input.criteriaText.trim() : taskSupport.criteriaText,
    observations:
      typeof input.observations === 'string' && !taskSupport.isEncoded
        ? input.observations.trim()
        : taskSupport.teacherNotes,
  };
}

function getAttendanceSessionFormValues(students, input = {}, session = null, records = []) {
  const recordMap = new Map(records.map((record) => [record.student_id, record]));

  return {
    sessionDate:
      typeof input.sessionDate === 'string'
        ? input.sessionDate
        : typeof input.session_date === 'string'
          ? input.session_date
          : session && typeof session.session_date === 'string'
            ? session.session_date
            : '',
    records: students.map((student) => {
      const existingRecord = recordMap.get(student.id);
      const statusField = `status_${student.id}`;
      const noteField = `note_${student.id}`;

      return {
        studentId: student.id,
        fullName: `${student.first_name} ${student.last_name}`,
        statusField,
        noteField,
        status:
          typeof input[statusField] === 'string'
            ? input[statusField]
            : existingRecord && typeof existingRecord.status === 'string'
              ? existingRecord.status
              : 'present',
        note:
          typeof input[noteField] === 'string'
            ? input[noteField].trim()
            : existingRecord && typeof existingRecord.note === 'string'
              ? existingRecord.note
              : '',
      };
    }),
  };
}

function buildAttendanceSummary(students, sessions, records) {
  const studentRows = students.map((student) => ({
    id: student.id,
    fullName: `${student.first_name} ${student.last_name}`,
    presentCount: 0,
    absentCount: 0,
    lateCount: 0,
    justifiedCount: 0,
  }));
  const studentMap = new Map(studentRows.map((student) => [student.id, student]));

  for (const record of records) {
    const student = studentMap.get(record.student_id);

    if (!student) {
      continue;
    }

    if (record.status === 'present') student.presentCount += 1;
    if (record.status === 'absent') student.absentCount += 1;
    if (record.status === 'late') student.lateCount += 1;
    if (record.status === 'justified') student.justifiedCount += 1;
  }

  const totalSessions = sessions.length;
  const rowsWithRates = studentRows.map((student) => {
    const attendanceRate = totalSessions
      ? roundGrade(((student.presentCount + student.lateCount) / totalSessions) * 100)
      : null;

    return {
      ...student,
      attendanceRate,
    };
  });

  const totals = rowsWithRates.reduce(
    (accumulator, student) => ({
      presentCount: accumulator.presentCount + student.presentCount,
      absentCount: accumulator.absentCount + student.absentCount,
      lateCount: accumulator.lateCount + student.lateCount,
      justifiedCount: accumulator.justifiedCount + student.justifiedCount,
    }),
    { presentCount: 0, absentCount: 0, lateCount: 0, justifiedCount: 0 }
  );

  return {
    totalSessions,
    studentRows: rowsWithRates,
    totals,
  };
}

function escapeCsvCell(value) {
  const normalizedValue = value == null ? '' : String(value);

  if (!/[",\n\r]/.test(normalizedValue)) {
    return normalizedValue;
  }

  return `"${normalizedValue.replace(/"/g, '""')}"`;
}

function buildAttendanceCsv(context) {
  const rows = [
    [
      'Alumno',
      'Grupo',
      'Asignatura',
      'Sesiones registradas',
      'Presentes',
      'Ausentes',
      'Retrasos',
      'Justificadas',
      'Asistencia',
    ],
    ...context.attendance.studentRows.map((student) => [
      student.fullName,
      context.assignment.groupLabel,
      context.assignment.subjectName,
      context.attendance.totalSessions,
      student.presentCount,
      student.absentCount,
      student.lateCount,
      student.justifiedCount,
      student.attendanceRate != null ? `${student.attendanceRate.toFixed(2)}%` : '-',
    ]),
  ];

  return rows.map((columns) => columns.map(escapeCsvCell).join(',')).join('\r\n');
}

function groupTeacherCourses(rows) {
  const groupsMap = new Map();

  for (const row of rows) {
    if (!groupsMap.has(row.group_id)) {
      groupsMap.set(row.group_id, {
        id: row.group_id,
        levelName: row.level_name,
        sectionName: row.section_name,
        label: formatGroupLabel(row),
        assignments: [],
      });
    }

    groupsMap.get(row.group_id).assignments.push({
      id: row.assignment_id,
      subjectId: row.subject_id,
      subjectName: row.subject_name,
    });
  }

  return [...groupsMap.values()];
}

function buildTeacherDashboardOverview(rows) {
  const rowByAssignmentId = new Map(rows.map((row) => [row.assignment_id, row]));

  const courses = groupTeacherCourses(rows).map((course) => {
    const assignments = course.assignments.map((assignment) => {
      const overview = rowByAssignmentId.get(assignment.id);

      return {
        ...assignment,
        studentCount: Number((overview && overview.student_count) || 0),
        taskCount: Number((overview && overview.task_count) || 0),
        categoryCount: Number((overview && overview.category_count) || 0),
        totalWeight: Number((overview && overview.total_weight) || 0),
        attendanceSessionCount: Number((overview && overview.attendance_session_count) || 0),
        lastAttendanceDate: (overview && overview.last_attendance_date) || null,
        lastTaskDate: (overview && overview.last_task_date) || null,
        isEvaluationReady: Number((overview && overview.total_weight) || 0) === 100,
      };
    });

    return {
      ...course,
      assignments,
      assignmentCount: assignments.length,
      studentCount: assignments.reduce((max, assignment) => Math.max(max, assignment.studentCount), 0),
      activityCount: assignments.reduce((accumulator, assignment) => accumulator + assignment.taskCount, 0),
      attendanceSessionCount: assignments.reduce(
        (accumulator, assignment) => accumulator + assignment.attendanceSessionCount,
        0
      ),
      pendingEvaluationCount: assignments.filter((assignment) => !assignment.isEvaluationReady).length,
      isEvaluationReady: assignments.length > 0 && assignments.every((assignment) => assignment.isEvaluationReady),
    };
  });

  const assignments = rows.map((row) => ({
    id: row.assignment_id,
    groupId: row.group_id,
    groupLabel: formatGroupLabel(row),
    subjectId: row.subject_id,
    subjectName: row.subject_name,
    studentCount: Number(row.student_count || 0),
    taskCount: Number(row.task_count || 0),
    categoryCount: Number(row.category_count || 0),
    totalWeight: Number(row.total_weight || 0),
    attendanceSessionCount: Number(row.attendance_session_count || 0),
    lastAttendanceDate: row.last_attendance_date || null,
    lastTaskDate: row.last_task_date || null,
    isEvaluationReady: Number(row.total_weight || 0) === 100,
  }));

  return { courses, assignments };
}

function buildAcademicMetrics(students, categories, tasks, grades) {
  const gradesMap = new Map();

  for (const grade of grades) {
    gradesMap.set(`${grade.student_id}:${grade.task_id}`, Number(grade.score));
  }

  const tasksByCategory = new Map();

  for (const category of categories) {
    tasksByCategory.set(category.id, []);
  }

  for (const task of tasks) {
    if (!tasksByCategory.has(task.category_id)) {
      tasksByCategory.set(task.category_id, []);
    }

    tasksByCategory.get(task.category_id).push(task);
  }

  const totalWeight = roundGrade(categories.reduce((accumulator, category) => accumulator + Number(category.weight || 0), 0));
  const isWeightComplete = totalWeight === 100;

  const studentSummaries = students.map((student) => {
    const categoryAverages = categories.map((category) => {
      const categoryTasks = tasksByCategory.get(category.id) || [];
      const normalizedScores = categoryTasks
        .map((task) => {
          const rawScore = gradesMap.get(`${student.id}:${task.id}`);

          if (rawScore == null || Number(task.max_score) <= 0) {
            return null;
          }

          return (Number(rawScore) / Number(task.max_score)) * 10;
        })
        .filter((score) => score != null);

      const average = normalizedScores.length
        ? normalizedScores.reduce((accumulator, score) => accumulator + score, 0) / normalizedScores.length
        : null;

      return {
        id: category.id,
        name: category.name,
        weight: Number(category.weight),
        average: roundGrade(average),
      };
    });

    const weightedAvailable = categoryAverages
      .filter((category) => category.average != null)
      .reduce(
        (accumulator, category) => ({
          total: accumulator.total + category.average * category.weight,
          weight: accumulator.weight + category.weight,
        }),
        { total: 0, weight: 0 }
      );

    const currentAverage = weightedAvailable.weight ? roundGrade(weightedAvailable.total / weightedAvailable.weight) : null;
    const finalAverage = isWeightComplete ? roundGrade(weightedAvailable.total / 100) : null;
    const displayAverage = finalAverage != null ? finalAverage : currentAverage;

    return {
      id: student.id,
      fullName: `${student.first_name} ${student.last_name}`,
      firstName: student.first_name,
      lastName: student.last_name,
      categoryAverages,
      currentAverage,
      finalAverage,
      displayAverage,
    };
  });

  const displayAverages = studentSummaries.map((student) => student.displayAverage).filter((value) => value != null);
  const groupAverage = displayAverages.length
    ? roundGrade(displayAverages.reduce((accumulator, value) => accumulator + value, 0) / displayAverages.length)
    : null;

  return {
    totalWeight,
    isWeightComplete,
    studentSummaries,
    groupAverage,
  };
}

function sortTasksByCreation(tasks) {
  return [...tasks].sort((left, right) => {
    const leftCreatedAt = String(left.created_at || '');
    const rightCreatedAt = String(right.created_at || '');

    if (leftCreatedAt !== rightCreatedAt) {
      return leftCreatedAt.localeCompare(rightCreatedAt);
    }

    return Number(left.id) - Number(right.id);
  });
}

function buildGradeMatrix(context) {
  const orderedTasks = sortTasksByCreation(context.tasks);
  const gradeMap = new Map(
    context.grades.map((grade) => [`${Number(grade.student_id)}:${Number(grade.task_id)}`, Number(grade.score)])
  );
  const taskCountsByCategory = orderedTasks.reduce((accumulator, task) => {
    const categoryId = Number(task.category_id);
    accumulator.set(categoryId, (accumulator.get(categoryId) || 0) + 1);
    return accumulator;
  }, new Map());

  const filters = context.categories
    .map((category) => ({
      id: Number(category.id),
      label: category.name,
      taskCount: taskCountsByCategory.get(Number(category.id)) || 0,
    }))
    .filter((filter) => filter.taskCount > 0);

  const tasks = orderedTasks.map((task) => ({
    id: Number(task.id),
    title: task.title,
    categoryId: Number(task.category_id),
    categoryName: task.category_name,
    taskType: normalizeTaskType(task.task_type),
    taskTypeLabel: TASK_TYPE_LABELS[normalizeTaskType(task.task_type)],
    maxScore: Number(task.max_score),
    createdAt: task.created_at,
  }));

  const rows = context.students.map((student) => {
    const cells = tasks.map((task) => {
      const rawScore = gradeMap.get(`${Number(student.id)}:${Number(task.id)}`);
      const normalizedScore =
        rawScore != null && Number(task.maxScore) > 0 ? roundGrade((Number(rawScore) / Number(task.maxScore)) * 10) : null;

      let status = 'empty';

      if (normalizedScore != null) {
        if (normalizedScore < 5) {
          status = 'fail';
        } else if (normalizedScore === 5) {
          status = 'warn';
        } else {
          status = 'pass';
        }
      }

      return {
        taskId: Number(task.id),
        categoryId: Number(task.categoryId),
        maxScore: Number(task.maxScore),
        rawScore: rawScore != null ? String(rawScore) : '',
        normalizedScore,
        status,
      };
    });

    return {
      studentId: Number(student.id),
      fullName: `${student.first_name} ${student.last_name}`,
      cells,
    };
  });

  return {
    tasks,
    filters,
    rows,
  };
}

function buildStudentProfile(context, studentId) {
  const normalizedStudentId = Number(studentId);
  const student = context.students.find((row) => Number(row.id) === normalizedStudentId);

  if (!student) {
    return null;
  }

  const gradesByTask = new Map();

  for (const grade of context.grades) {
    if (Number(grade.student_id) === normalizedStudentId) {
      gradesByTask.set(Number(grade.task_id), Number(grade.score));
    }
  }

  const tasksByCategory = new Map();

  for (const category of context.categories) {
    tasksByCategory.set(Number(category.id), []);
  }

  for (const task of context.tasks) {
    const categoryId = Number(task.category_id);

    if (!tasksByCategory.has(categoryId)) {
      tasksByCategory.set(categoryId, []);
    }

    tasksByCategory.get(categoryId).push(task);
  }

  const categoryRows = context.categories.map((category) => {
    const categoryId = Number(category.id);
    const categoryTasks = tasksByCategory.get(categoryId) || [];
    const gradedTasks = categoryTasks.filter((task) => gradesByTask.has(Number(task.id)));
    const average = gradedTasks.length
      ? roundGrade(
          gradedTasks.reduce((accumulator, task) => {
            const score = gradesByTask.get(Number(task.id));
            const normalized = Number(task.max_score) > 0 ? (Number(score) / Number(task.max_score)) * 10 : null;
            return normalized == null ? accumulator : accumulator + normalized;
          }, 0) / gradedTasks.length
        )
      : null;

    return {
      id: categoryId,
      name: category.name,
      weight: Number(category.weight),
      totalTasks: categoryTasks.length,
      gradedTasks: gradedTasks.length,
      average,
    };
  });

  const gradedTasksTotal = context.tasks.filter((task) => gradesByTask.has(Number(task.id))).length;
  const attendanceRow = context.attendance.studentRows.find((row) => Number(row.id) === normalizedStudentId) || null;
  const weighted = categoryRows
    .filter((row) => row.average != null)
    .reduce(
      (accumulator, row) => ({
        total: accumulator.total + Number(row.average) * Number(row.weight),
        weight: accumulator.weight + Number(row.weight),
      }),
      { total: 0, weight: 0 }
    );
  const totalWeight = roundGrade(context.categories.reduce((accumulator, row) => accumulator + Number(row.weight || 0), 0));
  const finalAverage = totalWeight === 100 && weighted.weight ? roundGrade(weighted.total / 100) : null;
  const currentAverage = weighted.weight ? roundGrade(weighted.total / weighted.weight) : null;

  const taskRows = context.tasks.map((task) => {
    const score = gradesByTask.get(Number(task.id));
    const normalizedScore = score != null && Number(task.max_score) > 0 ? roundGrade((Number(score) / Number(task.max_score)) * 10) : null;

    return {
      id: Number(task.id),
      title: task.title,
      categoryName: task.category_name,
      taskDate: task.task_date,
      maxScore: Number(task.max_score),
      score: score != null ? Number(score) : null,
      normalizedScore,
    };
  });

  const recoveryRows = (context.gradeRecoveries || [])
    .filter((recovery) => Number(recovery.student_id) === normalizedStudentId)
    .map((recovery) => ({
      id: Number(recovery.id),
      taskId: Number(recovery.task_id),
      taskTitle: recovery.task_title,
      originalScore: recovery.original_score != null ? Number(recovery.original_score) : null,
      recoveryScore: Number(recovery.recovery_score),
      finalScore: Number(recovery.final_score),
      notes: recovery.notes || '',
      createdAt: recovery.created_at,
      createdByName: recovery.created_by_name || null,
    }));

  const observationRows = (context.studentObservations || [])
    .filter((observation) => Number(observation.student_id) === normalizedStudentId)
    .map((observation) => ({
      id: Number(observation.id),
      observation: observation.observation,
      visibility: observation.visibility,
      createdAt: observation.created_at,
      createdByName: observation.created_by_name || null,
    }));

  return {
    id: Number(student.id),
    fullName: `${student.first_name} ${student.last_name}`,
    firstName: student.first_name,
    lastName: student.last_name,
    gradedTasksTotal,
    totalTasks: context.tasks.length,
    currentAverage,
    finalAverage,
    attendance: attendanceRow,
    categoryRows,
    taskRows,
    recoveryRows,
    observationRows,
  };
}

function buildClassReport(context) {
  const totalStudents = context.students.length;
  const totalTasks = context.tasks.length;
  const totalCategories = context.categories.length;
  const totalWeight = context.metrics.totalWeight;
  const isWeightComplete = context.metrics.isWeightComplete;
  const latestTask = context.tasks.length ? context.tasks[context.tasks.length - 1] : null;
  const latestAttendance = context.attendanceSessions.length ? context.attendanceSessions[0] : null;

  const gradeMap = new Map();

  for (const grade of context.grades) {
    gradeMap.set(`${grade.student_id}:${grade.task_id}`, Number(grade.score));
  }

  const ungradedByTask = context.tasks.map((task) => {
    let pendingCount = 0;

    for (const student of context.students) {
      if (!gradeMap.has(`${student.id}:${task.id}`)) {
        pendingCount += 1;
      }
    }

    return {
      id: Number(task.id),
      title: task.title,
      categoryName: task.category_name,
      taskDate: task.task_date,
      pendingCount,
      gradedCount: Math.max(totalStudents - pendingCount, 0),
      criteriaItems: Array.isArray(task.criteriaItems) ? task.criteriaItems : [],
    };
  });

  const pendingGradeStudents = context.metrics.studentSummaries
    .map((student) => {
      const gradedCategories = student.categoryAverages.filter((category) => category.average != null).length;
      return {
        id: Number(student.id),
        fullName: student.fullName,
        gradedCategories,
        totalCategories,
        average: student.displayAverage,
      };
    })
    .filter((student) => student.gradedCategories < totalCategories)
    .sort((a, b) => a.gradedCategories - b.gradedCategories || a.fullName.localeCompare(b.fullName));

  const attendanceRiskStudents = context.attendance.studentRows
    .filter((student) => student.attendanceRate != null && student.attendanceRate < 80)
    .map((student) => ({
      id: Number(student.id),
      fullName: student.fullName,
      attendanceRate: Number(student.attendanceRate),
      absentCount: Number(student.absentCount),
      lateCount: Number(student.lateCount),
    }))
    .sort((a, b) => a.attendanceRate - b.attendanceRate || b.absentCount - a.absentCount);

  return {
    headline: {
      totalStudents,
      totalTasks,
      totalCategories,
      totalWeight,
      isWeightComplete,
      groupAverage: context.metrics.groupAverage,
      latestTask,
      latestAttendance,
    },
    ungradedByTask,
    pendingGradeStudents,
    attendanceRiskStudents,
  };
}

async function getTeacherCourses(teacherId) {
  const rows = await academicModel.listTeacherGroups(teacherId);
  return groupTeacherCourses(rows);
}

async function purgeAcademicConfigYearFromAcademicWorkspace(academicYearId, teacherAssignments = []) {
  const numericAcademicYearId = Number(academicYearId);
  const normalizedAssignments = Array.isArray(teacherAssignments) ? teacherAssignments : [];
  const uniqueGroupKeys = new Set();
  const uniqueSubjectNames = new Set();

  await academicModel.deleteSourceLinkedTeachingAssignmentsByAcademicYear(numericAcademicYearId);

  for (const row of normalizedAssignments) {
    const teacherId = Number(row.teacher_id);
    const levelName = String(row.level_name || '').trim();
    const groupName = String(row.group_name || '').trim();
    const subjectName = String(row.subject_name || '').trim();

    if (Number.isInteger(teacherId) && teacherId > 0 && levelName && groupName && subjectName) {
      await academicModel.deleteTeachingAssignmentByTeacherGroupAndSubjectLabels(
        teacherId,
        levelName,
        groupName,
        subjectName
      );
    }

    if (levelName && groupName) {
      uniqueGroupKeys.add(`${levelName}\u0000${groupName}`);
    }

    if (subjectName) {
      uniqueSubjectNames.add(subjectName);
    }
  }

  await academicModel.deleteSourceLinkedAcademicGroupsWithoutAssignments();
  await academicModel.deleteSourceLinkedAcademicSubjectsWithoutAssignments();

  for (const groupKey of uniqueGroupKeys) {
    const [levelName, groupName] = groupKey.split('\u0000');
    await academicModel.deleteAcademicGroupByLabelsIfUnused(levelName, groupName);
  }

  for (const subjectName of uniqueSubjectNames) {
    await academicModel.deleteAcademicSubjectByNameIfUnused(subjectName);
  }
}

function buildSkippedSyncResult() {
  return {
    academicYearId: null,
    synchronizedAssignments: 0,
    synchronizedScheduleBlocks: 0,
    synchronizedGroups: 0,
    skipped: true,
  };
}

// El sync es una resincronizacion destructiva cara (decenas de consultas en bucle).
// Antes corria en CADA carga de pagina academica. Ahora un guard por firma de config
// salta el trabajo pesado cuando la configuracion del profesor no ha cambiado desde el
// ultimo sync. Pasar { force: true } lo fuerza (accion manual de "sincronizar").
// Cualquier error del guard hace fallback al sync completo (comportamiento previo).
async function syncAcademicConfigToAcademicWorkspace(teacherId, options = {}) {
  const force = options.force === true;
  let configFingerprint = null;

  try {
    configFingerprint = await academicModel.getTeacherAcademicConfigFingerprint(teacherId);

    if (!force && configFingerprint) {
      const storedFingerprint = await academicModel.getStoredWorkspaceSyncFingerprint(teacherId);

      if (storedFingerprint && storedFingerprint === configFingerprint) {
        return buildSkippedSyncResult();
      }
    }
  } catch (_error) {
    configFingerprint = null;
  }

  const persistFingerprint = async () => {
    if (!configFingerprint) {
      return;
    }

    try {
      await academicModel.saveWorkspaceSyncFingerprint(teacherId, configFingerprint);
    } catch (_error) {
      // El sync ya se completo; no poder cachear la firma solo implica resincronizar
      // la proxima vez. No es un fallo de cara al usuario.
    }
  };

  await academicModel.relinkOrDeleteStaleSynchronizedTeachingAssignments(teacherId);

  const configAssignments = await academicModel.listTeacherAcademicConfigAssignments(teacherId);
  const preferredAcademicYearId = Number(options.academicYearId);
  const hasPreferredAcademicYearId = Number.isInteger(preferredAcademicYearId) && preferredAcademicYearId > 0;

  if (!configAssignments.length) {
    await academicModel.deleteSourceLinkedTeachingAssignmentsExcept(teacherId, []);
    await academicModel.deleteSourceLinkedAcademicGroupsWithoutAssignments();
    await academicModel.deleteSourceLinkedAcademicSubjectsWithoutAssignments();
    await scheduleModel.deleteScheduleBlocksByUser(teacherId);
    await persistFingerprint();

    return {
      academicYearId: hasPreferredAcademicYearId ? preferredAcademicYearId : null,
      synchronizedAssignments: 0,
      synchronizedScheduleBlocks: 0,
      synchronizedGroups: 0,
    };
  }

  const selectedAcademicYearId = hasPreferredAcademicYearId && configAssignments.some(
    (row) => Number(row.academic_year_id) === preferredAcademicYearId
  )
    ? preferredAcademicYearId
    : Number(configAssignments[0].academic_year_id);
  const yearAssignments = configAssignments.filter(
    (row) => Number(row.academic_year_id) === selectedAcademicYearId
  );

  const groupByConfigGroupId = new Map();
  const subjectByConfigSubjectId = new Map();
  const desiredConfigAssignmentIds = [];
  let synchronizedAssignments = 0;

  for (const row of yearAssignments) {
    const configGroupId = Number(row.config_group_id);
    const configSubjectId = Number(row.config_subject_id);
    let legacyGroup = groupByConfigGroupId.get(configGroupId);
    let legacySubject = subjectByConfigSubjectId.get(configSubjectId);

    if (!legacyGroup) {
      legacyGroup = await academicModel.ensureAcademicGroup({
        levelName: row.level_name,
        sectionName: row.group_name,
        sourceConfigGroupId: configGroupId,
        sourceAcademicYearId: selectedAcademicYearId,
      });
      groupByConfigGroupId.set(configGroupId, legacyGroup);
    }

    if (!legacySubject) {
      legacySubject = await academicModel.ensureAcademicSubject({
        name: row.subject_name,
        sourceCatalogSubjectId: configSubjectId,
      });
      subjectByConfigSubjectId.set(configSubjectId, legacySubject);
    }

    await academicModel.ensureTeachingAssignment({
      teacherId,
      groupId: Number(legacyGroup.id),
      subjectId: Number(legacySubject.id),
      sourceConfigAssignmentId: Number(row.config_teacher_assignment_id),
      sourceAcademicYearId: selectedAcademicYearId,
    });
    desiredConfigAssignmentIds.push(Number(row.config_teacher_assignment_id));
    synchronizedAssignments += 1;
  }

  await academicModel.deleteSourceLinkedTeachingAssignmentsExcept(teacherId, desiredConfigAssignmentIds);
  await academicModel.deleteSourceLinkedAcademicGroupsWithoutAssignments();
  await academicModel.deleteSourceLinkedAcademicSubjectsWithoutAssignments();

  const activeEnrollments = await academicModel.listActiveAcademicConfigEnrollmentsByYear(selectedAcademicYearId);
  const studentsByConfigGroupId = new Map();

  for (const enrollment of activeEnrollments) {
    const configGroupId = Number(enrollment.group_id);

    if (!studentsByConfigGroupId.has(configGroupId)) {
      studentsByConfigGroupId.set(configGroupId, []);
    }

    studentsByConfigGroupId.get(configGroupId).push(Number(enrollment.student_id));
  }

  for (const [configGroupId, legacyGroup] of groupByConfigGroupId.entries()) {
    const studentIds = studentsByConfigGroupId.get(configGroupId) || [];
    await academicModel.replaceGroupStudents(Number(legacyGroup.id), studentIds);
  }

  const configScheduleRows = await academicModel.listTeacherAcademicConfigScheduleByYear(teacherId, selectedAcademicYearId);
  let synchronizedScheduleBlocks = 0;

  await scheduleModel.deleteScheduleBlocksByUser(teacherId);

  for (const session of configScheduleRows) {
    const groupLabel = buildGroupLabel(session.level_name, session.group_name);
    const classroomLabel = session.classroom_code || session.classroom_name || 'Sin aula';

    await scheduleModel.createScheduleBlock({
      userId: teacherId,
      dayOfWeek: Number(session.day_of_week),
      startTime: normalizeClockLabel(session.start_time),
      endTime: normalizeClockLabel(session.end_time),
      groupName: groupLabel,
      subjectName: session.subject_name,
      classroom: classroomLabel,
      createdBy: teacherId,
    });
    synchronizedScheduleBlocks += 1;
  }

  await persistFingerprint();

  return {
    academicYearId: selectedAcademicYearId,
    synchronizedAssignments,
    synchronizedScheduleBlocks,
    synchronizedGroups: groupByConfigGroupId.size,
  };
}

async function getTeacherAcademicDashboardData(teacherId) {
  await syncAcademicConfigToAcademicWorkspace(teacherId);

  const [overviewRows, uniqueStudentsResult, recentTasks, recentAttendance] = await Promise.all([
    academicModel.listTeacherAssignmentsOverview(teacherId),
    academicModel.countTeacherUniqueStudents(teacherId),
    academicModel.listRecentTasksForTeacher(teacherId, 6),
    academicModel.listRecentAttendanceSessionsForTeacher(teacherId, 6),
  ]);

  const { courses, assignments } = buildTeacherDashboardOverview(overviewRows);

  const stats = {
    totalClasses: assignments.length,
    totalGroups: courses.length,
    totalStudents: Number(uniqueStudentsResult.count || 0),
    totalActivities: assignments.reduce((accumulator, assignment) => accumulator + assignment.taskCount, 0),
    totalAttendanceSessions: assignments.reduce((accumulator, assignment) => accumulator + assignment.attendanceSessionCount, 0),
    pendingEvaluationCount: assignments.filter((assignment) => !assignment.isEvaluationReady).length,
  };

  const alerts = assignments
    .filter((assignment) => !assignment.isEvaluationReady || assignment.categoryCount === 0)
    .map((assignment) => ({
      id: assignment.id,
      label: `${assignment.groupLabel} · ${assignment.subjectName}`,
      reason:
        assignment.categoryCount === 0
          ? 'Sin categorias de evaluacion configuradas.'
          : `Ponderacion actual: ${assignment.totalWeight}%`,
    }));

  return {
    stats,
    courses,
    assignments,
    alerts,
    recentTasks: recentTasks.map((task) => ({
      ...task,
      groupLabel: formatGroupLabel(task),
    })),
    recentAttendance: recentAttendance.map((session) => ({
      ...session,
      groupLabel: formatGroupLabel(session),
    })),
  };
}

async function getTeacherGroupAssignments(teacherId, groupId) {
  const rows = await academicModel.listTeacherAssignmentsByGroup(teacherId, groupId);

  return rows.map((row) => ({
    id: row.assignment_id,
    groupId: row.group_id,
    groupLabel: formatGroupLabel(row),
    subjectId: row.subject_id,
    subjectName: row.subject_name,
  }));
}

async function ensureDefaultCategoriesForAssignment(assignmentId, categories) {
  if (Array.isArray(categories) && categories.length > 0) {
    return categories;
  }

  const pendingTemplates = getDefaultCategoryTemplates();

  if (!pendingTemplates.length) {
    return categories;
  }

  const existingByName = new Set((categories || []).map((category) => normalizeLabel(category.name)));

  for (const templateName of pendingTemplates) {
    if (existingByName.has(normalizeLabel(templateName))) {
      continue;
    }

    await academicModel.createCategory(assignmentId, {
      name: templateName,
      weight: 0,
    });

    existingByName.add(normalizeLabel(templateName));
  }

  return academicModel.listCategoriesByAssignment(assignmentId);
}

async function ensureDefaultEvaluationPeriod(assignmentId) {
  let period = await academicModel.findDefaultEvaluationPeriodByAssignment(assignmentId);

  if (period) {
    return period;
  }

  period = await academicModel.createEvaluationPeriod(assignmentId, {
    name: 'Evaluacion actual',
  });

  await academicModel.createEvaluationPeriodHistoryEntry({
    evaluationPeriodId: period.id,
    actorUserId: null,
    actionKey: 'created',
    fromStatus: null,
    toStatus: 'open',
    reason: 'Periodo inicial creado automaticamente.',
  });

  return period;
}

function formatEvaluationHistoryEntry(entry) {
  return {
    id: Number(entry.id),
    actionKey: entry.action_key,
    fromStatus: entry.from_status || null,
    toStatus: entry.to_status || null,
    fromStatusLabel: entry.from_status ? getEvaluationStatusLabel(entry.from_status) : '-',
    toStatusLabel: entry.to_status ? getEvaluationStatusLabel(entry.to_status) : '-',
    actorName: entry.actor_name || 'Sistema',
    actorUsername: entry.actor_username || null,
    reason: entry.reason || null,
    createdAt: entry.created_at,
  };
}

function ensureEvaluationOpen(context, field = 'evaluation') {
  if (context.evaluationPeriod && context.evaluationPeriod.status === 'closed') {
    throw createAcademicValidationError(field, 'La evaluación actual está cerrada. Reábrela antes de modificar notas, recuperaciones u observaciones.');
  }
}

function canReopenEvaluation(currentUser) {
  return Boolean(currentUser && currentUser.role === 'admin');
}

function canCloseEvaluation(currentUser, assignment) {
  if (!currentUser || !assignment) {
    return false;
  }
  return currentUser.role === 'admin' || Number(currentUser.id) === Number(assignment.teacherId);
}

function getRecoveryFormValues(studentProfile, input = {}) {
  return {
    taskId: typeof input.taskId === 'string' ? input.taskId : '',
    recoveryScore: typeof input.recoveryScore === 'string' ? input.recoveryScore : '',
    finalScore: typeof input.finalScore === 'string' ? input.finalScore : '',
    notes: typeof input.notes === 'string' ? input.notes.trim() : '',
    tasks: (studentProfile && studentProfile.taskRows) || [],
  };
}

function getObservationFormValues(input = {}) {
  return {
    observation: typeof input.observation === 'string' ? input.observation.trim() : '',
    visibility: input.visibility === 'team' ? 'team' : 'internal',
  };
}

function buildEvaluationReportCsv(context) {
  const rows = [
    ['Alumno', 'Media actual', 'Recuperaciones', 'Observaciones'],
    ...context.metrics.studentSummaries.map((student) => {
      const profile = buildStudentProfile(context, student.id);
      return [
        student.fullName,
        student.displayAverage != null ? student.displayAverage.toFixed(2) : '-',
        profile.recoveryRows.length,
        profile.observationRows.length,
      ];
    }),
  ];

  return rows
    .map((columns) => columns.map((value) => {
      const normalized = String(value == null ? '' : value);
      return /[",\n\r]/.test(normalized) ? `"${normalized.replace(/"/g, '""')}"` : normalized;
    }).join(','))
    .join('\r\n');
}

async function getAssignmentContext(currentUser, assignmentId) {
  const currentUserId = Number(currentUser && currentUser.id);
  await syncAcademicConfigToAcademicWorkspace(currentUserId);

  const assignment = currentUser && currentUser.role === 'admin'
    ? await academicModel.findTeachingAssignmentById(assignmentId)
    : await academicModel.findTeachingAssignmentForTeacher(assignmentId, currentUserId);

  if (!assignment) {
    return null;
  }

  await academicModel.ensureAcademicEvaluationSupport();
  const evaluationPeriod = await ensureDefaultEvaluationPeriod(assignment.id);

  const [students, categories, rawTasks, grades, groupAssignments, courses, attendanceSessions, attendanceRecords, evaluationHistory, gradeRecoveries, studentObservations] = await Promise.all([
    academicModel.listStudentsByGroup(assignment.group_id),
    academicModel.listCategoriesByAssignment(assignment.id),
    academicModel.listTasksByAssignment(assignment.id),
    academicModel.listGradesByAssignment(assignment.id),
    getTeacherGroupAssignments(assignment.teacher_id, assignment.group_id),
    getTeacherCourses(assignment.teacher_id),
    academicModel.listAttendanceSessionsByAssignment(assignment.id),
    academicModel.listAttendanceRecordsByAssignment(assignment.id),
    academicModel.listEvaluationPeriodHistory(evaluationPeriod.id),
    academicModel.listGradeRecoveriesByAssignment(assignment.id, evaluationPeriod.id),
    academicModel.listStudentObservationsByAssignment(assignment.id, evaluationPeriod.id),
  ]);

  const tasks = normalizeTaskRecords(rawTasks);
  const ensuredCategories = await ensureDefaultCategoriesForAssignment(assignment.id, categories);

  const metrics = buildAcademicMetrics(students, ensuredCategories, tasks, grades);
  const attendance = buildAttendanceSummary(students, attendanceSessions, attendanceRecords);

  return {
    assignment: {
      id: assignment.id,
      teacherId: assignment.teacher_id,
      groupId: assignment.group_id,
      subjectId: assignment.subject_id,
      groupLabel: formatGroupLabel(assignment),
      subjectName: assignment.subject_name,
      teacherName: assignment.teacher_name,
      teacherUsername: assignment.teacher_username,
    },
    evaluationPeriod: {
      ...evaluationPeriod,
      statusLabel: getEvaluationStatusLabel(evaluationPeriod.status),
    },
    evaluationHistory: evaluationHistory.map((entry) => formatEvaluationHistoryEntry(entry)),
    students,
    categories: ensuredCategories,
    tasks,
    grades,
    gradeRecoveries,
    studentObservations,
    metrics,
    attendanceSessions,
    attendanceRecords,
    attendance,
    groupAssignments,
    courses,
  };
}

async function getTeacherScheduleSummary(teacherId, options = {}) {
  const shouldSkipSync = options && options.skipSync === true;
  const syncInfo = shouldSkipSync
    ? {
        academicYearId: null,
        synchronizedAssignments: 0,
        synchronizedScheduleBlocks: 0,
        synchronizedGroups: 0,
      }
    : await syncAcademicConfigToAcademicWorkspace(teacherId);
  const scheduleRows = await scheduleModel.listScheduleBlocksByUser(teacherId);

  const weekRows = scheduleRows.filter((row) => Number.isInteger(Number(row.day_of_week)) && Number(row.day_of_week) >= 1 && Number(row.day_of_week) <= 5);
  const uniqueSubjects = new Set(weekRows.map((row) => String(row.subject_name || '').trim()).filter(Boolean));
  const uniqueGroups = new Set(weekRows.map((row) => String(row.group_name || '').trim()).filter(Boolean));

  const byDay = new Map();

  for (const row of weekRows) {
    const day = Number(row.day_of_week);
    if (!byDay.has(day)) {
      byDay.set(day, []);
    }

    byDay.get(day).push({
      startTime: normalizeClockLabel(row.start_time),
      endTime: normalizeClockLabel(row.end_time),
      subjectName: row.subject_name,
      groupName: row.group_name,
      classroom: row.classroom,
    });
  }

  const dayOrder = [1, 2, 3, 4, 5];
  const dayNames = {
    1: 'Lunes',
    2: 'Martes',
    3: 'Miercoles',
    4: 'Jueves',
    5: 'Viernes',
  };

  const days = dayOrder.map((day) => {
    const blocks = (byDay.get(day) || []).sort((a, b) => {
      const left = `${a.startTime}-${a.endTime}`;
      const right = `${b.startTime}-${b.endTime}`;
      return left.localeCompare(right);
    });

    return {
      dayOfWeek: day,
      label: dayNames[day],
      blocks,
    };
  });

  const nextBlock = weekRows
    .map((row) => ({
      dayOfWeek: Number(row.day_of_week),
      label: dayNames[Number(row.day_of_week)] || 'Dia',
      startTime: row.start_time,
      endTime: row.end_time,
      subjectName: row.subject_name,
      groupName: row.group_name,
      classroom: row.classroom,
    }))
    .sort((a, b) => {
      const left = `${String(a.dayOfWeek).padStart(2, '0')}-${a.startTime}`;
      const right = `${String(b.dayOfWeek).padStart(2, '0')}-${b.startTime}`;
      return left.localeCompare(right);
    })[0] || null;

  return {
    syncInfo,
    totalBlocks: weekRows.length,
    totalGroups: uniqueGroups.size,
    totalSubjects: uniqueSubjects.size,
    days,
    nextBlock,
  };
}

async function validateCategoryWeight(assignmentId, weight, excludeCategoryId = null) {
  const categories = await academicModel.listCategoriesByAssignment(assignmentId);
  const existingTotal = categories
    .filter((category) => category.id !== excludeCategoryId)
    .reduce((accumulator, category) => accumulator + Number(category.weight), 0);

  const nextTotal = roundGrade(existingTotal + Number(weight));

  return {
    nextTotal,
    isValid: nextTotal <= 100,
  };
}

async function createCategory(assignmentId, data) {
  return academicModel.createCategory(assignmentId, {
    name: data.name,
    weight: Number(data.weight),
  });
}

async function updateCategory(assignmentId, categoryId, data) {
  return academicModel.updateCategory(assignmentId, categoryId, {
    name: data.name,
    weight: Number(data.weight),
  });
}

async function deleteCategory(assignmentId, categoryId) {
  return academicModel.deleteCategory(assignmentId, categoryId);
}

async function getCategory(assignmentId, categoryId) {
  return academicModel.findCategoryById(assignmentId, categoryId);
}

async function getTask(assignmentId, taskId) {
  return normalizeTaskRecord(await academicModel.findTaskById(assignmentId, taskId));
}

async function createTask(assignmentId, data) {
  return academicModel.createTask(assignmentId, {
    categoryId: Number(data.categoryId),
    taskType: normalizeTaskType(data.taskType),
    title: data.title,
    description: data.description || '',
    taskDate: data.taskDate,
    maxScore: Number(data.maxScore),
    observations: encodeTaskSupportFields(data.criteriaText, data.observations),
  });
}

function getTaskTypeCategoryErrors(categories) {
  return {};
}

async function updateTask(assignmentId, taskId, data) {
  return academicModel.updateTask(assignmentId, taskId, {
    categoryId: Number(data.categoryId),
    taskType: normalizeTaskType(data.taskType),
    title: data.title,
    description: data.description || '',
    taskDate: data.taskDate,
    maxScore: Number(data.maxScore),
    observations: encodeTaskSupportFields(data.criteriaText, data.observations),
  });
}

async function deleteTask(assignmentId, taskId) {
  return academicModel.deleteTask(assignmentId, taskId);
}

async function saveGrades(context, body) {
  ensureEvaluationOpen(context, 'evaluation');
  const operations = [];

  for (const student of context.students) {
    for (const task of context.tasks) {
      const fieldName = `grade_${student.id}_${task.id}`;
      const rawValue = Object.prototype.hasOwnProperty.call(body, fieldName) ? String(body[fieldName]).trim() : '';

      if (rawValue === '') {
        operations.push(academicModel.deleteGrade(task.id, student.id));
        continue;
      }

      const numericValue = Number(rawValue.replace(',', '.'));

      if (!Number.isFinite(numericValue) || numericValue < 0 || numericValue > Number(task.max_score)) {
        return {
          error: `La nota de ${student.first_name} ${student.last_name} para ${task.title} no es válida.`,
        };
      }

      operations.push(academicModel.upsertGrade(task.id, student.id, numericValue));
    }
  }

  await Promise.all(operations);
  return { error: null };
}

async function saveSingleGrade(context, payload) {
  ensureEvaluationOpen(context, 'evaluation');
  const studentId = Number(payload.studentId);
  const taskId = Number(payload.taskId);
  const rawValue = String(payload.score == null ? '' : payload.score).trim();

  const student = context.students.find((entry) => Number(entry.id) === studentId);
  if (!student) {
    return { error: 'Alumno no válido para esta clase.' };
  }

  const task = context.tasks.find((entry) => Number(entry.id) === taskId);
  if (!task) {
    return { error: 'Actividad no válida para esta clase.' };
  }

  let normalizedScore = null;

  if (rawValue === '') {
    await academicModel.deleteGrade(taskId, studentId);
  } else {
    const parsedNumericValue = Number(rawValue.replace(',', '.'));
    const numericValue = Math.min(10, Math.max(0, parsedNumericValue));

    if (!Number.isFinite(parsedNumericValue) || numericValue > Number(task.max_score)) {
      return {
        error: `La nota de ${student.first_name} ${student.last_name} para ${task.title} no es válida.`,
      };
    }

    await academicModel.upsertGrade(taskId, studentId, numericValue);
    normalizedScore = numericValue;
  }

  const mergedGrades = context.grades.filter(
    (grade) => !(Number(grade.student_id) === studentId && Number(grade.task_id) === taskId)
  );

  if (normalizedScore != null) {
    mergedGrades.push({
      student_id: studentId,
      task_id: taskId,
      score: normalizedScore,
    });
  }

  const metrics = buildAcademicMetrics(context.students, context.categories, context.tasks, mergedGrades);
  const studentSummary = metrics.studentSummaries.find((entry) => Number(entry.id) === studentId) || null;
  const displayAverage = studentSummary && studentSummary.displayAverage != null ? Number(studentSummary.displayAverage) : null;
  const finalStatus = displayAverage == null ? 'empty' : displayAverage < 5 ? 'fail' : displayAverage === 5 ? 'warn' : 'pass';

  return {
    error: null,
    displayAverage,
    finalStatus,
  };
}

async function closeEvaluationPeriod(context, currentUser) {
  if (!canCloseEvaluation(currentUser, context.assignment)) {
    throw createAcademicValidationError('evaluation', 'No tienes permisos para cerrar esta evaluación.');
  }

  if (context.evaluationPeriod.status === 'closed') {
    return context.evaluationPeriod;
  }

  const updatedPeriod = await academicModel.closeEvaluationPeriod(context.evaluationPeriod.id, currentUser.id);
  await academicModel.createEvaluationPeriodHistoryEntry({
    evaluationPeriodId: context.evaluationPeriod.id,
    actorUserId: currentUser.id,
    actionKey: 'closed',
    fromStatus: context.evaluationPeriod.status,
    toStatus: 'closed',
    reason: 'Cierre ordinario de evaluación.',
  });

  return {
    ...updatedPeriod,
    statusLabel: getEvaluationStatusLabel(updatedPeriod.status),
  };
}

async function reopenEvaluationPeriod(context, currentUser, reason) {
  if (!canReopenEvaluation(currentUser)) {
    throw createAcademicValidationError('evaluation', 'Solo administración puede reabrir una evaluación cerrada.');
  }

  const normalizedReason = String(reason || '').trim();
  if (!normalizedReason) {
    throw createAcademicValidationError('reopenReason', 'Debes indicar un motivo para reabrir la evaluación.');
  }

  const updatedPeriod = await academicModel.reopenEvaluationPeriod(context.evaluationPeriod.id, currentUser.id, normalizedReason);
  await academicModel.createEvaluationPeriodHistoryEntry({
    evaluationPeriodId: context.evaluationPeriod.id,
    actorUserId: currentUser.id,
    actionKey: 'reopened',
    fromStatus: context.evaluationPeriod.status,
    toStatus: 'open',
    reason: normalizedReason,
  });

  return {
    ...updatedPeriod,
    statusLabel: getEvaluationStatusLabel(updatedPeriod.status),
  };
}

async function saveStudentRecovery(context, studentId, input, currentUser) {
  ensureEvaluationOpen(context, 'evaluation');

  const normalizedStudentId = Number(studentId);
  const student = context.students.find((row) => Number(row.id) === normalizedStudentId);
  if (!student) {
    throw createAcademicValidationError('studentId', 'Alumno no válido para esta asignatura.');
  }

  const taskId = Number(input.taskId);
  const task = context.tasks.find((row) => Number(row.id) === taskId);
  if (!task) {
    throw createAcademicValidationError('taskId', 'Debes seleccionar una actividad evaluable válida.');
  }

  const recoveryScore = Number(String(input.recoveryScore || '').replace(',', '.'));
  const finalScore = Number(String(input.finalScore || '').replace(',', '.'));

  if (!Number.isFinite(recoveryScore) || recoveryScore < 0 || recoveryScore > Number(task.max_score)) {
    throw createAcademicValidationError('recoveryScore', 'La nota de recuperación no es válida para la escala de la actividad.');
  }

  if (!Number.isFinite(finalScore) || finalScore < 0 || finalScore > Number(task.max_score)) {
    throw createAcademicValidationError('finalScore', 'La nota final no es válida para la escala de la actividad.');
  }

  const originalGrade = context.grades.find((grade) => Number(grade.student_id) === normalizedStudentId && Number(grade.task_id) === taskId);

  return academicModel.upsertGradeRecovery({
    evaluationPeriodId: context.evaluationPeriod.id,
    assignmentId: context.assignment.id,
    studentId: normalizedStudentId,
    taskId,
    originalScore: originalGrade ? Number(originalGrade.score) : null,
    recoveryScore,
    finalScore,
    notes: typeof input.notes === 'string' ? input.notes.trim() : '',
    createdBy: currentUser.id,
  });
}

async function createStudentObservation(context, studentId, input, currentUser) {
  ensureEvaluationOpen(context, 'evaluation');

  const normalizedStudentId = Number(studentId);
  const student = context.students.find((row) => Number(row.id) === normalizedStudentId);
  if (!student) {
    throw createAcademicValidationError('studentId', 'Alumno no válido para esta asignatura.');
  }

  const observation = typeof input.observation === 'string' ? input.observation.trim() : '';
  if (!observation || observation.length < 6) {
    throw createAcademicValidationError('observation', 'La observación debe tener al menos 6 caracteres.');
  }

  return academicModel.createStudentObservation({
    evaluationPeriodId: context.evaluationPeriod.id,
    assignmentId: context.assignment.id,
    studentId: normalizedStudentId,
    observation,
    visibility: input.visibility === 'team' ? 'team' : 'internal',
    createdBy: currentUser.id,
  });
}

async function getAttendanceSession(assignmentId, sessionId) {
  return academicModel.findAttendanceSessionById(assignmentId, sessionId);
}

async function getAttendanceSessionThread(assignmentId, sessionId) {
  const session = await academicModel.findAttendanceSessionById(assignmentId, sessionId);

  if (!session) {
    return null;
  }

  const records = await academicModel.listAttendanceRecordsBySession(sessionId);

  return {
    session,
    records,
  };
}

function validateAttendanceForm(students, input) {
  const values = getAttendanceSessionFormValues(students, input);
  const fieldErrors = {};

  if (!values.sessionDate) {
    fieldErrors.sessionDate = { msg: 'Debes indicar la fecha de la sesión.' };
  }

  for (const record of values.records) {
    if (!ATTENDANCE_STATUSES.includes(record.status)) {
      fieldErrors.attendance = { msg: 'Hay estados de asistencia no válidos en la sesión.' };
      break;
    }
  }

  return {
    values,
    fieldErrors,
    isValid: Object.keys(fieldErrors).length === 0,
  };
}

async function createAttendanceSession(assignmentId, currentUserId, values) {
  return academicModel.createAttendanceSession(assignmentId, {
    sessionDate: values.sessionDate,
    createdBy: currentUserId,
    records: values.records.map((record) => ({
      studentId: record.studentId,
      status: record.status,
      note: record.note,
    })),
  });
}

async function updateAttendanceSession(assignmentId, sessionId, values) {
  return academicModel.updateAttendanceSession(assignmentId, sessionId, {
    sessionDate: values.sessionDate,
    records: values.records.map((record) => ({
      studentId: record.studentId,
      status: record.status,
      note: record.note,
    })),
  });
}

module.exports = {
  ATTENDANCE_STATUSES,
  ATTENDANCE_STATUS_LABELS,
  TASK_TYPES,
  TASK_TYPE_LABELS,
  getTaskTypeOptions,
  getTaskTypeOptionsForCategories,
  getDefaultCategoryTemplates,
  getPendingDefaultCategoryTemplates,
  normalizeTaskType,
  inferTaskTypeFromCategoryName,
  resolveCategoryForTaskType,
  getTaskTypeCategoryErrors,
  getCategoryFormValues,
  getTaskFormValues,
  getAttendanceSessionFormValues,
  buildGradeMatrix,
  buildAttendanceCsv,
  buildStudentProfile,
  buildClassReport,
  getTeacherCourses,
  purgeAcademicConfigYearFromAcademicWorkspace,
  syncAcademicConfigToAcademicWorkspace,
  getTeacherScheduleSummary,
  getTeacherAcademicDashboardData,
  getTeacherGroupAssignments,
  getAssignmentContext,
  validateCategoryWeight,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategory,
  getTask,
  createTask,
  updateTask,
  deleteTask,
  saveGrades,
  saveSingleGrade,
  closeEvaluationPeriod,
  reopenEvaluationPeriod,
  getRecoveryFormValues,
  getObservationFormValues,
  saveStudentRecovery,
  createStudentObservation,
  buildEvaluationReportCsv,
  canCloseEvaluation,
  canReopenEvaluation,
  getAttendanceSession,
  getAttendanceSessionThread,
  validateAttendanceForm,
  createAttendanceSession,
  updateAttendanceSession,
};
