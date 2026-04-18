# Configuracion Academica - Evidencias Sprint 2

Fecha de verificacion: 2026-04-18

## Alcance validado

- Sprint 2 implementado sobre la base de Sprint 1.
- Funcionalidades operativas:
  - Grupo-asignatura por curso
  - Asignaciones docentes (principal/apoyo)
  - Tutorias por grupo
  - Matriculas por curso

## Evidencias tecnicas

### 1) Migraciones aplicadas

- `supabase/migrations/20260416133000_initial_schema.sql`
- `supabase/migrations/20260416150000_session_store.sql`
- `supabase/migrations/20260416163000_add_profile_photo_to_users.sql`
- `supabase/migrations/20260418120000_academic_config_sprint1.sql`
- `supabase/migrations/20260418130000_academic_config_sprint2.sql`

Resultado: aplicacion correcta de todas las migraciones sin errores.

### 2) Seed ejecutado

Comando ejecutado:

```bash
npm run seed
```

Resultado: `Base de datos inicializada con datos de ejemplo.`

### 3) Sintaxis backend validada

Comprobacion de sintaxis (`node --check`) sobre:

- `src/models/academic-config.model.js`
- `src/services/academic-config.service.js`
- `src/controllers/academic-config.controller.js`
- `src/validators/academic-config.validators.js`
- `src/routes/academic-config.routes.js`

Resultado: sin errores de sintaxis.

### 4) Comprobacion manual de rutas admin (GET)

Con login admin activo, respuestas 200 en:

- `/admin/config-academica/cursos`
- `/admin/config-academica/estructura?courseId=1`
- `/admin/config-academica/asignaturas?courseId=1`
- `/admin/config-academica/docencia?courseId=1`
- `/admin/config-academica/matriculas?courseId=1`

Resultado: OK.

### 5) Integridad de datos seed (conteos)

Conteos observados tras seed:

- `academic_years`: 2
- `academic_stages`: 2
- `academic_levels`: 4
- `academic_config_groups`: 8
- `academic_catalog_subjects`: 12
- `academic_subject_offerings`: 48
- `academic_group_subjects`: 96
- `academic_teacher_assignments`: 120
- `academic_group_tutorships`: 8
- `academic_student_enrollments`: 12

Resultado: densidad de datos suficiente para demo Sprint 2.

### 6) Integridad referencial basica

Consultas de huerfanos ejecutadas sobre Sprint 2:

- `academic_group_subjects` sin grupo
- `academic_teacher_assignments` sin grupo-asignatura o sin docente
- `academic_group_tutorships` sin grupo o sin docente
- `academic_student_enrollments` sin alumno o sin grupo

Resultado: todos en 0.

## Evidencias funcionales (UI)

## Docencia

- Pantalla nueva: `src/views/academic-config/teaching-index.ejs`
- Formularios operativos:
  - Alta grupo-asignatura
  - Alta asignacion docente
  - Alta tutoria
- Tablas resumen operativas:
  - Grupo-asignaturas
  - Asignaciones docentes
  - Tutorias

## Matriculas

- Pantalla nueva: `src/views/academic-config/enrollments-index.ejs`
- Formulario operativo de matricula por curso
- Tabla resumen de matriculas operativa

## Navegacion admin

- Sidebar actualizado con accesos directos:
  - `Config. docencia`
  - `Config. matriculas`

Archivo: `src/views/partials/sidebar.ejs`

## Reglas de negocio clave implementadas

- Grupo-asignatura requiere pertenencia al curso y oferta previa por nivel.
- Un principal por grupo-asignatura.
- Tutor activo unico por grupo/curso.
- Matricula activa unica por alumno/curso.
- Baja/traslado solo sobre matricula activa existente.

## Incidencias conocidas fuera de alcance Sprint 2

- El smoke global existente sigue fallando por ruta legacy de calendario:
  - `GET /calendario/general` devuelve 404 en `scripts/validate-postgres-smoke.js`.
- No bloquea validacion de Configuracion Academica Sprint 2.
