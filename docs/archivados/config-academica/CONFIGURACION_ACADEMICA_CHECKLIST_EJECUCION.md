# Configuración Académica - Checklist de Ejecución Técnica

Documento operativo para implementar el módulo sprint a sprint con tareas verificables.

## Estado de avance verificado (2026-04-18)

- Sprint 1: completado y operativo en panel admin.
- Sprint 2: completado y operativo en panel admin.
- Evidencias técnicas y validaciones: ver `CONFIGURACION_ACADEMICA_EVIDENCIAS_SPRINT_2.md`.
- Nota: este checklist se mantiene como guía base de alcance; los endpoints reales implementados usan la ruta unificada `/admin/config-academica/*`.

## Convenciones de seguimiento

- Estado de tarea: `[ ]` pendiente, `[-]` en progreso, `[x]` completada.
- Cada sprint termina con demo funcional.
- No avanzar al siguiente sprint sin cerrar dependencias críticas.

---

## Sprint 1 - Base estructural

### Objetivo

Crear el núcleo estructural del curso académico para habilitar el resto de módulos.

### Checklist de base de datos

- [ ] Migración `academic_years`
- [ ] Migración `education_stages`
- [ ] Migración `grade_levels`
- [ ] Migración `academic_groups`
- [ ] Migración `subjects`
- [ ] Migración `year_subject_offerings`
- [ ] Índices por `academic_year_id`, `stage_id`, `grade_level_id`
- [ ] Constraints de unicidad (curso, códigos, ofertas)

### Checklist backend (Express)

- [ ] Rutas de cursos
- [ ] Rutas de etapas/niveles/grupos
- [ ] Rutas de asignaturas/oferta
- [ ] Controladores:
  - [ ] `AcademicYearAdminController`
  - [ ] `AcademicStructureAdminController`
  - [ ] `SubjectCatalogAdminController`
- [ ] Servicios:
  - [ ] `academicYearService`
  - [ ] `academicStructureService`
  - [ ] `subjectOfferingService`
- [ ] Validaciones server-side (fechas, FK, duplicados)

### Checklist frontend (EJS)

- [ ] Pantalla `Curso escolar`
- [ ] Pantalla `Estructura`
- [ ] Pantalla `Asignaturas`
- [ ] Filtros por curso/etapa/nivel
- [ ] Mensajes de éxito/error reutilizables

### Endpoints mínimos

- [ ] `GET /admin/config-academica/cursos`
- [ ] `POST /admin/config-academica/cursos`
- [ ] `GET /admin/config-academica/etapas?courseId=`
- [ ] `POST /admin/config-academica/etapas`
- [ ] `GET /admin/config-academica/niveles?courseId=&stageId=`
- [ ] `POST /admin/config-academica/niveles`
- [ ] `GET /admin/config-academica/grupos?courseId=&levelId=`
- [ ] `POST /admin/config-academica/grupos`
- [ ] `GET /admin/config-academica/asignaturas`
- [ ] `POST /admin/config-academica/asignaturas`
- [ ] `POST /admin/config-academica/ofertas-asignatura`

### Seeds y pruebas

- [ ] Seed: 1 curso, 2 etapas, 4 niveles, 8 grupos, 12 asignaturas
- [ ] Prueba: no permite grupo sin nivel
- [ ] Prueba: no permite oferta duplicada por nivel/curso

### Demo sprint 1

- [ ] Crear curso y estructura completa desde panel

### Dependencias bloqueantes

- No iniciar Sprint 2 sin `group`, `subject` y `year_subject_offerings` estables.

---

## Sprint 2 - Asignaciones académicas

### Objetivo

Unir estructura con personas para dejar cobertura docente y matrícula base.

### Checklist de base de datos

- [ ] Migración `group_subjects`
- [ ] Migración `teaching_assignments`
- [ ] Migración `group_tutorships`
- [ ] Migración `student_enrollments`
- [ ] (Opcional) `student_optative_enrollments`
- [ ] Unicidad `group + subject + course`
- [ ] Unicidad tutor activo por grupo
- [ ] Unicidad matrícula activa por alumno/curso

### Checklist backend

