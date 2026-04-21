# Roadmap por Sprints - Modulo de Configuracion Academica

## A. Vision general del roadmap

- Roadmap en 4 sprints incrementales, pensado para que cada sprint deje una parte usable del modulo.
- Estrategia: primero estructura y datos maestros, luego asignaciones, despues horarios + conflictos, y finalmente publicacion/cierre.
- Duracion sugerida: 4 sprints de 1-2 semanas (segun carga del TFG).
- Resultado esperado: modulo de configuracion academica completo y defendible, sin sobreingenieria.

---

## B. Orden recomendado de implementacion

1. Crear base del curso y estructura academica (curso, etapas, niveles, grupos, materias).
2. Conectar personas y docencia (grupo-materia-profesor, tutorias, matricula base).
3. Construir horario operativo (aulas, franjas, sesiones) y validador de conflictos bloqueantes.
4. Cerrar flujo de negocio (checklist, publicacion, bloqueo de edicion, auditoria basica).

Dependencias clave:

- No hay asignaciones docentes sin `group_subjects`.
- No hay sesiones de horario sin `teaching_assignments` + `time_slots` + `classrooms`.
- No hay publicacion sin validador de conflictos y checklist.

Orden de dependencia real:

`Curso -> Estructura -> GrupoAsignatura -> AsignacionDocente -> Horario -> Validacion -> Publicacion`

Priorizacion global:

- Imprescindible: Sprints 1-4 base.
- Recomendable: clonacion e importacion simple.
- Opcional: optimizacion automatica de horarios.

---

## C. Sprint 1

### objetivo

- Levantar el esqueleto academico del curso.
- Al final del sprint: se puede crear un curso y su estructura (etapas, niveles, grupos, materias) desde panel admin.

### historias de usuario

1. Como administrador, quiero crear un curso escolar en estado borrador.
2. Como administrador, quiero definir etapas y niveles para ese curso.
3. Como administrador, quiero crear grupos y asociarlos a un nivel.
4. Como administrador, quiero registrar asignaturas y ofertarlas por nivel.

### criterios de aceptacion

- HU1: al crear curso con fechas validas, queda guardado con estado `draft`.
- HU1: no permite crear dos cursos con el mismo nombre exacto.
- HU2: un nivel no puede existir sin etapa padre.
- HU3: un grupo debe pertenecer a un unico nivel y curso.
- HU3: el listado de grupos filtra por curso y nivel.
- HU4: una asignatura ofertada a nivel no puede duplicarse para el mismo curso/nivel.

### tablas/migraciones

- `academic_years`
- `education_stages`
- `grade_levels`
- `academic_groups`
- `subjects`
- `year_subject_offerings`
- Indices: por `academic_year_id`, `stage_id`, `grade_level_id`.

Seeds recomendados:

- 1 curso borrador.
- 2 etapas, 4 niveles.
- 8 grupos.
- 12-15 asignaturas base.

### endpoints

- `GET /admin/config-academica/cursos`
- `POST /admin/config-academica/cursos`
- `GET /admin/config-academica/cursos/:courseId`
- `GET /admin/config-academica/etapas?courseId=`
- `POST /admin/config-academica/etapas`
- `GET /admin/config-academica/niveles?courseId=&stageId=`
- `POST /admin/config-academica/niveles`
- `GET /admin/config-academica/grupos?courseId=&levelId=`
- `POST /admin/config-academica/grupos`
- `GET /admin/config-academica/asignaturas`
- `POST /admin/config-academica/asignaturas`
- `POST /admin/config-academica/ofertas-asignatura`

### controladores/servicios

Controladores:

- `AcademicYearAdminController`
- `AcademicStructureAdminController`
- `SubjectCatalogAdminController`

Servicios:

- `academicYearService`
- `academicStructureService`
- `subjectOfferingService`

Validaciones clave:

- fechas de curso
- unicidad de nombre/codigo
- claves foraneas de estructura

### pantallas

- `Curso escolar` (lista + alta + detalle)
- `Estructura` (etapas/niveles/grupos)
- `Asignaturas` (catalogo + oferta por nivel)

