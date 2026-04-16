# Rediseño del Modulo Academico

## Objetivo

Redefinir `Academico` como un workspace docente real, manteniendo la estetica visual nueva del proyecto y preparando una base de backend mas limpia para evolucion futura.

Este rediseño deja fuera por ahora:

- recuperaciones
- observaciones docentes
- trimestres o evaluaciones configurables

Incluye desde el principio:

- panel academico global
- clases por `grupo + asignatura`
- alumnado
- actividades evaluables
- libro de calificaciones
- modelo de evaluacion con ponderaciones
- asistencia integrada dentro de Academico
- informes basicos
- TODO futuro para boletin final PDF

---

## Principios de producto

1. La unidad principal del modulo debe ser una `clase/materia`, no una coleccion dispersa de tablas.
2. La interfaz debe seguir exactamente el lenguaje visual ya definido en:
   - Dashboard
   - Usuarios
   - Incidencias
   - Comunicados
   - Mensajeria
3. Las ponderaciones son parte central del sistema, no una opcion secundaria.
4. La asistencia forma parte del trabajo academico diario y debe vivir dentro del modulo.
5. El sistema debe poder escalar despues a:
   - boletines PDF
   - cierre de evaluaciones
   - recuperaciones
   - observaciones

---

## Mapa funcional

### 1. Panel academico global

Ruta propuesta:

- `/academico`

Funcion:

- vista de entrada del profesorado

Bloques:

- clases activas
- actividades recientes
- actividades sin calificar
- configuraciones de evaluacion incompletas
- ultimas sesiones de asistencia
- alertas basicas del grupo

Acciones principales:

- entrar a una clase
- abrir calificaciones
- abrir asistencia
- abrir actividades

### 2. Mis clases

Ruta propuesta:

- `/academico/clases`

Unidad mostrada:

- `grupo + asignatura`

Cada tarjeta debe mostrar como minimo:

- grupo
- asignatura
- profesor responsable
- numero de alumnos
- numero de actividades
- media general actual
- ultima sesion de asistencia
- accesos rapidos

### 3. Workspace de clase

Ruta propuesta:

- `/academico/clases/:classId`

Secciones internas:

- Resumen
- Alumnado
- Actividades
- Calificaciones
- Asistencia
- Modelo de evaluacion
- Informes

---

## Pantallas propuestas

### `/academico`

Panel academico global.

### `/academico/clases`

Listado de clases del profesor.

### `/academico/clases/:classId`

Resumen operativo de clase.

### `/academico/clases/:classId/alumnado`

Listado de alumnos de la clase.

### `/academico/clases/:classId/alumnado/:studentId`

Ficha individual del alumno dentro de esa clase.

### `/academico/clases/:classId/actividades`

Listado de actividades evaluables.

### `/academico/clases/:classId/actividades/nueva`

Alta de actividad.

### `/academico/clases/:classId/actividades/:activityId/editar`

Edicion de actividad.

### `/academico/clases/:classId/calificaciones`

Libro de calificaciones tipo matriz.

### `/academico/clases/:classId/asistencia`

Listado de sesiones de asistencia y pase de lista.

### `/academico/clases/:classId/asistencia/nueva`

Crear nueva sesion de asistencia.

### `/academico/clases/:classId/asistencia/:sessionId`

Editar una sesion existente.

### `/academico/clases/:classId/evaluacion`

Modelo de evaluacion y ponderaciones.

### `/academico/clases/:classId/informes`

Resumenes e informes basicos de la clase.

---

## Areas funcionales

## Resumen de clase

Objetivo:

- ver el estado academico real de una clase de un vistazo

Indicadores:

- media del grupo
- alumnos con actividades sin nota
- ultima actividad creada
- ultima sesion de asistencia
- estado del modelo de evaluacion
- numero de actividades por categoria

## Alumnado

Objetivo:

- gestionar la vision academica por alumno

Funciones:

- buscar alumno
- ordenar por apellido, media o asistencia
- abrir ficha individual

Datos clave por alumno:

- nombre completo
- media actual
- actividades calificadas
- asistencia acumulada

## Actividades

Objetivo:

- registrar y gestionar todo lo evaluable

Tipos sugeridos:

- examen
- practica
- proyecto
- trabajo
- control
- tarea

Campos base:

- titulo
- descripcion
- fecha
- categoria
- nota maxima
- observaciones de actividad
- tipo

Funciones:

- crear
- editar
- eliminar
- duplicar mas adelante

## Calificaciones

Objetivo:

- libro de notas central del profesor

Formato:

