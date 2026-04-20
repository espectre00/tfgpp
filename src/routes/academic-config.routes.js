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
  createAcademicTimeSlotValidator,
  upsertAcademicSchoolDayValidator,
  createAcademicClassroomValidator,
  createAcademicTimetableSessionValidator,
  upsertAcademicTimetableGridCellValidator,
  deleteAcademicTimetableGridCellValidator,
  recalculateAcademicConflictsValidator,
  updateAcademicConflictStatusValidator,
  recalculateAcademicChecklistValidator,
  publishAcademicYearValidator,
  closeAcademicYearValidator,
  deleteAcademicYearValidator,
} = require('../validators/academic-config.validators');

const router = express.Router();

router.use('/admin/config-academica', requireAuth, requireAdmin);

router.get('/admin/config-academica', academicConfigController.showConfigHome);

router.get('/admin/config-academica/cursos', academicConfigController.listAcademicYears);
router.post('/admin/config-academica/cursos', createAcademicYearValidator, academicConfigController.createAcademicYear);
router.post(
  '/admin/config-academica/cursos/:courseId/eliminar',
  deleteAcademicYearValidator,
  academicConfigController.deleteAcademicYear
);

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

router.get('/admin/config-academica/horarios', academicConfigController.showTimetable);
router.post(
  '/admin/config-academica/horarios/franjas',
  createAcademicTimeSlotValidator,
  academicConfigController.createTimeSlot
);
router.post(
  '/admin/config-academica/horarios/dias',
  upsertAcademicSchoolDayValidator,
  academicConfigController.upsertSchoolDay
);
router.post(
  '/admin/config-academica/horarios/aulas',
  createAcademicClassroomValidator,
  academicConfigController.createClassroom
);
router.post(
  '/admin/config-academica/horarios/sesiones',
  createAcademicTimetableSessionValidator,
  academicConfigController.createTimetableSession
);
router.post(
  '/admin/config-academica/horarios/sesiones/celda',
  upsertAcademicTimetableGridCellValidator,
  academicConfigController.upsertTimetableGridCell
);
router.post(
  '/admin/config-academica/horarios/sesiones/celda/eliminar',
  deleteAcademicTimetableGridCellValidator,
  academicConfigController.deleteTimetableGridCell
);

router.get('/admin/config-academica/conflictos', academicConfigController.showConflicts);
router.post(
  '/admin/config-academica/conflictos/recalcular',
  recalculateAcademicConflictsValidator,
  academicConfigController.recalculateConflicts
);
router.post(
  '/admin/config-academica/conflictos/estado',
  updateAcademicConflictStatusValidator,
  academicConfigController.updateConflictStatus
);

router.get('/admin/config-academica/checklist', academicConfigController.showChecklist);
router.post(
  '/admin/config-academica/checklist/recalcular',
  recalculateAcademicChecklistValidator,
  academicConfigController.recalculateChecklist
);
router.post(
  '/admin/config-academica/cursos/:courseId/publicar',
  publishAcademicYearValidator,
  academicConfigController.publishAcademicYear
);
router.post(
  '/admin/config-academica/cursos/:courseId/cerrar',
  closeAcademicYearValidator,
  academicConfigController.closeAcademicYear
);

router.get('/admin/config-academica/auditoria', academicConfigController.showAudit);

module.exports = router;