- [ ] Rutas de grupo-asignaturas
- [ ] Rutas de asignaciones docentes
- [ ] Rutas de tutorías
- [ ] Rutas de matrículas
- [ ] Controladores:
  - [ ] `GroupSubjectAdminController`
  - [ ] `TeachingAssignmentAdminController`
  - [ ] `TutorshipAdminController`
  - [ ] `EnrollmentAdminController`
- [ ] Servicios:
  - [ ] `groupSubjectService`
  - [ ] `teachingAssignmentService`
  - [ ] `tutorshipService`
  - [ ] `enrollmentService`
- [ ] Reglas de negocio en servidor:
  - [ ] sin duplicado grupo-asignatura
- [ ] docente obligatorio para asignación
- [ ] una matrícula activa por alumno/curso

### Checklist frontend

- [ ] Pantalla `Grupo-Asignaturas`
- [ ] Pantalla `Asignaciones docentes`
- [ ] Pantalla `Tutorías`
- [ ] Pantalla `Matrículas` con listado de no asignados

### Endpoints mínimos

- [ ] `GET /admin/config-academica/grupo-asignaturas?courseId=&groupId=`
- [ ] `POST /admin/config-academica/grupo-asignaturas`
- [ ] `GET /admin/config-academica/asignaciones-docentes?courseId=`
- [ ] `POST /admin/config-academica/asignaciones-docentes`
- [ ] `PATCH /admin/config-academica/asignaciones-docentes/:id`
- [ ] `POST /admin/config-academica/tutorias`
- [ ] `GET /admin/config-academica/matriculas?courseId=&groupId=`
- [ ] `POST /admin/config-academica/matriculas`

### Seeds y pruebas

- [ ] Seed: 12-16 profesores
- [ ] Seed: 80-120 alumnos
- [ ] Prueba: grupos con materias sin docente (panel de pendientes)
- [ ] Prueba: alumno no puede tener dos grupos activos en el mismo curso

### Demo sprint 2

- [ ] Mostrar cobertura docente de un grupo completo
- [ ] Mostrar tutor asignado y alumnos matriculados

### Dependencias bloqueantes

- No iniciar Sprint 3 sin `teaching_assignments` operativas.

---

## Sprint 3 - Horarios y conflictos bloqueantes

### Objetivo

Construir horario operativo y validador de conflictos criticos.

### Checklist de base de datos

- [ ] Migración `time_slots`
- [ ] Migración `school_days`
- [ ] Migración `classrooms`
- [ ] Migración `timetable_sessions`
- [ ] Migración `planning_conflicts`
- [ ] Índices de rendimiento por curso/día/franja

### Checklist backend

- [ ] Rutas de franjas y días lectivos
- [ ] Rutas de aulas
- [ ] Rutas CRUD de sesiones
- [ ] Ruta de validación global de horario
- [ ] Rutas de listado de conflictos
- [ ] Controladores:
  - [ ] `TimeSlotAdminController`
  - [ ] `ClassroomAdminController`
  - [ ] `TimetableAdminController`
  - [ ] `ConflictAdminController`
- [ ] Servicios:
  - [ ] `timeSlotService`
  - [ ] `classroomService`
  - [ ] `timetableService`
  - [ ] `conflictDetectionService`

### Validaciones bloqueantes (obligatorias)

- [ ] Profesor solapado
- [ ] Grupo solapado
- [ ] Aula solapada
- [ ] Sesión sin aula
- [ ] Sesión sin asignación docente

### Checklist frontend

- [ ] Pantalla `Franjas y días lectivos`
- [ ] Pantalla `Aulas`
- [ ] Pantalla `Planificador horario`
- [ ] Vistas de horario por grupo/profesor/aula
- [ ] Pantalla `Conflictos` con filtros por gravedad

### Endpoints mínimos

