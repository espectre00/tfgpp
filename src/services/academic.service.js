const academicModel = require('../models/academic.model');

function formatGroupLabel(group) {
  return `${group.level_name} ${group.section_name}`;
}

function roundGrade(value) {
  return value == null ? null : Math.round(value * 100) / 100;
}

function getCategoryFormValues(input = {}) {
  return {
    name: typeof input.name === 'string' ? input.name.trim() : '',
    weight: typeof input.weight === 'string' ? input.weight : input.weight != null ? String(input.weight) : '',
  };
}

function getTaskFormValues(input = {}) {
  return {
    title: typeof input.title === 'string' ? input.title.trim() : '',
    description: typeof input.description === 'string' ? input.description.trim() : '',
    taskDate: typeof input.taskDate === 'string' ? input.taskDate : typeof input.task_date === 'string' ? input.task_date : '',
    categoryId: typeof input.categoryId === 'string' ? input.categoryId : input.category_id != null ? String(input.category_id) : '',
    maxScore: typeof input.maxScore === 'string' ? input.maxScore : input.max_score != null ? String(input.max_score) : '10',
    observations: typeof input.observations === 'string' ? input.observations.trim() : '',
  };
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

async function getTeacherCourses(teacherId) {
  const rows = await academicModel.listTeacherGroups(teacherId);
  return groupTeacherCourses(rows);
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

async function getAssignmentContext(teacherId, assignmentId) {
  const assignment = await academicModel.findTeachingAssignmentForTeacher(assignmentId, teacherId);

  if (!assignment) {
    return null;
  }

  const [students, categories, tasks, grades, groupAssignments, courses] = await Promise.all([
    academicModel.listStudentsByGroup(assignment.group_id),
    academicModel.listCategoriesByAssignment(assignment.id),
    academicModel.listTasksByAssignment(assignment.id),
    academicModel.listGradesByAssignment(assignment.id),
    getTeacherGroupAssignments(teacherId, assignment.group_id),
    getTeacherCourses(teacherId),
  ]);

  const metrics = buildAcademicMetrics(students, categories, tasks, grades);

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
    students,
    categories,
    tasks,
    grades,
    metrics,
    groupAssignments,
    courses,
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
  return academicModel.findTaskById(assignmentId, taskId);
}

async function createTask(assignmentId, data) {
  return academicModel.createTask(assignmentId, {
    categoryId: Number(data.categoryId),
    title: data.title,
    description: data.description || '',
    taskDate: data.taskDate,
    maxScore: Number(data.maxScore),
    observations: data.observations || '',
  });
}

async function updateTask(assignmentId, taskId, data) {
  return academicModel.updateTask(assignmentId, taskId, {
    categoryId: Number(data.categoryId),
    title: data.title,
    description: data.description || '',
    taskDate: data.taskDate,
    maxScore: Number(data.maxScore),
    observations: data.observations || '',
  });
}

async function deleteTask(assignmentId, taskId) {
  return academicModel.deleteTask(assignmentId, taskId);
}

async function saveGrades(context, body) {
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
          error: `La nota de ${student.first_name} ${student.last_name} para ${task.title} no es valida.`,
        };
      }

      operations.push(academicModel.upsertGrade(task.id, student.id, numericValue));
    }
  }

  await Promise.all(operations);
  return { error: null };
}

module.exports = {
  getCategoryFormValues,
  getTaskFormValues,
  getTeacherCourses,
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
};
