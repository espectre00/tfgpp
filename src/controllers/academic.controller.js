const { matchedData, validationResult } = require('express-validator');

const academicService = require('../services/academic.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parseId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function getClassId(req) {
  return parseId(req.params.classId || req.params.assignmentId);
}

function getTaskId(req) {
  return parseId(req.params.taskId || req.params.activityId);
}

function getStudentId(req) {
  return parseId(req.params.studentId);
}

function getClassUrl(classId, suffix = '') {
  return `/academico/clases/${classId}${suffix}`;
}

function getLegacyClassUrl(classId, suffix = '') {
  return `/academico/asignaciones/${classId}${suffix}`;
}

function isLegacyAcademicRoute(req) {
  return String(req.originalUrl || req.url || '').startsWith('/academico/asignaciones/');
}

function getGradesUrl(req, classId) {
  return isLegacyAcademicRoute(req)
    ? getLegacyClassUrl(classId, '/calificaciones')
    : getClassUrl(classId, '/calificaciones');
}

function getSingleGradeUrl(req, classId) {
  return isLegacyAcademicRoute(req)
    ? getLegacyClassUrl(classId, '/calificaciones/celda')
    : getClassUrl(classId, '/calificaciones/celda');
}

function getAttendanceUrl(req, classId, suffix = '') {
  return isLegacyAcademicRoute(req)
    ? getLegacyClassUrl(classId, `/asistencia${suffix}`)
    : getClassUrl(classId, `/asistencia${suffix}`);
}

function buildAttendanceExportFilename(context) {
  return `asistencia-clase-${context.assignment.id}.csv`;
}

function renderNotFound(res, title = 'Recurso academico no encontrado') {
  return res.status(404).render('errors/404', {
    pageTitle: title,
  });
}

function renderAssignmentView(res, view, options) {
  return res.render(view, {
    pageTitle: options.pageTitle,
    assignment: options.context.assignment,
    groupAssignments: options.context.groupAssignments,
    courses: options.context.courses,
    activeTab: options.activeTab,
    evaluationPeriod: options.context.evaluationPeriod,
    evaluationHistory: options.context.evaluationHistory,
    categories: options.context.categories,
    tasks: options.context.tasks,
    students: options.context.students,
    grades: options.context.grades,
    gradeRecoveries: options.context.gradeRecoveries,
    studentObservations: options.context.studentObservations,
    metrics: options.context.metrics,
    attendanceSessions: options.context.attendanceSessions,
    attendance: options.context.attendance,
    ...options.extra,
  });
}

async function loadContextOr404(req, res) {
  const classId = getClassId(req);

  if (!classId) {
    renderNotFound(res, 'Clase academica no encontrada');
    return null;
  }

  const context = await academicService.getAssignmentContext(req.session.user, classId);

  if (!context) {
    renderNotFound(res, 'Clase academica no encontrada');
    return null;
  }

  return context;
}

async function showCourses(req, res, next) {
  try {
    const dashboardData = await academicService.getTeacherAcademicDashboardData(req.session.user.id);
    const teacherSchedule = await academicService.getTeacherScheduleSummary(req.session.user.id, { skipSync: true });
    const selectedCourseId = parseId(req.query.curso);

    return res.render('academic/index', {
      pageTitle: 'Academico',
      selectedCourseId,
      teacherSchedule,
      ...dashboardData,
    });
  } catch (error) {
    return next(error);
  }
}

async function showCourse(req, res, next) {
  try {
    const groupId = parseId(req.params.groupId);

    if (!groupId) {
      return renderNotFound(res, 'Curso no encontrado');
    }

    await academicService.syncAcademicConfigToAcademicWorkspace(req.session.user.id);
    const assignments = await academicService.getTeacherGroupAssignments(req.session.user.id, groupId);

    if (!assignments.length) {
      return renderNotFound(res, 'Curso no encontrado');
    }

    if (assignments.length === 1) {
      return res.redirect(getClassUrl(assignments[0].id, '/resumen'));
    }

    return res.render('academic/course', {
      pageTitle: 'Seleccion de asignatura',
      groupLabel: assignments[0].groupLabel,
      assignments,
    });
  } catch (error) {
    return next(error);
  }
}

function showClassHome(req, res) {
  return res.redirect(getClassUrl(getClassId(req), '/resumen'));
}