- [ ] `GET /admin/config-academica/franjas?courseId=`
- [ ] `POST /admin/config-academica/franjas`
- [ ] `GET /admin/config-academica/dias-lectivos?courseId=`
- [ ] `POST /admin/config-academica/dias-lectivos`
- [ ] `GET /admin/config-academica/aulas`
- [ ] `POST /admin/config-academica/aulas`
- [ ] `GET /admin/config-academica/horarios/sesiones?courseId=&view=group|teacher|room&id=`
- [ ] `POST /admin/config-academica/horarios/sesiones`
- [ ] `PATCH /admin/config-academica/horarios/sesiones/:id`
- [ ] `DELETE /admin/config-academica/horarios/sesiones/:id`
- [ ] `POST /admin/config-academica/horarios/validar`
- [ ] `GET /admin/config-academica/conflictos?courseId=&severity=`

### Seeds y pruebas

- [ ] Seed: 5 días, 6-7 franjas, 15 aulas
- [ ] Seed: 150 sesiones
- [ ] Crear 10 conflictos intencionados
- [ ] Revalidar tras corregir conflictos

### Demo sprint 3

- [ ] Alta de sesión en horario
- [ ] Detección de solape en conflicto
- [ ] Corrección y revalidación

### Dependencias bloqueantes

- No iniciar Sprint 4 sin bandeja de conflictos funcional.

---

## Sprint 4 - Checklist, publicación y cierre

### Objetivo

Completar el flujo de negocio: revisar, publicar, cerrar y registrar acciones críticas.

### Checklist de base de datos

- [ ] Migración `configuration_checkpoints`
- [ ] Migración `audit_log`
- [ ] (Recomendable) `academic_year_status_history`

### Checklist backend

- [ ] Ruta de checklist y recalculo
- [ ] Ruta de publicar curso
- [ ] Ruta de cerrar curso
- [ ] Ruta de auditoría
- [ ] Controladores:
  - [ ] `CoursePublicationAdminController`
  - [ ] `ChecklistAdminController`
  - [ ] `AuditAdminController`
- [ ] Servicios:
  - [ ] `checklistService`
  - [ ] `publishService`
  - [ ] `auditService`

### Validaciones de publicación

- [ ] No publicar si hay conflictos bloqueantes abiertos
- [ ] Estado de curso debe ser `draft` o `in_review`
- [ ] Guardar `published_at` al publicar
- [ ] Bloquear cambios estructurales en estado `closed`

### Checklist frontend

- [ ] Pantalla `Checklist final`
- [ ] Pantalla `Publicación`
- [ ] Pantalla `Auditoría`
- [ ] Mensajería clara de bloqueo por conflictos

### Endpoints mínimos

- [ ] `GET /admin/config-academica/checklist?courseId=`
- [ ] `POST /admin/config-academica/checklist/recalcular`
- [ ] `POST /admin/config-academica/cursos/:courseId/publicar`
- [ ] `POST /admin/config-academica/cursos/:courseId/cerrar`
- [ ] `GET /admin/config-academica/auditoria?courseId=`

### Seeds y pruebas

- [ ] Curso con conflictos abiertos no publicable
- [ ] Curso sin conflictos publicable
- [ ] Curso cerrado en solo lectura

### Demo sprint 4

- [ ] Ejecutar checklist
- [ ] Corregir error bloqueante
- [ ] Publicar curso y mostrar estado final

### Dependencias bloqueantes

- Requiere Sprint 3 estable (conflictos y validación global).

---

## Priorización final del TFG

### Imprescindible

- Sprints 1 a 4 completos en versión base
- Conflictos bloqueantes reales
- Flujo de publicación controlado

### Recomendable

- Clonación simple de curso
- Auditoría con filtros
- Vistas de horario más pulidas

### Opcional si da tiempo

- Importación CSV
- Optativas avanzadas
- Reglas pedagógicas de optimización

---

## Riesgos técnicos y mitigación rápida

- Integridad de datos cruzados
  - Mitigar con FK + constraints + transacciones.
- Rendimiento de validación de horarios
  - Mitigar con índices y validación incremental.
- Complejidad de UX en panel admin
  - Mitigar con navegacion por fases y bandejas de pendientes.
- Desviación de alcance del TFG
  - Mitigar congelando MVP y moviendo extras a backlog futuro.

---

## Decisión de simplificación (recomendada)

Mantener horario manual asistido con detección de conflictos.
Es más realista para TFG y defendible técnicamente que intentar un generador automático completo.