### dependencias entre tareas

- Bloqueo: no crear grupos hasta tener niveles.
- Bloqueo: no ofertar asignaturas por nivel hasta tener niveles y asignaturas dadas de alta.

### priorizacion realista

- Imprescindible: curso, estructura, asignaturas y oferta.
- Recomendable: filtros y busqueda en tablas.
- Opcional: clonacion desde curso anterior (pasar a Sprint 4/5).

### demo visible

- Crear curso `2026/2027`, 2 etapas, 4 niveles, 8 grupos y oferta de asignaturas por nivel.
- Mostrar que el panel navega y persiste toda la estructura.

---

## D. Sprint 2

### objetivo

- Conectar la estructura con personas y docencia.
- Al final: cada grupo puede tener materias y profesores asignados; alumnos en grupo base.

### historias de usuario

1. Como administrador, quiero asignar materias a cada grupo.
2. Como administrador, quiero asignar un profesor a cada grupo-materia.
3. Como administrador, quiero definir tutor por grupo.
4. Como administrador, quiero matricular alumnos a su grupo base.

### criterios de aceptacion

- HU1: no permite duplicar `grupo + asignatura` en el mismo curso.
- HU2: toda asignacion docente requiere un `grupo-asignatura` existente.
- HU2: una asignacion puede marcar profesor principal (`main`).
- HU3: cada grupo tiene maximo un tutor activo.
- HU4: un alumno solo puede tener una matricula activa de grupo base por curso.
- HU4: el sistema muestra alumnos sin grupo para corregir.

### tablas/migraciones

- `group_subjects`
- `teaching_assignments`
- `group_tutorships`
- `student_enrollments`
- (opcional) `student_optative_enrollments`

Relaciones clave:

- `group_subjects -> academic_groups + subjects`
- `teaching_assignments -> group_subjects + users(teacher)`
- `student_enrollments -> students + academic_groups + academic_years`

Seeds recomendados:

- 12-16 profesores.
- 80-120 alumnos.
- asignaciones incompletas para probar panel de pendientes.

### endpoints

- `GET /admin/config-academica/grupo-asignaturas?courseId=&groupId=`
- `POST /admin/config-academica/grupo-asignaturas`
- `GET /admin/config-academica/asignaciones-docentes?courseId=`
- `POST /admin/config-academica/asignaciones-docentes`
- `PATCH /admin/config-academica/asignaciones-docentes/:id`
- `POST /admin/config-academica/tutorias`
- `GET /admin/config-academica/matriculas?courseId=&groupId=`
- `POST /admin/config-academica/matriculas`

### controladores/servicios

Controladores:

- `GroupSubjectAdminController`
- `TeachingAssignmentAdminController`
- `TutorshipAdminController`
- `EnrollmentAdminController`

Servicios:

- `groupSubjectService`
- `teachingAssignmentService`
- `tutorshipService`
- `enrollmentService`

Validaciones clave:

- duplicados de grupo-asignatura
- profesor inexistente o no activo
- tutor duplicado activo
- matricula multiple por curso

### pantallas

- `Grupo-Asignaturas` (por grupo)
- `Asignaciones docentes` (matriz grupo/materia/profesor)
- `Tutorias`
- `Matriculas` (con bandeja de no asignados)

### dependencias entre tareas

- Bloqueo: no hay asignacion docente sin `group_subjects`.
- Bloqueo: no hay matricula sin grupos creados en Sprint 1.

### priorizacion realista

- Imprescindible: grupo-asignaturas + asignacion docente + tutoria basica.
- Recomendable: matricula base de alumnos.
- Opcional: optativas en este sprint (si complica, mover a futuro).

### demo visible

- Mostrar un grupo con sus materias, docente por materia y tutor asignado.
- Mostrar panel de cobertura: materias sin docente.

---

## E. Sprint 3

### objetivo

- Implementar planificacion horaria operativa + conflictos bloqueantes.
- Al final: se pueden crear sesiones y detectar solapes criticos.

### historias de usuario