- filas = alumnos
- columnas = actividades

Funciones:

- edicion masiva
- guardado de notas
- validacion de rangos
- resaltar vacios
- media por alumno
- media por actividad
- resumen por categoria

## Modelo de evaluacion

Objetivo:

- definir como se calcula la nota de la clase

Funciones:

- crear categorias
- editar categorias
- eliminar categorias
- definir peso de cada categoria
- validar suma al 100%
- mostrar impacto del peso total

Reglas recomendadas:

- nota en escala 0-10
- aprobado desde 5.0
- media ponderada por categoria
- advertencia visible si el total no suma 100%

## Asistencia

Objetivo:

- pasar lista dentro de Academico por cada clase/materia

Enfoque recomendado:

- por sesion de clase, no por dia generico

Estados de asistencia:

- `present`
- `absent`
- `late`
- `justified`

Funciones:

- crear sesion de asistencia
- pasar lista rapida
- editar sesion anterior
- ver historico
- ver acumulado por alumno
- filtrar por fechas

---

## Modelo de datos propuesto

## Mantener pero renombrar conceptualmente

El modelo actual gira sobre `teaching_assignments`. A nivel de producto conviene tratar esa entidad como una `clase/materia`.

Nombre conceptual recomendado:

- `class_subjects`
  o
- `teaching_loads`

No es obligatorio migrar de nombre fisico en la primera fase, pero si a nivel de arquitectura.

## Entidades base

### `academic_years`

Uso:

- separar datos por curso escolar

Campos sugeridos:

- `id`
- `name` (`2026/2027`)
- `is_active`
- `starts_on`
- `ends_on`

### `academic_groups`

Se mantiene, pero idealmente ligado a `academic_years`.

Campos nuevos sugeridos:

- `academic_year_id`

### `academic_subjects`

Se mantiene.

### `class_subjects` o evolucion de `teaching_assignments`

Representa una clase concreta impartida por un profesor.

Campos sugeridos:

- `id`
- `academic_year_id`
- `teacher_id`
- `group_id`
- `subject_id`
- `created_at`
- `updated_at`

### `students`

Se mantiene.

### `student_enrollments` o evolucion de `group_students`

Uso:

- matriculacion de alumno en grupo para un curso escolar

Campos sugeridos:

- `group_id`
- `student_id`
- `academic_year_id`
- `joined_at`

## Evaluacion

### `evaluation_categories`

Se mantiene ligada a la clase.

Campos:

- `id`
- `class_id`
- `name`
- `weight`
- `created_at`
- `updated_at`

### `assessment_items` o evolucion de `evaluation_tasks`

Nombre recomendado a nivel funcional: `assessment_items`.

Campos:

- `id`
- `class_id`
- `category_id`
- `type`
- `title`
- `description`
- `activity_date`
- `max_score`
- `observations`
- `created_at`
- `updated_at`

### `grade_entries` o evolucion de `student_grades`

Campos:

- `id`
- `assessment_item_id`
- `student_id`
- `score`
- `created_at`
- `updated_at`

## Asistencia

### `attendance_sessions`

Nueva tabla.

Campos propuestos:

- `id`
- `class_id`
- `session_date`
- `start_time` nullable
- `end_time` nullable
- `created_by`
- `created_at`
- `updated_at`

### `attendance_records`

Nueva tabla.

Campos propuestos:

- `id`
- `session_id`
- `student_id`
- `status` con check en (`present`, `absent`, `late`, `justified`)
- `note` nullable
- `created_at`
- `updated_at`

Restriccion recomendada:

- `UNIQUE(session_id, student_id)`

---

## Rutas backend propuestas

## Globales

- `GET /academico`
- `GET /academico/clases`
- `GET /academico/clases/:classId`

## Alumnado

- `GET /academico/clases/:classId/alumnado`
- `GET /academico/clases/:classId/alumnado/:studentId`

## Actividades

- `GET /academico/clases/:classId/actividades`
- `GET /academico/clases/:classId/actividades/nueva`
- `POST /academico/clases/:classId/actividades`
- `GET /academico/clases/:classId/actividades/:activityId/editar`
- `POST /academico/clases/:classId/actividades/:activityId`
- `POST /academico/clases/:classId/actividades/:activityId/eliminar`

## Calificaciones

- `GET /academico/clases/:classId/calificaciones`
- `POST /academico/clases/:classId/calificaciones`

## Asistencia

- `GET /academico/clases/:classId/asistencia`
- `GET /academico/clases/:classId/asistencia/nueva`
- `POST /academico/clases/:classId/asistencia`
- `GET /academico/clases/:classId/asistencia/:sessionId`
- `POST /academico/clases/:classId/asistencia/:sessionId`

