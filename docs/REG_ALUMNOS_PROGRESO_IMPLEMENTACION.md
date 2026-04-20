# Progreso de Implementacion de Reg. Alumnos

## Contexto

Se ha empezado la separacion real de `Reg. Alumnos` como modulo propio, independiente de `Config. academica` para el trabajo diario de Secretaria.

La decision funcional cerrada es:

- `Admin` tiene acceso completo
- `Profesor` tiene acceso a `Academico`, pero no a `Config. academica`
- `Secretaria` tiene acceso a `Reg. Alumnos`, pero no a `Academico` ni a `Config. academica`

## Progreso completado

### 1. Nuevo rol `secretaria`

Se ha añadido soporte base para el rol `secretaria` en:

- configuracion de roles
- helpers de vista
- servicios de usuario
- estadisticas de usuarios
- seed de base de datos
- migracion de `users.role`

Archivos principales:

- `src/config/roles.js`
- `src/config/view-helpers.js`
- `src/services/user.service.js`
- `src/models/user.model.js`
- `src/database/seed.js`
- `supabase/migrations/20260420120000_add_secretaria_role.sql`

### 2. Permisos por roles

Se ha creado una base reutilizable para proteger modulos por rol.

Archivos principales:

- `src/middleware/role.middleware.js`
- `src/routes/academic.routes.js`

Estado actual:

- `Academico` queda limitado a `admin` y `profesor`
- `Config. academica` sigue siendo solo `admin`

### 3. Navegacion y UI adaptadas a tres roles

Se ha eliminado la suposicion de que solo existen `admin` y `profesor` en varias vistas.

Archivos principales:

- `src/views/partials/sidebar.ejs`
- `src/views/partials/topbar.ejs`
- `src/views/dashboard/index.ejs`
- `src/views/users/form-fields.ejs`
- `src/views/users/index.ejs`
- `src/views/users/edit.ejs`
- `src/views/messages/new-private.ejs`
- `src/views/messages/new-group.ejs`
- `src/public/css/styles.css`

Estado actual:

- existe badge visual para `secretaria`
- `Reg. Alumnos` aparece en sidebar para `admin` y `secretaria`
- `Academico` no aparece a `secretaria`

### 4. Separacion de `Reg. Alumnos` como modulo propio

Se ha creado un modulo independiente en el sidebar y en rutas, separado de `Config. academica`.

Archivos principales:

- `src/routes/student-registry.routes.js`
- `src/controllers/student-registry.controller.js`
- `src/views/reg-alumnos/index.ejs`
- `src/routes/index.routes.js`

Ruta nueva:

- `/reg-alumnos`

Acceso actual:

- `admin`
- `secretaria`

### 5. Limpieza del flujo visible de `Matriculas` en `Config. academica`

Se ha quitado `Matriculas` como parte visible del flujo guiado de configuracion academica.

Archivos principales:

- `src/views/academic-config/home-index.ejs`
- `src/views/academic-config/teaching-index.ejs`
- `src/views/academic-config/checklist-index.ejs`
- `src/services/academic-config.service.js`
- `src/public/js/academic-config-onboarding.js`
- `src/routes/academic-config.routes.js`

Estado actual:

- ya no aparece la tarjeta `Matriculas` en el home de configuracion
- ya no aparece como paso del flujo guiado
- ya no cuelga de la navegacion visible de `Config. academica`

### 6. Alta real de alumno desde `Reg. Alumnos`

Se ha empezado a convertir `Reg. Alumnos` en una pantalla de alta completa, no solo de movimiento de matricula.

Se ha ampliado la tabla `students` con estos campos:

- `birth_date`
- `document_id`
- `contact_phone`
- `contact_email`
- `notes`

Archivos principales:

- `supabase/migrations/20260420123000_expand_students_profile.sql`
- `src/models/academic-config.model.js`
- `src/services/student-registry.service.js`
- `src/validators/student-registry.validators.js`
- `src/controllers/student-registry.controller.js`
- `src/routes/student-registry.routes.js`
- `src/views/reg-alumnos/index.ejs`

Estado actual:

- ya existe alta de alumno nuevo + asignacion inicial en la misma operacion
- se valida documento duplicado
- se puede asignar directamente curso, clase/grupo, estado y fechas

## Estado funcional actual de Reg. Alumnos

La pantalla actual contiene dos bloques:

1. `Nuevo alumno y asignacion inicial`
2. `Movimiento sobre alumno existente`

Esto permite:

- crear un alumno nuevo
- guardar su ficha basica
- asignarlo a un curso escolar
- asignarlo a una clase o grupo como `1 ESO - A`
- registrar cambios posteriores sobre alumnos ya existentes

## Decisiones tecnicas ya tomadas

1. `Clase` en negocio equivale al `grupo` configurado previamente en `Config. academica`.
2. La matricula deja de ser una pantalla visible de `Config. academica`, pero su logica no desaparece.
3. `Reg. Alumnos` reutiliza la logica ya existente de matriculas para no romper sincronizacion con `Academico`.
4. `Secretaria` trabaja sobre grupos ya creados; no crea estructura academica.

## Riesgos o puntos abiertos

1. Sigue existiendo codigo antiguo de matriculas en `academic-config.controller.js` y la vista `academic-config/enrollments-index.ejs`, aunque ya no cuelga del flujo visible.
2. Falta cerrar la experiencia completa del alumno como entidad editable con ficha propia.
3. Falta revisar si todos los textos funcionales que hablan de `matriculas` deberian pasar a lenguaje mas orientado a `Reg. Alumnos`.
4. La integracion actual crea alumno nuevo y matricula inicial, pero aun no ofrece ficha individual ni edicion avanzada.

## Siguiente bloque recomendado

### Objetivo inmediato

Completar `Reg. Alumnos` como modulo operativo real con ficha y edicion.

### Siguiente fase propuesta

1. Crear vista de ficha individual del alumno.
2. Crear edicion de alumno existente.
3. Separar mejor `alta inicial` de `movimientos posteriores`.
4. Añadir historico visible de asignaciones, bajas y traslados.
5. Decidir si se elimina del todo el controlador y vista heredada de `Matriculas` dentro de `Config. academica` o si se deja como logica interna no navegable.

### Rutas naturales siguientes

- `/reg-alumnos/:id`
- `/reg-alumnos/:id/editar`
- acciones de traslado o baja sobre alumno existente

## Resumen corto

El proyecto ya tiene arrancado el cambio estructural importante:

- `secretaria` existe como rol
- `Reg. Alumnos` existe como modulo propio en sidebar
- `Config. academica` ya no presenta `Matriculas` como parte de su flujo
- ya se puede crear un alumno con ficha basica y asignarlo a curso y grupo desde `Reg. Alumnos`

Lo siguiente pendiente es convertir ese modulo en una gestion completa de ficha, edicion e historico del alumno.
