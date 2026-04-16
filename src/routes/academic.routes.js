const express = require('express');

const academicController = require('../controllers/academic.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { attendanceSessionValidator, categoryValidator, taskValidator } = require('../validators/academic.validators');

const router = express.Router();

router.use('/academico', requireAuth);

router.get('/academico', academicController.showCourses);
router.get('/academico/clases', academicController.showCourses);
router.get('/academico/cursos/:groupId', academicController.showCourse);

router.get('/academico/clases/:classId', academicController.showClassHome);
router.get('/academico/clases/:classId/alumnos', academicController.showStudents);
router.get('/academico/clases/:classId/alumnado', academicController.showStudents);
router.get('/academico/clases/:classId/alumnado/:studentId', academicController.showStudent);
router.get('/academico/clases/:classId/tareas', academicController.showTasks);
router.get('/academico/clases/:classId/actividades', academicController.showTasks);
router.get('/academico/clases/:classId/tareas/nueva', academicController.showNewTask);
router.get('/academico/clases/:classId/actividades/nueva', academicController.showNewTask);
router.post('/academico/clases/:classId/tareas', taskValidator, academicController.createTask);
router.post('/academico/clases/:classId/actividades', taskValidator, academicController.createTask);
router.get('/academico/clases/:classId/tareas/:taskId/editar', academicController.showEditTask);
router.get('/academico/clases/:classId/actividades/:activityId/editar', academicController.showEditTask);
router.post('/academico/clases/:classId/tareas/:taskId', taskValidator, academicController.updateTask);
router.post('/academico/clases/:classId/actividades/:activityId', taskValidator, academicController.updateTask);
router.post('/academico/clases/:classId/tareas/:taskId/eliminar', academicController.deleteTask);
router.post('/academico/clases/:classId/actividades/:activityId/eliminar', academicController.deleteTask);
router.get('/academico/clases/:classId/calificaciones', academicController.showGrades);
router.post('/academico/clases/:classId/calificaciones', academicController.updateGrades);
router.post('/academico/clases/:classId/calificaciones/celda', academicController.updateSingleGrade);
router.get('/academico/clases/:classId/asistencia', academicController.showAttendance);
router.get('/academico/clases/:classId/asistencia/nueva', academicController.showNewAttendance);
router.post('/academico/clases/:classId/asistencia', attendanceSessionValidator, academicController.createAttendance);
router.get('/academico/clases/:classId/asistencia/:sessionId', academicController.showEditAttendance);
router.post('/academico/clases/:classId/asistencia/:sessionId', attendanceSessionValidator, academicController.updateAttendance);
router.get('/academico/clases/:classId/configuracion', academicController.showSettings);
router.get('/academico/clases/:classId/evaluacion', academicController.showSettings);
router.post('/academico/clases/:classId/categorias', categoryValidator, academicController.createCategory);
router.post('/academico/clases/:classId/categorias/:categoryId', categoryValidator, academicController.updateCategory);
router.post('/academico/clases/:classId/categorias/:categoryId/eliminar', academicController.deleteCategory);
router.get('/academico/clases/:classId/resumen', academicController.showSummary);
router.get('/academico/clases/:classId/informes', academicController.showReports);

router.get('/academico/asignaciones/:assignmentId', academicController.showClassHome);
router.get('/academico/asignaciones/:assignmentId/alumnos', academicController.showStudents);
router.get('/academico/asignaciones/:assignmentId/alumnado', academicController.showStudents);
router.get('/academico/asignaciones/:assignmentId/alumnado/:studentId', academicController.showStudent);
router.get('/academico/asignaciones/:assignmentId/tareas', academicController.showTasks);
router.get('/academico/asignaciones/:assignmentId/actividades', academicController.showTasks);
router.get('/academico/asignaciones/:assignmentId/tareas/nueva', academicController.showNewTask);
router.get('/academico/asignaciones/:assignmentId/actividades/nueva', academicController.showNewTask);
router.post('/academico/asignaciones/:assignmentId/tareas', taskValidator, academicController.createTask);
router.post('/academico/asignaciones/:assignmentId/actividades', taskValidator, academicController.createTask);
router.get('/academico/asignaciones/:assignmentId/tareas/:taskId/editar', academicController.showEditTask);
router.get('/academico/asignaciones/:assignmentId/actividades/:activityId/editar', academicController.showEditTask);
router.post('/academico/asignaciones/:assignmentId/tareas/:taskId', taskValidator, academicController.updateTask);
router.post('/academico/asignaciones/:assignmentId/actividades/:activityId', taskValidator, academicController.updateTask);
router.post('/academico/asignaciones/:assignmentId/tareas/:taskId/eliminar', academicController.deleteTask);
router.post('/academico/asignaciones/:assignmentId/actividades/:activityId/eliminar', academicController.deleteTask);
router.get('/academico/asignaciones/:assignmentId/calificaciones', academicController.showGrades);
router.post('/academico/asignaciones/:assignmentId/calificaciones', academicController.updateGrades);
router.post('/academico/asignaciones/:assignmentId/calificaciones/celda', academicController.updateSingleGrade);
router.get('/academico/asignaciones/:assignmentId/asistencia', academicController.showAttendance);
router.get('/academico/asignaciones/:assignmentId/asistencia/nueva', academicController.showNewAttendance);
router.post('/academico/asignaciones/:assignmentId/asistencia', attendanceSessionValidator, academicController.createAttendance);
router.get('/academico/asignaciones/:assignmentId/asistencia/:sessionId', academicController.showEditAttendance);
router.post('/academico/asignaciones/:assignmentId/asistencia/:sessionId', attendanceSessionValidator, academicController.updateAttendance);
router.get('/academico/asignaciones/:assignmentId/configuracion', academicController.showSettings);
router.get('/academico/asignaciones/:assignmentId/evaluacion', academicController.showSettings);
router.post('/academico/asignaciones/:assignmentId/categorias', categoryValidator, academicController.createCategory);
router.post('/academico/asignaciones/:assignmentId/categorias/:categoryId', categoryValidator, academicController.updateCategory);
router.post('/academico/asignaciones/:assignmentId/categorias/:categoryId/eliminar', academicController.deleteCategory);
router.get('/academico/asignaciones/:assignmentId/resumen', academicController.showSummary);
router.get('/academico/asignaciones/:assignmentId/informes', academicController.showReports);

module.exports = router;
