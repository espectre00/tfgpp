const express = require('express');

const academicController = require('../controllers/academic.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { categoryValidator, taskValidator } = require('../validators/academic.validators');

const router = express.Router();

router.use('/academico', requireAuth);

router.get('/academico', academicController.showCourses);
router.get('/academico/cursos/:groupId', academicController.showCourse);

router.get('/academico/asignaciones/:assignmentId', academicController.showAssignmentHome);
router.get('/academico/asignaciones/:assignmentId/alumnos', academicController.showStudents);
router.get('/academico/asignaciones/:assignmentId/tareas', academicController.showTasks);
router.get('/academico/asignaciones/:assignmentId/tareas/nueva', academicController.showNewTask);
router.post('/academico/asignaciones/:assignmentId/tareas', taskValidator, academicController.createTask);
router.get('/academico/asignaciones/:assignmentId/tareas/:taskId/editar', academicController.showEditTask);
router.post('/academico/asignaciones/:assignmentId/tareas/:taskId', taskValidator, academicController.updateTask);
router.post('/academico/asignaciones/:assignmentId/tareas/:taskId/eliminar', academicController.deleteTask);
router.get('/academico/asignaciones/:assignmentId/calificaciones', academicController.showGrades);
router.post('/academico/asignaciones/:assignmentId/calificaciones', academicController.updateGrades);
router.get('/academico/asignaciones/:assignmentId/configuracion', academicController.showSettings);
router.post('/academico/asignaciones/:assignmentId/categorias', categoryValidator, academicController.createCategory);
router.post('/academico/asignaciones/:assignmentId/categorias/:categoryId', categoryValidator, academicController.updateCategory);
router.post('/academico/asignaciones/:assignmentId/categorias/:categoryId/eliminar', academicController.deleteCategory);
router.get('/academico/asignaciones/:assignmentId/resumen', academicController.showSummary);

module.exports = router;
