const express = require('express');

const studentRegistryController = require('../controllers/student-registry.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireRoles } = require('../middleware/role.middleware');
const { createAcademicEnrollmentValidator } = require('../validators/academic-config.validators');
const {
  createStudentRegistrationValidator,
  updateStudentValidator,
  archiveStudentValidator,
  reactivateStudentValidator,
} = require('../validators/student-registry.validators');

const router = express.Router();

router.use('/reg-alumnos', requireAuth, requireRoles(['admin', 'secretaria']));

router.get('/reg-alumnos', studentRegistryController.showRegistry);
router.get('/reg-alumnos/exportar', studentRegistryController.exportRegistryCsv);
router.post('/reg-alumnos/alumnos', createStudentRegistrationValidator, studentRegistryController.createStudent);
router.get('/reg-alumnos/alumnos/:studentId', studentRegistryController.showStudent);
router.get('/reg-alumnos/alumnos/:studentId/imprimir', studentRegistryController.printStudent);
router.get('/reg-alumnos/alumnos/:studentId/editar', studentRegistryController.showEditStudent);
router.post('/reg-alumnos/alumnos/:studentId', updateStudentValidator, studentRegistryController.updateStudent);
router.post('/reg-alumnos/alumnos/:studentId/archivar', archiveStudentValidator, studentRegistryController.archiveStudent);
router.post('/reg-alumnos/alumnos/:studentId/reactivar', reactivateStudentValidator, studentRegistryController.reactivateStudent);
router.post('/reg-alumnos/matriculas', createAcademicEnrollmentValidator, studentRegistryController.createEnrollment);

module.exports = router;
