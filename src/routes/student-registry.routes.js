const express = require('express');

const studentRegistryController = require('../controllers/student-registry.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { createAcademicEnrollmentValidator } = require('../validators/academic-config.validators');
const {
  createStudentRegistrationValidator,
  deleteStudentValidator,
} = require('../validators/student-registry.validators');

const router = express.Router();

router.use('/reg-alumnos', requireAuth, requireRoles(['admin', 'secretaria']));

router.get('/reg-alumnos', studentRegistryController.showRegistry);
router.post('/reg-alumnos/alumnos', createStudentRegistrationValidator, studentRegistryController.createStudent);
router.post('/reg-alumnos/alumnos/:studentId/eliminar', deleteStudentValidator, studentRegistryController.deleteStudent);
router.post('/reg-alumnos/matriculas', createAcademicEnrollmentValidator, studentRegistryController.createEnrollment);

module.exports = router;
