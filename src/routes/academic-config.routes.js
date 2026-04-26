const express = require('express');

const academicConfigController = require('../controllers/academic-config.controller');
const academicConfigWizardController = require('../controllers/academic-config-wizard.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { requireAdmin } = require('../middleware/role.middleware');
const {
  createAcademicYearValidator,
  updateAcademicYearValidator,
  createAcademicStageValidator,
  updateAcademicStageValidator,
  deleteAcademicStageValidator,
  createAcademicLevelValidator,
  updateAcademicLevelValidator,
  deleteAcademicLevelValidator,
  createAcademicGroupValidator,
  updateAcademicGroupValidator,
  deleteAcademicGroupValidator,
  createAcademicSubjectValidator,
  updateAcademicSubjectValidator,
  deleteAcademicSubjectValidator,
  createAcademicSubjectOfferingValidator,
  updateAcademicSubjectOfferingValidator,
  deleteAcademicSubjectOfferingValidator,
  createAcademicGroupSubjectValidator,
  updateAcademicGroupSubjectValidator,
  deleteAcademicGroupSubjectValidator,
  createAcademicTeacherAssignmentValidator,
  updateAcademicTeacherAssignmentValidator,
  deleteAcademicTeacherAssignmentValidator,
  createAcademicTutorshipValidator,
  updateAcademicTutorshipValidator,
  deleteAcademicTutorshipValidator,
  createAcademicTimeSlotValidator,
  updateAcademicTimeSlotValidator,
  deleteAcademicTimeSlotValidator,
  createAcademicClassroomValidator,
  updateAcademicClassroomValidator,
  deleteAcademicClassroomValidator,
  createAcademicTimetableSessionValidator,
  upsertAcademicTimetableGridCellValidator,
  deleteAcademicTimetableGridCellValidator,
  autogenerateAcademicTimetableGroupValidator,
  recalculateAcademicConflictsValidator,
  updateAcademicConflictStatusValidator,
  recalculateAcademicChecklistValidator,
  draftAcademicYearValidator,
  publishAcademicYearValidator,
  closeAcademicYearValidator,
  deleteAcademicYearValidator,
} = require('../validators/academic-config.validators');

const router = express.Router();

router.use('/admin/config-academica', requireAuth, requireAdmin);

router.get('/admin/config-academica', academicConfigController.showConfigHome);
router.get('/admin/config-academica/wizard', academicConfigWizardController.showWizard);
router.post('/admin/config-academica/wizard/reset', academicConfigWizardController.resetWizard);
router.post('/admin/config-academica/wizard/finalizar', academicConfigWizardController.finalizeWizard);
router.post('/admin/config-academica/wizard/step/:stepKey', academicConfigWizardController.submitWizardStep);

router.get('/admin/config-academica/cursos', academicConfigController.listAcademicYears);
router.post('/admin/config-academica/cursos', createAcademicYearValidator, academicConfigController.createAcademicYear);
router.post('/admin/config-academica/cursos/:courseId', updateAcademicYearValidator, academicConfigController.updateAcademicYear);
router.post(
  '/admin/config-academica/cursos/:courseId/eliminar',
  deleteAcademicYearValidator,
  academicConfigController.deleteAcademicYear
);

router.get('/admin/config-academica/estructura', academicConfigController.showStructure);
router.post('/admin/config-academica/estructura/etapas', createAcademicStageValidator, academicConfigController.createStage);
router.post('/admin/config-academica/estructura/etapas/:stageId', updateAcademicStageValidator, academicConfigController.updateStage);
router.post(
  '/admin/config-academica/estructura/etapas/:stageId/eliminar',
  deleteAcademicStageValidator,
  academicConfigController.deleteStage
);
router.post('/admin/config-academica/estructura/niveles', createAcademicLevelValidator, academicConfigController.createLevel);
router.post('/admin/config-academica/estructura/niveles/:levelId', updateAcademicLevelValidator, academicConfigController.updateLevel);
router.post(
  '/admin/config-academica/estructura/niveles/:levelId/eliminar',
  deleteAcademicLevelValidator,
  academicConfigController.deleteLevel
);
router.post('/admin/config-academica/estructura/grupos', createAcademicGroupValidator, academicConfigController.createGroup);
router.post('/admin/config-academica/estructura/grupos/:groupId', updateAcademicGroupValidator, academicConfigController.updateGroup);
router.post(
  '/admin/config-academica/estructura/grupos/:groupId/eliminar',
  deleteAcademicGroupValidator,
  academicConfigController.deleteGroup
);

router.get('/admin/config-academica/asignaturas', academicConfigController.showSubjects);
router.post('/admin/config-academica/asignaturas', createAcademicSubjectValidator, academicConfigController.createSubject);
router.post('/admin/config-academica/asignaturas/:subjectId', updateAcademicSubjectValidator, academicConfigController.updateSubject);
router.post(
  '/admin/config-academica/asignaturas/:subjectId/eliminar',
  deleteAcademicSubjectValidator,
  academicConfigController.deleteSubject
);
router.post(
  '/admin/config-academica/asignaturas/ofertas',
  createAcademicSubjectOfferingValidator,
  academicConfigController.createSubjectOffering
);
router.post(
  '/admin/config-academica/asignaturas/ofertas/:offeringId',
  updateAcademicSubjectOfferingValidator,
  academicConfigController.updateSubjectOffering
);
router.post(
  '/admin/config-academica/asignaturas/ofertas/:offeringId/eliminar',
  deleteAcademicSubjectOfferingValidator,
  academicConfigController.deleteSubjectOffering
);

router.get('/admin/config-academica/docencia', academicConfigController.showTeaching);
router.post(
  '/admin/config-academica/docencia/grupo-asignaturas',
  createAcademicGroupSubjectValidator,
  academicConfigController.createGroupSubject
);
router.post(
  '/admin/config-academica/docencia/grupo-asignaturas/:groupSubjectId',
  updateAcademicGroupSubjectValidator,
  academicConfigController.updateGroupSubject
);
router.post(
  '/admin/config-academica/docencia/grupo-asignaturas/:groupSubjectId/eliminar',
  deleteAcademicGroupSubjectValidator,
  academicConfigController.deleteGroupSubject
);
router.post(
  '/admin/config-academica/docencia/asignaciones',
  createAcademicTeacherAssignmentValidator,
  academicConfigController.createTeacherAssignment
);
router.post(
  '/admin/config-academica/docencia/asignaciones/:teacherAssignmentId',
  updateAcademicTeacherAssignmentValidator,
  academicConfigController.updateTeacherAssignment
);
router.post(
  '/admin/config-academica/docencia/asignaciones/:teacherAssignmentId/eliminar',
  deleteAcademicTeacherAssignmentValidator,
  academicConfigController.deleteTeacherAssignment
);
router.post(
  '/admin/config-academica/docencia/tutorias',
  createAcademicTutorshipValidator,
  academicConfigController.createTutorship
);
router.post(
  '/admin/config-academica/docencia/tutorias/:tutorshipId',
  updateAcademicTutorshipValidator,
  academicConfigController.updateTutorship
);
router.post(
  '/admin/config-academica/docencia/tutorias/:tutorshipId/eliminar',
  deleteAcademicTutorshipValidator,
  academicConfigController.deleteTutorship
);

router.get('/admin/config-academica/horarios', academicConfigController.showTimetable);
router.post(
  '/admin/config-academica/horarios/franjas',
  createAcademicTimeSlotValidator,
  academicConfigController.createTimeSlot
);
router.post(
  '/admin/config-academica/horarios/franjas/:timeSlotId',
  updateAcademicTimeSlotValidator,
  academicConfigController.updateTimeSlot
);
router.post(
  '/admin/config-academica/horarios/franjas/:timeSlotId/eliminar',
  deleteAcademicTimeSlotValidator,
  academicConfigController.deleteTimeSlot
);
router.post(
  '/admin/config-academica/horarios/aulas',
  createAcademicClassroomValidator,
  academicConfigController.createClassroom
);
router.post(
  '/admin/config-academica/horarios/aulas/:classroomId',
  updateAcademicClassroomValidator,
  academicConfigController.updateClassroom
);
router.post(
  '/admin/config-academica/horarios/aulas/:classroomId/eliminar',
  deleteAcademicClassroomValidator,
  academicConfigController.deleteClassroom
);
router.post(
  '/admin/config-academica/horarios/sesiones',
  createAcademicTimetableSessionValidator,
  academicConfigController.createTimetableSession
);
router.post(
  '/admin/config-academica/horarios/sesiones/autogenerar',
  autogenerateAcademicTimetableGroupValidator,
  academicConfigController.autogenerateTimetableGroup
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
  '/admin/config-academica/cursos/:courseId/borrador',
  draftAcademicYearValidator,
  academicConfigController.draftAcademicYear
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