## Modelo de evaluacion

- `GET /academico/clases/:classId/evaluacion`
- `POST /academico/clases/:classId/categorias`
- `POST /academico/clases/:classId/categorias/:categoryId`
- `POST /academico/clases/:classId/categorias/:categoryId/eliminar`

## Informes

- `GET /academico/clases/:classId/informes`

---

## Estructura de vistas propuesta

```text
src/views/academic/
  index.ejs                    # Panel academico global
  classes.ejs                  # Listado de clases
  class-overview.ejs           # Resumen de clase
  students.ejs                 # Listado de alumnado
  student-show.ejs             # Ficha de alumno
  activities.ejs               # Listado de actividades
  activity-new.ejs             # Alta de actividad
  activity-edit.ejs            # Edicion de actividad
  grades.ejs                   # Libro de calificaciones
  attendance.ejs               # Listado e historico de asistencia
  attendance-new.ejs           # Crear sesion
  attendance-edit.ejs          # Editar sesion
  evaluation-settings.ejs      # Categorias y ponderaciones
  reports.ejs                  # Informes
  partials/
    class-header.ejs
    class-tabs.ejs
    student-summary-card.ejs
    attendance-summary.ejs
```

---

## UI y estetica

La UI debe seguir la linea exacta ya aplicada en el resto del proyecto:

- caja centrada con ancho maximo consistente
- hero superior con `dashboard-kicker`
- tarjetas blancas con borde suave y sombra ligera
- tablas modernas
- formularios con radios amplios
- badges de estado y metricas compactas
- estados vacios con icono y llamada a la accion

No deben tocarse `topbar` ni `sidebar`.

---

## Ponderaciones

Las ponderaciones son un requisito critico.

Decision de producto:

1. Cada clase tiene sus propias categorias.
2. Cada categoria tiene un peso numerico.
3. La suma total debe ser 100 para considerarse completa.
4. Las actividades se adscriben a una categoria.
5. La media del alumno se calcula con medias por categoria y peso final.

Comportamiento recomendado:

- si la suma no es 100, se muestra aviso visible
- se puede seguir trabajando, pero la nota final aparece como no cerrada
- el resumen de clase debe mostrar `totalWeight` y estado de completitud

---

## Asistencia integrada

Decision funcional cerrada:

- la asistencia vive dentro de Academico
- se registra por sesion de clase

Ventajas:

- coherente con `grupo + asignatura`
- historico real por materia
- sirve despues para informes y boletines
- no depende del calendario general

Resumenes recomendados:

- asistencia acumulada por alumno
- porcentaje de asistencia del grupo
- ultima sesion pasada
- alumnos con mayor numero de ausencias

---

## TODO futuro: boletin final PDF

No se implementa en esta fase, pero debe quedar previsto.

Objetivo futuro:

- generar un PDF por alumno al cierre del periodo o del curso

Contenido esperado del boletin:

- datos del centro
- datos del alumno
- grupo y asignaturas
- nota final por materia
- desglose opcional por categorias o actividades
- resumen de asistencia

Recomendacion tecnica futura:

- generar HTML SSR con plantilla propia
- convertir a PDF con `Puppeteer`

Estado actual:

- `TODO`, no implementado

---

## Fases de implementacion

## Fase 1

- crear la nueva arquitectura de rutas y contexto de clase
- panel academico global
- listado de clases
- resumen de clase

## Fase 2

- alumnado
- actividades
- libro de calificaciones
- modelo de evaluacion con ponderaciones

## Fase 3

- asistencia completa
- historico por sesion
- resumen por alumno y por grupo

## Fase 4

- informes
- preparacion de exportacion
- TODO tecnico del boletin PDF

---

## Migracion desde el modulo actual

El modulo actual ya aporta piezas reutilizables:

- grupos
- asignaturas
- profesor por asignacion
- alumnado en grupo
- categorias
- actividades
- notas

Propuesta de migracion:

1. Mantener tablas actuales en una primera fase si reduce riesgo.
2. Introducir una capa de servicio nueva que trate `teaching_assignments` como `classId`.
3. Anadir las tablas de asistencia.
4. Reestructurar rutas y vistas alrededor de `clases/:classId`.
5. Renombrar tecnicamente mas adelante si compensa.

---

## Decision actual cerrada

El modulo Academico se replantea como:

- workspace docente por clase/materia
- con ponderaciones como parte central
- con asistencia integrada
- con boletin PDF final como TODO futuro
