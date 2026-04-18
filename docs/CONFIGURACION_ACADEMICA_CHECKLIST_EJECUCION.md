# Configuracion Academica - Checklist de Ejecucion Tecnica

Documento operativo para implementar el modulo sprint a sprint con tareas verificables.

## Estado de avance verificado (2026-04-18)

- Sprint 1: completado y operativo en panel admin.
- Sprint 2: completado y operativo en panel admin.
- Evidencias tecnicas y validaciones: ver `docs/CONFIGURACION_ACADEMICA_EVIDENCIAS_SPRINT_2.md`.
- Nota: este checklist se mantiene como guia base de alcance; los endpoints reales implementados usan la ruta unificada `/admin/config-academica/*`.

## Convenciones de seguimiento

- Estado de tarea: `[ ]` pendiente, `[-]` en progreso, `[x]` completada.
- Cada sprint termina con demo funcional.
- No avanzar al siguiente sprint sin cerrar dependencias criticas.

---

## Sprint 1 - Base estructural

### Objetivo

Crear el nucleo estructural del curso academico para habilitar el resto de modulos.

### Checklist de base de datos

- [ ] Migracion `academic_years`
- [ ] Migracion `education_stages`
- [ ] Migracion `grade_levels`
- [ ] Migracion `academic_groups`
- [ ] Migracion `subjects`
- [ ] Migracion `year_subject_offerings`
- [ ] Indices por `academic_year_id`, `stage_id`, `grade_level_id`
- [ ] Constraints de unicidad (curso, codigos, ofertas)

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
- [ ] Mensajes de exito/error reutilizables

### Endpoints minimos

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

## Sprint 2 - Asignaciones academicas

### Objetivo

Unir estructura con personas para dejar cobertura docente y matricula base.

### Checklist de base de datos

- [ ] Migracion `group_subjects`
- [ ] Migracion `teaching_assignments`
- [ ] Migracion `group_tutorships`
- [ ] Migracion `student_enrollments`
- [ ] (Opcional) `student_optative_enrollments`
- [ ] Unicidad `group + subject + course`
- [ ] Unicidad tutor activo por grupo
- [ ] Unicidad matricula activa por alumno/curso

### Checklist backend

- [ ] Rutas de grupo-asignaturas
- [ ] Rutas de asignaciones docentes
- [ ] Rutas de tutorias
- [ ] Rutas de matriculas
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
  - [ ] docente obligatorio para asignacion
  - [ ] una matricula activa por alumno/curso

### Checklist frontend

- [ ] Pantalla `Grupo-Asignaturas`
- [ ] Pantalla `Asignaciones docentes`
- [ ] Pantalla `Tutorias`
- [ ] Pantalla `Matriculas` con listado de no asignados

### Endpoints minimos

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

- [ ] Migracion `time_slots`
- [ ] Migracion `school_days`
- [ ] Migracion `classrooms`
- [ ] Migracion `timetable_sessions`
- [ ] Migracion `planning_conflicts`
- [ ] Indices de rendimiento por curso/dia/franja

### Checklist backend

- [ ] Rutas de franjas y dias lectivos
- [ ] Rutas de aulas
- [ ] Rutas CRUD de sesiones
- [ ] Ruta de validacion global de horario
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
- [ ] Sesion sin aula
- [ ] Sesion sin asignacion docente

### Checklist frontend

- [ ] Pantalla `Franjas y dias lectivos`
- [ ] Pantalla `Aulas`
- [ ] Pantalla `Planificador horario`
- [ ] Vistas de horario por grupo/profesor/aula
- [ ] Pantalla `Conflictos` con filtros por gravedad

### Endpoints minimos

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

- [ ] Seed: 5 dias, 6-7 franjas, 15 aulas
- [ ] Seed: 150 sesiones
- [ ] Crear 10 conflictos intencionados
- [ ] Revalidar tras corregir conflictos

### Demo sprint 3

- [ ] Alta de sesion en horario
- [ ] Deteccion de solape en conflicto
- [ ] Correccion y revalidacion

### Dependencias bloqueantes

- No iniciar Sprint 4 sin bandeja de conflictos funcional.

---

## Sprint 4 - Checklist, publicacion y cierre

### Objetivo

Completar el flujo de negocio: revisar, publicar, cerrar y registrar acciones criticas.

### Checklist de base de datos

- [ ] Migracion `configuration_checkpoints`
- [ ] Migracion `audit_log`
- [ ] (Recomendable) `academic_year_status_history`

### Checklist backend

- [ ] Ruta de checklist y recalculo
- [ ] Ruta de publicar curso
- [ ] Ruta de cerrar curso
- [ ] Ruta de auditoria
- [ ] Controladores:
  - [ ] `CoursePublicationAdminController`
  - [ ] `ChecklistAdminController`
  - [ ] `AuditAdminController`
- [ ] Servicios:
  - [ ] `checklistService`
  - [ ] `publishService`
  - [ ] `auditService`

### Validaciones de publicacion

- [ ] No publicar si hay conflictos bloqueantes abiertos
- [ ] Estado de curso debe ser `draft` o `in_review`
- [ ] Guardar `published_at` al publicar
- [ ] Bloquear cambios estructurales en estado `closed`

### Checklist frontend

- [ ] Pantalla `Checklist final`
- [ ] Pantalla `Publicacion`
- [ ] Pantalla `Auditoria`
- [ ] Mensajeria clara de bloqueo por conflictos

### Endpoints minimos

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

- Requiere Sprint 3 estable (conflictos y validacion global).

---

## Priorizacion final del TFG

### Imprescindible

- Sprints 1 a 4 completos en version base
- Conflictos bloqueantes reales
- Flujo de publicacion controlado

### Recomendable

- Clonacion simple de curso
- Auditoria con filtros
- Vistas de horario mas pulidas

### Opcional si da tiempo

- Importacion CSV
- Optativas avanzadas
- Reglas pedagogicas de optimizacion

---

## Riesgos tecnicos y mitigacion rapida

- Integridad de datos cruzados
  - Mitigar con FK + constraints + transacciones.
- Rendimiento de validacion de horarios
  - Mitigar con indices y validacion incremental.
- Complejidad de UX en panel admin
  - Mitigar con navegacion por fases y bandejas de pendientes.
- Desviacion de alcance del TFG
  - Mitigar congelando MVP y moviendo extras a backlog futuro.

---

## Decision de simplificacion (recomendada)

Mantener horario manual asistido con deteccion de conflictos.
Es mas realista para TFG y defendible tecnicamente que intentar un generador automatico completo.