async function showStudents(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    return renderAssignmentView(res, 'academic/students', {
      pageTitle: 'Alumnado',
      context,
      activeTab: 'students',
      extra: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function showStudent(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const studentId = getStudentId(req);
    if (!studentId) return renderNotFound(res, 'Alumno no encontrado');

    const studentProfile = academicService.buildStudentProfile(context, studentId);
    if (!studentProfile) return renderNotFound(res, 'Alumno no encontrado');

    return renderAssignmentView(res, 'academic/student-show', {
      pageTitle: 'Ficha de alumno',
      context,
      activeTab: 'students',
      extra: {
        studentProfile,
        recoveryValues: academicService.getRecoveryFormValues(studentProfile),
        recoveryErrors: {},
        observationValues: academicService.getObservationFormValues(),
        observationErrors: {},
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function showTasks(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const taskTypeOptions = academicService.getTaskTypeOptionsForCategories(context.categories);

    return renderAssignmentView(res, 'academic/tasks', {
      pageTitle: 'Actividades',
      context,
      activeTab: 'tasks',
      extra: {
        taskTypeOptions,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function showNewTask(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const taskTypeOptions = academicService.getTaskTypeOptionsForCategories(context.categories);

    if (!taskTypeOptions.length) {
      req.flash('error', 'Primero configura al menos un modelo de evaluacion para crear actividades.');
      return res.redirect(getClassUrl(context.assignment.id, '/configuracion'));
    }

    const preferredTaskType = String(req.query.tipo || '').trim();
    const selectedOption = taskTypeOptions.find((option) => String(option.id) === preferredTaskType) || taskTypeOptions[0] || null;
    const selectedTaskType = selectedOption ? selectedOption.id : preferredTaskType;
    const initialValues = selectedOption
      ? academicService.getTaskFormValues({ taskType: selectedOption.id, categoryId: String(selectedOption.categoryId) })
      : academicService.getTaskFormValues({ taskType: selectedTaskType });
    const taskTypeErrors = academicService.getTaskTypeCategoryErrors(context.categories);

    return renderAssignmentView(res, 'academic/task-new', {
      pageTitle: 'Nueva actividad',
      context,
      activeTab: 'tasks',
      extra: {
        selectedTaskType,
        taskTypeOptions,
        values: initialValues,
        taskTypeErrors,
        fieldErrors: {},
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function createTask(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const errors = validationResult(req);
    const values = academicService.getTaskFormValues(req.body);
    const taskTypeOptions = academicService.getTaskTypeOptionsForCategories(context.categories);
    const selectedTaskType = String(values.taskType || '').trim();
    const taskTypeErrors = academicService.getTaskTypeCategoryErrors(context.categories);

    const selectedOption = taskTypeOptions.find((option) => String(option.id) === selectedTaskType) || null;

    if (selectedOption && selectedOption.categoryId != null) {
      values.categoryId = String(selectedOption.categoryId);
    }

    if (!selectedOption || selectedOption.categoryId == null) {
      return renderAssignmentView(res.status(422), 'academic/task-new', {
        pageTitle: 'Nueva actividad',
        context,
        activeTab: 'tasks',
        extra: {
          selectedTaskType,
          taskTypeOptions,
          taskTypeErrors,
          values,
          fieldErrors: {
            taskType: {
              msg: 'No hay categoria configurada para este tipo. Crea o renombra una categoria en el modelo de evaluacion.',
            },
          },
        },
      });
    }

    if (!errors.isEmpty()) {
      return renderAssignmentView(res.status(422), 'academic/task-new', {
        pageTitle: 'Nueva actividad',
        context,
        activeTab: 'tasks',
        extra: {
          selectedTaskType,
          taskTypeOptions,
          taskTypeErrors,
          values,
          fieldErrors: getFieldErrors(req),
        },
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    data.categoryId = Number(selectedOption.categoryId);
    values.categoryId = String(selectedOption.categoryId);

    const category = await academicService.getCategory(context.assignment.id, Number(data.categoryId));

    if (!category) {
      return renderAssignmentView(res.status(422), 'academic/task-new', {
        pageTitle: 'Nueva actividad',
        context,
        activeTab: 'tasks',
        extra: {
          selectedTaskType,
          taskTypeOptions,
          taskTypeErrors,
          values,
          fieldErrors: { categoryId: { msg: 'Debes seleccionar una categoria valida de esta asignatura.' } },
        },
      });
    }

    data.taskType = academicService.inferTaskTypeFromCategoryName(category.name) || 'tarea';

    await academicService.createTask(context.assignment.id, data);
    req.flash('success', 'La tarea evaluable se ha creado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, '/tareas'));
  } catch (error) {
    return next(error);
  }
}

async function showEditTask(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const taskId = getTaskId(req);
    if (!taskId) return renderNotFound(res, 'Tarea no encontrada');

    const task = await academicService.getTask(context.assignment.id, taskId);
    if (!task) return renderNotFound(res, 'Tarea no encontrada');

    const taskTypeOptions = academicService.getTaskTypeOptionsForCategories(context.categories);
    const taskTypeErrors = academicService.getTaskTypeCategoryErrors(context.categories);

    const values = academicService.getTaskFormValues(task);
    values.taskType = String(task.category_id);
    values.categoryId = String(task.category_id);

    return renderAssignmentView(res, 'academic/task-edit', {
      pageTitle: 'Editar actividad',
      context,
      activeTab: 'tasks',
      extra: {
        task,
        taskTypeOptions,
        taskTypeErrors,
        values,
        fieldErrors: {},
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateTask(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const taskId = getTaskId(req);
    if (!taskId) return renderNotFound(res, 'Tarea no encontrada');

    const task = await academicService.getTask(context.assignment.id, taskId);
    if (!task) return renderNotFound(res, 'Tarea no encontrada');

    const errors = validationResult(req);
    const values = academicService.getTaskFormValues(req.body);
    const taskTypeOptions = academicService.getTaskTypeOptionsForCategories(context.categories);
    const taskTypeErrors = academicService.getTaskTypeCategoryErrors(context.categories);
    const selectedTaskType = String(values.taskType || '').trim();
    const selectedOption = taskTypeOptions.find((option) => String(option.id) === selectedTaskType) || null;

    if (selectedOption && selectedOption.categoryId != null) {
      values.categoryId = String(selectedOption.categoryId);
    }

    if (!selectedOption || selectedOption.categoryId == null) {
      return renderAssignmentView(res.status(422), 'academic/task-edit', {
        pageTitle: 'Editar actividad',
        context,
        activeTab: 'tasks',
        extra: {
          task,
          taskTypeOptions,
          taskTypeErrors,
          values,
          fieldErrors: {
            taskType: {
              msg: 'No hay categoria configurada para este tipo. Crea o renombra una categoria en el modelo de evaluacion.',
            },
          },
        },
      });
    }

    if (!errors.isEmpty()) {
      return renderAssignmentView(res.status(422), 'academic/task-edit', {
        pageTitle: 'Editar actividad',
        context,
        activeTab: 'tasks',
        extra: {
          task,
          taskTypeOptions,
          taskTypeErrors,
          values,
          fieldErrors: getFieldErrors(req),
        },
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    data.categoryId = Number(selectedOption.categoryId);
    values.categoryId = String(selectedOption.categoryId);

    const category = await academicService.getCategory(context.assignment.id, Number(data.categoryId));

    if (!category) {
      return renderAssignmentView(res.status(422), 'academic/task-edit', {
        pageTitle: 'Editar actividad',
        context,
        activeTab: 'tasks',
        extra: {
          task,
          taskTypeOptions,
          taskTypeErrors,
          values,
          fieldErrors: { categoryId: { msg: 'Debes seleccionar una categoria valida de esta asignatura.' } },
        },
      });
    }

    data.taskType = academicService.inferTaskTypeFromCategoryName(category.name) || 'tarea';

    await academicService.updateTask(context.assignment.id, taskId, data);
    req.flash('success', 'La tarea evaluable se ha actualizado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, '/tareas'));
  } catch (error) {
    return next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const taskId = getTaskId(req);
    if (!taskId) return renderNotFound(res, 'Tarea no encontrada');

    const task = await academicService.getTask(context.assignment.id, taskId);
    if (!task) return renderNotFound(res, 'Tarea no encontrada');

    await academicService.deleteTask(context.assignment.id, taskId);
    req.flash('success', 'La tarea evaluable se ha eliminado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, '/tareas'));
  } catch (error) {
    return next(error);
  }
}

async function showGrades(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const gradeMatrix = academicService.buildGradeMatrix(context);

    return renderAssignmentView(res, 'academic/grades', {
      pageTitle: 'Calificaciones',
      context,
      activeTab: 'grades',
      extra: {
        gradeMatrix,
        gradeSubmitUrl: getGradesUrl(req, context.assignment.id),
        singleGradeUrl: getSingleGradeUrl(req, context.assignment.id),
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function showAttendance(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    return renderAssignmentView(res, 'academic/attendance', {
      pageTitle: 'Asistencia',
      context,
      activeTab: 'attendance',
      extra: {
        attendanceExportUrl: getAttendanceUrl(req, context.assignment.id, '/exportar'),
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function exportAttendance(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const csv = academicService.buildAttendanceCsv(context);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${buildAttendanceExportFilename(context)}"`);
    return res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    return next(error);
  }
}

async function showNewAttendance(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    return renderAssignmentView(res, 'academic/attendance-new', {
      pageTitle: 'Nueva sesion de asistencia',
      context,
      activeTab: 'attendance',
      extra: {
        attendanceValues: academicService.getAttendanceSessionFormValues(context.students),
        attendanceErrors: {},
        attendanceStatusLabels: academicService.ATTENDANCE_STATUS_LABELS,
        attendanceSession: null,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function createAttendance(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const result = academicService.validateAttendanceForm(context.students, req.body);

    if (!result.isValid) {
      return renderAssignmentView(res.status(422), 'academic/attendance-new', {
        pageTitle: 'Nueva sesion de asistencia',
        context,
        activeTab: 'attendance',
        extra: {
          attendanceValues: result.values,
          attendanceErrors: result.fieldErrors,
          attendanceStatusLabels: academicService.ATTENDANCE_STATUS_LABELS,
          attendanceSession: null,
        },
      });
    }

    await academicService.createAttendanceSession(context.assignment.id, req.session.user.id, result.values);
    req.flash('success', 'La sesion de asistencia se ha guardado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, '/asistencia'));
  } catch (error) {
    return next(error);
  }
}

async function showEditAttendance(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const sessionId = parseId(req.params.sessionId);
    if (!sessionId) return renderNotFound(res, 'Sesion de asistencia no encontrada');

    const attendanceThread = await academicService.getAttendanceSessionThread(context.assignment.id, sessionId);
    if (!attendanceThread) return renderNotFound(res, 'Sesion de asistencia no encontrada');

    return renderAssignmentView(res, 'academic/attendance-edit', {
      pageTitle: 'Editar sesion de asistencia',
      context,
      activeTab: 'attendance',
      extra: {
        attendanceSession: attendanceThread.session,
        attendanceValues: academicService.getAttendanceSessionFormValues(context.students, {}, attendanceThread.session, attendanceThread.records),
        attendanceErrors: {},
        attendanceStatusLabels: academicService.ATTENDANCE_STATUS_LABELS,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function updateAttendance(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const sessionId = parseId(req.params.sessionId);
    if (!sessionId) return renderNotFound(res, 'Sesion de asistencia no encontrada');

    const attendanceThread = await academicService.getAttendanceSessionThread(context.assignment.id, sessionId);
    if (!attendanceThread) return renderNotFound(res, 'Sesion de asistencia no encontrada');

    const result = academicService.validateAttendanceForm(context.students, req.body);

    if (!result.isValid) {
      return renderAssignmentView(res.status(422), 'academic/attendance-edit', {
        pageTitle: 'Editar sesion de asistencia',
        context,
        activeTab: 'attendance',
        extra: {
          attendanceSession: attendanceThread.session,
          attendanceValues: result.values,
          attendanceErrors: result.fieldErrors,
          attendanceStatusLabels: academicService.ATTENDANCE_STATUS_LABELS,
        },
      });
    }

    await academicService.updateAttendanceSession(context.assignment.id, sessionId, result.values);
    req.flash('success', 'La sesion de asistencia se ha actualizado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, '/asistencia'));
  } catch (error) {
    return next(error);
  }
}

async function updateGrades(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const gradeMatrix = academicService.buildGradeMatrix(context);

    const result = await academicService.saveGrades(context, req.body);

    if (result.error) {
      req.flash('error', result.error);
      return renderAssignmentView(res.status(422), 'academic/grades', {
        pageTitle: 'Calificaciones',
        context,
        activeTab: 'grades',
        extra: {
          gradeMatrix,
          gradeSubmitUrl: getGradesUrl(req, context.assignment.id),
          singleGradeUrl: getSingleGradeUrl(req, context.assignment.id),
        },
      });
    }

    req.flash('success', 'Las calificaciones se han guardado correctamente.');
    return res.redirect(getGradesUrl(req, context.assignment.id));
  } catch (error) {
    return next(error);
  }
}

async function updateSingleGrade(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const payload = {
      studentId: req.body.studentId,
      taskId: req.body.taskId,
      score: req.body.score,
    };

    const result = await academicService.saveSingleGrade(context, payload);

    if (result.error) {
      return res.status(422).json({
        ok: false,
        error: result.error,
      });
    }

    return res.json({
      ok: true,
      average: result.displayAverage,
      status: result.finalStatus,
      displayAverage: result.displayAverage == null ? '-' : result.displayAverage.toFixed(2),
    });
  } catch (error) {
    return next(error);
  }
}

async function showSettings(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    return renderAssignmentView(res, 'academic/settings', {
      pageTitle: 'Modelo de evaluacion',
      context,
      activeTab: 'settings',
      extra: {
        categoryValues: academicService.getCategoryFormValues(),
        categoryErrors: {},
        editingCategoryId: null,
        evaluationActionErrors: {},
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function createCategory(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const errors = validationResult(req);
    const categoryValues = academicService.getCategoryFormValues(req.body);

    if (!errors.isEmpty()) {
      return renderAssignmentView(res.status(422), 'academic/settings', {
        pageTitle: 'Modelo de evaluacion',
        context,
        activeTab: 'settings',
        extra: { categoryValues, categoryErrors: getFieldErrors(req), editingCategoryId: null },
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const weightValidation = await academicService.validateCategoryWeight(context.assignment.id, data.weight);

    if (!weightValidation.isValid) {
      return renderAssignmentView(res.status(422), 'academic/settings', {
        pageTitle: 'Modelo de evaluacion',
        context,
        activeTab: 'settings',
        extra: {
          categoryValues,
          categoryErrors: { weight: { msg: 'La suma total de porcentajes no puede superar el 100%.' } },
          editingCategoryId: null,
        },
      });
    }

    await academicService.createCategory(context.assignment.id, data);
    req.flash('success', 'La categoria se ha creado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, '/configuracion'));
  } catch (error) {
    return next(error);
  }
}

async function updateCategory(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const categoryId = parseId(req.params.categoryId);
    if (!categoryId) return renderNotFound(res, 'Categoria no encontrada');

    const category = await academicService.getCategory(context.assignment.id, categoryId);
    if (!category) return renderNotFound(res, 'Categoria no encontrada');

    const errors = validationResult(req);
    const categoryValues = academicService.getCategoryFormValues(req.body);

    if (!errors.isEmpty()) {
      return renderAssignmentView(res.status(422), 'academic/settings', {
        pageTitle: 'Modelo de evaluacion',
        context,
        activeTab: 'settings',
        extra: { categoryValues, categoryErrors: getFieldErrors(req), editingCategoryId: categoryId },
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const weightValidation = await academicService.validateCategoryWeight(context.assignment.id, data.weight, categoryId);

    if (!weightValidation.isValid) {
      return renderAssignmentView(res.status(422), 'academic/settings', {
        pageTitle: 'Modelo de evaluacion',
        context,
        activeTab: 'settings',
        extra: {
          categoryValues,
          categoryErrors: { weight: { msg: 'La suma total de porcentajes no puede superar el 100%.' } },
          editingCategoryId: categoryId,
        },
      });
    }

    await academicService.updateCategory(context.assignment.id, categoryId, data);
    req.flash('success', 'La categoria se ha actualizado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, '/configuracion'));
  } catch (error) {
    return next(error);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const categoryId = parseId(req.params.categoryId);
    if (!categoryId) return renderNotFound(res, 'Categoria no encontrada');

    const category = await academicService.getCategory(context.assignment.id, categoryId);
    if (!category) return renderNotFound(res, 'Categoria no encontrada');

    await academicService.deleteCategory(context.assignment.id, categoryId);
    req.flash('success', 'La categoria se ha eliminado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, '/configuracion'));
  } catch (error) {
    if (String(error.message || '').includes('FOREIGN KEY')) {
      req.flash('error', 'No puedes eliminar una categoria que ya tiene tareas asociadas.');
      return res.redirect(getClassUrl(getClassId(req), '/configuracion'));
    }

    return next(error);
  }
}

async function showSummary(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const teacherSchedule = await academicService.getTeacherScheduleSummary(req.session.user.id);

    return renderAssignmentView(res, 'academic/summary', {
      pageTitle: 'Resumen de clase',
      context,
      activeTab: 'summary',
      extra: {
        teacherSchedule,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function showReports(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const reportData = academicService.buildClassReport(context);

    return renderAssignmentView(res, 'academic/reports', {
      pageTitle: 'Informes de clase',
      context,
      activeTab: 'reports',
      extra: {
        reportData,
        evaluationReportExportUrl: `${getClassUrl(context.assignment.id, '/informes/exportar')}`,
      },
    });
  } catch (error) {
    return next(error);
  }
}

async function exportReports(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const csv = academicService.buildEvaluationReportCsv(context);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="informe-evaluacion-${context.assignment.id}.csv"`);
    return res.status(200).send(`\uFEFF${csv}`);
  } catch (error) {
    return next(error);
  }
}

async function closeEvaluation(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    await academicService.closeEvaluationPeriod(context, req.session.user);
    req.flash('success', 'La evaluación se ha cerrado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, '/configuracion'));
  } catch (error) {
    if (error && error.isValidationError) {
      req.flash('error', error.message);
      return res.redirect(getClassUrl(getClassId(req), '/configuracion'));
    }

    return next(error);
  }
}

async function reopenEvaluation(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    await academicService.reopenEvaluationPeriod(context, req.session.user, req.body.reopenReason);
    req.flash('success', 'La evaluación se ha reabierto correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, '/configuracion'));
  } catch (error) {
    if (error && error.isValidationError) {
      req.flash('error', error.message);
      return res.redirect(getClassUrl(getClassId(req), '/configuracion'));
    }

    return next(error);
  }
}

async function createRecovery(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const studentId = getStudentId(req);
    if (!studentId) return renderNotFound(res, 'Alumno no encontrado');

    const studentProfile = academicService.buildStudentProfile(context, studentId);
    if (!studentProfile) return renderNotFound(res, 'Alumno no encontrado');

    await academicService.saveStudentRecovery(context, studentId, req.body, req.session.user);
    req.flash('success', 'La recuperación se ha guardado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, `/alumnado/${studentId}`));
  } catch (error) {
    if (error && error.isValidationError) {
      const context = await loadContextOr404(req, res);
      if (!context) return;
      const studentId = getStudentId(req);
      const studentProfile = academicService.buildStudentProfile(context, studentId);
      if (!studentProfile) return renderNotFound(res, 'Alumno no encontrado');

      return renderAssignmentView(res.status(422), 'academic/student-show', {
        pageTitle: 'Ficha de alumno',
        context,
        activeTab: 'students',
        extra: {
          studentProfile,
          recoveryValues: academicService.getRecoveryFormValues(studentProfile, req.body),
          recoveryErrors: {
            [error.field]: { msg: error.message },
          },
          observationValues: academicService.getObservationFormValues(),
          observationErrors: {},
        },
      });
    }

    return next(error);
  }
}

async function createObservation(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const studentId = getStudentId(req);
    if (!studentId) return renderNotFound(res, 'Alumno no encontrado');

    const studentProfile = academicService.buildStudentProfile(context, studentId);
    if (!studentProfile) return renderNotFound(res, 'Alumno no encontrado');

    await academicService.createStudentObservation(context, studentId, req.body, req.session.user);
    req.flash('success', 'La observación se ha registrado correctamente.');
    return res.redirect(getClassUrl(context.assignment.id, `/alumnado/${studentId}`));
  } catch (error) {
    if (error && error.isValidationError) {
      const context = await loadContextOr404(req, res);
      if (!context) return;
      const studentId = getStudentId(req);
      const studentProfile = academicService.buildStudentProfile(context, studentId);
      if (!studentProfile) return renderNotFound(res, 'Alumno no encontrado');

      return renderAssignmentView(res.status(422), 'academic/student-show', {
        pageTitle: 'Ficha de alumno',
        context,
        activeTab: 'students',
        extra: {
          studentProfile,
          recoveryValues: academicService.getRecoveryFormValues(studentProfile),
          recoveryErrors: {},
          observationValues: academicService.getObservationFormValues(req.body),
          observationErrors: {
            [error.field]: { msg: error.message },
          },
        },
      });
    }

    return next(error);
  }
}

module.exports = {
  showCourses,
  showCourse,
  showClassHome,
  showStudents,
  showStudent,
  showTasks,
  showNewTask,
  createTask,
  showEditTask,
  updateTask,
  deleteTask,
  showGrades,
  updateGrades,
  updateSingleGrade,
  showAttendance,
  exportAttendance,
  showNewAttendance,
  createAttendance,
  showEditAttendance,
  updateAttendance,
  showSettings,
  createCategory,
  updateCategory,
  deleteCategory,
  showSummary,
  showReports,
  exportReports,
  closeEvaluation,
  reopenEvaluation,
  createRecovery,
  createObservation,
};