1. Como administrador, quiero definir franjas y dias lectivos del curso.
2. Como administrador, quiero gestionar aulas para asignarlas a sesiones.
3. Como administrador, quiero crear sesiones de horario por grupo.
4. Como administrador, quiero ver horario por grupo, profesor y aula.
5. Como administrador, quiero validar conflictos antes de publicar.

### criterios de aceptacion

- HU1: no permite franja con hora fin <= hora inicio.
- HU3: cada sesion guarda `dia + franja + grupo + asignacion docente + aula`.
- HU3/HU5: al guardar sesion, detecta (o marca para validacion) solape de:
  - profesor
  - grupo
  - aula
- HU4: vistas por grupo/profesor/aula muestran exactamente las sesiones esperadas.
- HU5: existe endpoint de validacion global por curso que devuelve lista de conflictos.

### tablas/migraciones

- `time_slots`
- `school_days`
- `classrooms`
- `timetable_sessions`
- `planning_conflicts`

Indices criticos:

- `academic_year_id, weekday, time_slot_id`
- `teacher_user_id` (via join de asignacion)
- `group_id`
- `classroom_id`

Seeds recomendados:

- 5 dias lectivos.
- 6-7 franjas.
- 15 aulas.
- 150 sesiones de prueba + 10 conflictos intencionados.

### endpoints

- `GET /admin/config-academica/franjas?courseId=`
- `POST /admin/config-academica/franjas`
- `GET /admin/config-academica/dias-lectivos?courseId=`
- `POST /admin/config-academica/dias-lectivos`
- `GET /admin/config-academica/aulas`
- `POST /admin/config-academica/aulas`
- `GET /admin/config-academica/horarios/sesiones?courseId=&view=group|teacher|room&id=`
- `POST /admin/config-academica/horarios/sesiones`
- `PATCH /admin/config-academica/horarios/sesiones/:id`
- `DELETE /admin/config-academica/horarios/sesiones/:id`
- `POST /admin/config-academica/horarios/validar`
- `GET /admin/config-academica/conflictos?courseId=&severity=`

### controladores/servicios

Controladores:

- `TimeSlotAdminController`
- `ClassroomAdminController`
- `TimetableAdminController`
- `ConflictAdminController`

Servicios:

- `timeSlotService`
- `classroomService`
- `timetableService`
- `conflictDetectionService`

Validaciones clave:

- unicidad por slot/dia en sesion
- existencia de asignacion docente
- referencias validas de aula/grupo

### pantallas

- `Franjas y dias lectivos`
- `Aulas`
- `Planificador horario`
- `Conflictos`

### dependencias entre tareas

- Bloqueo: no crear sesiones si no existen `teaching_assignments`.
- Bloqueo: no validar conflictos sin sesiones creadas.

### priorizacion realista

- Imprescindible: sesiones + validador de conflictos bloqueantes.
- Recomendable: vistas multiples (grupo/profesor/aula).
- Opcional: drag&drop sofisticado (puede quedarse en formulario tradicional).

### demo visible

- Crear/modificar sesion en horario.
- Ejecutar validacion y enseñar 2-3 conflictos reales.
- Corregir conflicto y revalidar.

---

## F. Sprint 4

### objetivo

- Cerrar flujo de publicacion del curso y robustecer el modulo.
- Al final: puedes pasar de `draft` a `published` con checklist y bloqueo de errores.

### historias de usuario

1. Como administrador, quiero ver checklist final de coherencia por bloques.
2. Como administrador, quiero publicar el curso solo si no hay conflictos bloqueantes.
3. Como administrador, quiero cerrar el curso para dejarlo en solo lectura.
4. Como administrador/jefe estudios, quiero trazabilidad basica de acciones criticas.

### criterios de aceptacion

- HU1: checklist muestra estado por bloque (estructura, asignaciones, horario, conflictos).
- HU2: publicar falla si hay conflictos `error` abiertos.
- HU2: publicar cambia estado a `published` y guarda `published_at`.
- HU3: en `closed` no se permiten altas/ediciones estructurales.
- HU4: acciones criticas (publicar, cerrar, reasignar masivo) quedan en `audit_log`.

