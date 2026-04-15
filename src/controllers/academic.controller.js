const { matchedData, validationResult } = require('express-validator');

const academicService = require('../services/academic.service');

function getFieldErrors(req) {
  return validationResult(req).mapped();
}

function parseId(value) {
  const id = Number.parseInt(value, 10);
  return Number.isInteger(id) && id > 0 ? id : null;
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
    categories: options.context.categories,
    tasks: options.context.tasks,
    students: options.context.students,
    grades: options.context.grades,
    metrics: options.context.metrics,
    ...options.extra,
  });
}

async function loadContextOr404(req, res) {
  const assignmentId = parseId(req.params.assignmentId);

  if (!assignmentId) {
    renderNotFound(res, 'Asignacion academica no encontrada');
    return null;
  }

  const context = await academicService.getAssignmentContext(req.session.user.id, assignmentId);

  if (!context) {
    renderNotFound(res, 'Asignacion academica no encontrada');
    return null;
  }

  return context;
}

async function showCourses(req, res, next) {
  try {
    const courses = await academicService.getTeacherCourses(req.session.user.id);

    return res.render('academic/index', {
      pageTitle: 'Mis cursos',
      courses,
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

    const assignments = await academicService.getTeacherGroupAssignments(req.session.user.id, groupId);

    if (!assignments.length) {
      return renderNotFound(res, 'Curso no encontrado');
    }

    if (assignments.length === 1) {
      return res.redirect(`/academico/asignaciones/${assignments[0].id}/resumen`);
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

function showAssignmentHome(req, res) {
  return res.redirect(`/academico/asignaciones/${req.params.assignmentId}/resumen`);
}

async function showStudents(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    return renderAssignmentView(res, 'academic/students', {
      pageTitle: 'Alumnos',
      context,
      activeTab: 'students',
      extra: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function showTasks(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    return renderAssignmentView(res, 'academic/tasks', {
      pageTitle: 'Tareas evaluables',
      context,
      activeTab: 'tasks',
      extra: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function showNewTask(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    return renderAssignmentView(res, 'academic/task-new', {
      pageTitle: 'Nueva tarea evaluable',
      context,
      activeTab: 'tasks',
      extra: {
        values: academicService.getTaskFormValues(),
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

    if (!errors.isEmpty()) {
      return renderAssignmentView(res.status(422), 'academic/task-new', {
        pageTitle: 'Nueva tarea evaluable',
        context,
        activeTab: 'tasks',
        extra: { values, fieldErrors: getFieldErrors(req) },
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const category = await academicService.getCategory(context.assignment.id, Number(data.categoryId));

    if (!category) {
      return renderAssignmentView(res.status(422), 'academic/task-new', {
        pageTitle: 'Nueva tarea evaluable',
        context,
        activeTab: 'tasks',
        extra: {
          values,
          fieldErrors: { categoryId: { msg: 'Debes seleccionar una categoria valida de esta asignatura.' } },
        },
      });
    }

    await academicService.createTask(context.assignment.id, data);
    req.flash('success', 'La tarea evaluable se ha creado correctamente.');
    return res.redirect(`/academico/asignaciones/${context.assignment.id}/tareas`);
  } catch (error) {
    return next(error);
  }
}

async function showEditTask(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const taskId = parseId(req.params.taskId);
    if (!taskId) return renderNotFound(res, 'Tarea no encontrada');

    const task = await academicService.getTask(context.assignment.id, taskId);
    if (!task) return renderNotFound(res, 'Tarea no encontrada');

    return renderAssignmentView(res, 'academic/task-edit', {
      pageTitle: 'Editar tarea evaluable',
      context,
      activeTab: 'tasks',
      extra: {
        task,
        values: academicService.getTaskFormValues(task),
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

    const taskId = parseId(req.params.taskId);
    if (!taskId) return renderNotFound(res, 'Tarea no encontrada');

    const task = await academicService.getTask(context.assignment.id, taskId);
    if (!task) return renderNotFound(res, 'Tarea no encontrada');

    const errors = validationResult(req);
    const values = academicService.getTaskFormValues(req.body);

    if (!errors.isEmpty()) {
      return renderAssignmentView(res.status(422), 'academic/task-edit', {
        pageTitle: 'Editar tarea evaluable',
        context,
        activeTab: 'tasks',
        extra: { task, values, fieldErrors: getFieldErrors(req) },
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const category = await academicService.getCategory(context.assignment.id, Number(data.categoryId));

    if (!category) {
      return renderAssignmentView(res.status(422), 'academic/task-edit', {
        pageTitle: 'Editar tarea evaluable',
        context,
        activeTab: 'tasks',
        extra: {
          task,
          values,
          fieldErrors: { categoryId: { msg: 'Debes seleccionar una categoria valida de esta asignatura.' } },
        },
      });
    }

    await academicService.updateTask(context.assignment.id, taskId, data);
    req.flash('success', 'La tarea evaluable se ha actualizado correctamente.');
    return res.redirect(`/academico/asignaciones/${context.assignment.id}/tareas`);
  } catch (error) {
    return next(error);
  }
}

async function deleteTask(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const taskId = parseId(req.params.taskId);
    if (!taskId) return renderNotFound(res, 'Tarea no encontrada');

    const task = await academicService.getTask(context.assignment.id, taskId);
    if (!task) return renderNotFound(res, 'Tarea no encontrada');

    await academicService.deleteTask(context.assignment.id, taskId);
    req.flash('success', 'La tarea evaluable se ha eliminado correctamente.');
    return res.redirect(`/academico/asignaciones/${context.assignment.id}/tareas`);
  } catch (error) {
    return next(error);
  }
}

async function showGrades(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    return renderAssignmentView(res, 'academic/grades', {
      pageTitle: 'Calificaciones',
      context,
      activeTab: 'grades',
      extra: {},
    });
  } catch (error) {
    return next(error);
  }
}

async function updateGrades(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    const result = await academicService.saveGrades(context, req.body);

    if (result.error) {
      req.flash('error', result.error);
      return renderAssignmentView(res.status(422), 'academic/grades', {
        pageTitle: 'Calificaciones',
        context,
        activeTab: 'grades',
        extra: {},
      });
    }

    req.flash('success', 'Las calificaciones se han guardado correctamente.');
    return res.redirect(`/academico/asignaciones/${context.assignment.id}/calificaciones`);
  } catch (error) {
    return next(error);
  }
}

async function showSettings(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    return renderAssignmentView(res, 'academic/settings', {
      pageTitle: 'Configuracion de evaluacion',
      context,
      activeTab: 'settings',
      extra: {
        categoryValues: academicService.getCategoryFormValues(),
        categoryErrors: {},
        editingCategoryId: null,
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
        pageTitle: 'Configuracion de evaluacion',
        context,
        activeTab: 'settings',
        extra: { categoryValues, categoryErrors: getFieldErrors(req), editingCategoryId: null },
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const weightValidation = await academicService.validateCategoryWeight(context.assignment.id, data.weight);

    if (!weightValidation.isValid) {
      return renderAssignmentView(res.status(422), 'academic/settings', {
        pageTitle: 'Configuracion de evaluacion',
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
    return res.redirect(`/academico/asignaciones/${context.assignment.id}/configuracion`);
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
        pageTitle: 'Configuracion de evaluacion',
        context,
        activeTab: 'settings',
        extra: { categoryValues, categoryErrors: getFieldErrors(req), editingCategoryId: categoryId },
      });
    }

    const data = matchedData(req, { locations: ['body'] });
    const weightValidation = await academicService.validateCategoryWeight(context.assignment.id, data.weight, categoryId);

    if (!weightValidation.isValid) {
      return renderAssignmentView(res.status(422), 'academic/settings', {
        pageTitle: 'Configuracion de evaluacion',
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
    return res.redirect(`/academico/asignaciones/${context.assignment.id}/configuracion`);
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
    return res.redirect(`/academico/asignaciones/${context.assignment.id}/configuracion`);
  } catch (error) {
    if (String(error.message || '').includes('FOREIGN KEY')) {
      req.flash('error', 'No puedes eliminar una categoria que ya tiene tareas asociadas.');
      return res.redirect(`/academico/asignaciones/${req.params.assignmentId}/configuracion`);
    }

    return next(error);
  }
}

async function showSummary(req, res, next) {
  try {
    const context = await loadContextOr404(req, res);
    if (!context) return;

    return renderAssignmentView(res, 'academic/summary', {
      pageTitle: 'Resumen academico',
      context,
      activeTab: 'summary',
      extra: {},
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  showCourses,
  showCourse,
  showAssignmentHome,
  showStudents,
  showTasks,
  showNewTask,
  createTask,
  showEditTask,
  updateTask,
  deleteTask,
  showGrades,
  updateGrades,
  showSettings,
  createCategory,
  updateCategory,
  deleteCategory,
  showSummary,
};
