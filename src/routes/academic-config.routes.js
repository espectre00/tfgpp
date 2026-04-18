const express = require('express');

const academicConfigController = require('../controllers/academic-config.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/role.middleware');
const {
  createAcademicYearValidator,
  createAcademicStageValidator,
  createAcademicLevelValidator,
  createAcademicGroupValidator,
  createAcademicSubjectValidator,
  createAcademicSubjectOfferingValidator,
  createAcademicGroupSubjectValidator,
  createAcademicTeacherAssignmentValidator,
  createAcademicTutorshipValidator,
  createAcademicEnrollmentValidator,
} = require('../validators/academic-config.validators');

const router = express.Router();

router.use('/admin/config-academica', requireAuth, requireAdmin);

router.get('/admin/config-academica', (req, res) => res.redirect('/admin/config-academica/cursos'));

router.get('/admin/config-academica/cursos', academicConfigController.listAcademicYears);
router.post('/admin/config-academica/cursos', createAcademicYearValidator, academicConfigController.createAcademicYear);

router.get('/admin/config-academica/estructura', academicConfigController.showStructure);
router.post('/admin/config-academica/estructura/etapas', createAcademicStageValidator, academicConfigController.createStage);
router.post('/admin/config-academica/estructura/niveles', createAcademicLevelValidator, academicConfigController.createLevel);
router.post('/admin/config-academica/estructura/grupos', createAcademicGroupValidator, academicConfigController.createGroup);

router.get('/admin/config-academica/asignaturas', academicConfigController.showSubjects);
router.post('/admin/config-academica/asignaturas', createAcademicSubjectValidator, academicConfigController.createSubject);
router.post(
  '/admin/config-academica/asignaturas/ofertas',
  createAcademicSubjectOfferingValidator,
  academicConfigController.createSubjectOffering
);

router.get('/admin/config-academica/docencia', academicConfigController.showTeaching);
router.post(
  '/admin/config-academica/docencia/grupo-asignaturas',
  createAcademicGroupSubjectValidator,
  academicConfigController.createGroupSubject
);
router.post(
  '/admin/config-academica/docencia/asignaciones',
  createAcademicTeacherAssignmentValidator,
  academicConfigController.createTeacherAssignment
);
router.post(
  '/admin/config-academica/docencia/tutorias',
  createAcademicTutorshipValidator,
  academicConfigController.createTutorship
);

router.get('/admin/config-academica/matriculas', academicConfigController.showEnrollments);
router.post(
  '/admin/config-academica/matriculas',
  createAcademicEnrollmentValidator,
  academicConfigController.createEnrollment
);

module.exports = router;