### tablas/migraciones

- `configuration_checkpoints`
- `audit_log`
- (recomendable) `academic_year_status_history`
- (opcional) `cloning_jobs` si implementas clonacion.

Seeds recomendados:

- conflictos de distintas severidades
- cursos en distintos estados para test UI/roles

### endpoints

- `GET /admin/config-academica/checklist?courseId=`
- `POST /admin/config-academica/checklist/recalcular`
- `POST /admin/config-academica/cursos/:courseId/publicar`
- `POST /admin/config-academica/cursos/:courseId/cerrar`
- `GET /admin/config-academica/auditoria?courseId=`
- (recomendable) `POST /admin/config-academica/cursos/:courseId/clonar`

### controladores/servicios

Controladores:

- `CoursePublicationAdminController`
- `ChecklistAdminController`
- `AuditAdminController`

Servicios:

- `checklistService`
- `publishService`
- `auditService`
- (recomendable) `courseCloneService`

Validaciones clave:

- transicion de estados valida
- permisos por rol para publicar/cerrar
- conflictos bloqueantes = 0 para publicar

### pantallas

- `Revision final / Checklist`
- `Publicacion del curso`
- `Auditoria`
- (recomendable) `Clonacion de curso`

### dependencias entre tareas

- Bloqueo: no publicar sin motor de conflictos activo (Sprint 3).
- Bloqueo: no checklist final sin datos de estructura+docencia+horario.

### priorizacion realista

- Imprescindible: checklist + publicar + bloqueo por conflictos.
- Recomendable: auditoria y cierre de curso.
- Opcional: clonacion automatizada completa en este sprint.

### demo visible

- Ejecutar checklist, resolver un error, publicar curso y mostrar estado final.
- Enseñar que edicion queda restringida tras publicar/cerrar.

---

## G. Funcionalidades opcionales/futuras

- Importacion CSV (profesores/alumnos/grupos/asignaciones) con prevalidacion por fila.
- Optativas avanzadas con bloques incompatibles.
- Disponibilidad docente y no disponibilidad de aulas por franja.
- Clonacion inteligente con mapeo de cambios entre cursos.
- Reglas pedagogicas avanzadas (equilibrio semanal).
- Propuesta automatica de horarios (heuristica simple).
- Reportes exportables (PDF/Excel) de cobertura y conflictos.

---

## H. Riesgos y cuellos de botella

- Horarios: explosion combinatoria de sesiones y solapes.
  - Mitigacion: creacion manual asistida + validador incremental.
- Integridad relacional: muchas dependencias cruzadas.
  - Mitigacion: FK fuertes + constraints + transacciones.
- Conflictos duplicados/inconsistentes:
  - Mitigacion: catalogo unico de tipos de conflicto + `status` controlado.
- Rendimiento de validacion en cursos grandes:
  - Mitigacion: indices + validacion por ambito (grupo/profesor/aula) y validacion global bajo demanda.
- UX admin compleja:
  - Mitigacion: panel por fases y bandejas de pendientes.
- Tiempo TFG:
  - Mitigacion: recortar optativas avanzadas, importacion compleja y solver automatico.

Simplificaciones defendibles:

- Sin motor automatico de horarios (solo manual + validacion).
- Una tutoria activa por grupo.
- Optativas basicas o aplazadas.
- Auditoria minima en acciones criticas.

---

## I. Recomendacion final de MVP defendible para TFG

- Implementar completo hasta Sprint 4, con foco en:
  1. Estructura academica solida.
  2. Asignacion docente completa.
  3. Horario manual con conflictos bloqueantes.
  4. Publicacion controlada por checklist.

Demo final recomendada:

- Curso en `draft` -> estructura -> asignaciones -> horario -> conflictos -> correccion -> `published`.

Mensaje tecnico fuerte para tribunal:

> El valor del sistema no es generar horarios perfectos automaticamente, sino garantizar coherencia academica, trazabilidad y control de calidad antes de activar el curso.
