# Anexos

## Anexo A. Diccionario de datos (tablas principales)

A continuación se documentan las tablas del **núcleo** del sistema. El esquema completo se compone de más de cuarenta tablas distribuidas en 25 migraciones; aquí se recogen las fundamentales. (Ver Anexo A.2 para el catálogo de las tablas de configuración académica.)

### A.1. Tablas núcleo

**`users`** — Personal del centro.

*Tabla 7. Diccionario de datos de la tabla `users`.*

| Columna | Tipo | Notas |
|---|---|---|
| id | integer | PK |
| full_name | text | Nombre completo |
| username | text | Único |
| email | text | Único |
| password_hash | text | *Hash* bcrypt |
| role | text | `admin` / `profesor` / `secretaria` |
| is_active | boolean | Cuenta activa |
| profile_photo_mime_type / profile_photo_data | text / bytea | Foto de perfil |
| can_view_management_dashboard | boolean | Permiso de panel de dirección |
| created_at / updated_at | timestamptz | Auditoría temporal |

**`incidents`** — Incidencias técnicas.

*Tabla 8. Diccionario de datos de la tabla `incidents`.*

| Columna | Tipo | Notas |
|---|---|---|
| id | integer | PK |
| title / description / location | text | Datos de la incidencia |
| priority | text | `baja` / `media` / `alta` |
| status | text | `abierta` / `en_proceso` / `resuelta` |
| created_by / assigned_to | integer → users | Autor / responsable |
| created_at / updated_at | timestamptz | |

*(La tabla `incident_history` registra cada cambio: acción, autor, estado y fecha.)*

**`announcements`** — Comunicados. Campos: `title`, `content`, `author_id` → users, fechas. La tabla `announcement_reads` registra qué usuario ha leído cada comunicado y cuándo.

**`conversations` / `conversation_participants` / `messages`** — Mensajería.

*Tabla 9. Diccionario de datos de las tablas de mensajería.*

| Tabla | Columnas clave |
|---|---|
| conversations | `type` (`private`/`group`), `name`, `private_key` (único), `created_by`, `last_message_at` |
| conversation_participants | PK (`conversation_id`, `user_id`), `last_read_at` |
| messages | `conversation_id`, `sender_id`, `content`, `created_at` |

**`students`** — Alumnado. Campos: `first_name`, `last_name` (ampliados en migraciones posteriores con datos de perfil y archivado).

**`general_events` / `personal_events` / `schedule_blocks`** — Agenda y horarios. Eventos del centro (con `event_type`), eventos personales por usuario y bloques de horario (día, horas, grupo, asignatura, aula).

### A.2. Evaluación y asistencia

*Tabla 10. Tablas de evaluación y asistencia.*

| Tabla | Propósito |
|---|---|
| teaching_assignments | Asignación profesor–grupo–asignatura |
| evaluation_categories | Categorías de evaluación (peso) por asignación |
| evaluation_tasks | Tareas evaluables (`task_type`, `task_date`, `max_score`) |
| student_grades | Nota de un alumno en una tarea (único `task_id`+`student_id`) |
| attendance_sessions | Sesión de asistencia por asignación y fecha |
| attendance_records | Estado de un alumno en una sesión (`present`/`absent`/`late`/`justified`) |

### A.3. Configuración académica (catálogo de tablas)

El módulo de configuración académica añade un conjunto de tablas que modelan la estructura del curso y su planificación:

`academic_years`, `academic_stages`, `academic_levels`, `academic_config_groups`, `academic_catalog_subjects`, `academic_subject_offerings`, `academic_group_subjects`, `academic_teacher_assignments`, `academic_group_tutorships`, `academic_classrooms`, `academic_time_slots`, `academic_school_days`, `academic_timetable_sessions`, `academic_student_enrollments`, y las tablas de control y trazabilidad `academic_planning_conflicts`, `academic_configuration_checkpoints`, `academic_audit_log` y `academic_year_status_history`.

### A.4. Otras tablas

`user_sessions` (almacén de sesiones), `center_settings` (identidad del centro), `parts` / `part_history` (partes de conducta y su historial), `student_registry_movements` (movimientos de alumnado) y `user_calendar_preferences` (preferencias de agenda).

## Anexo B. Manual de usuario (resumen por rol)

**Administración (`admin`).** Tras iniciar sesión, dispone de acceso completo: configura el curso académico (preferiblemente con el asistente), gestiona usuarios y permisos, personaliza la identidad del centro y participa en todos los módulos operativos.

**Profesorado (`profesor`).** Accede a sus clases desde el módulo académico: introduce calificaciones (rejilla o celda a celda), pasa lista, gestiona tareas y consulta resúmenes; registra incidencias y partes; usa la mensajería, los comunicados y su agenda.

**Secretaría (`secretaria`).** Gestiona el registro de alumnado (altas, edición, matrículas, archivado y exportación) y participa en la comunicación interna (comunicados y mensajería).

**Dirección (permiso de panel).** Con el permiso correspondiente, accede al panel de dirección con los indicadores agregados del centro.

## Anexo C. Glosario de términos

- **Backoffice**: aplicación de uso interno, no orientada al público general.
- **Middleware**: función que se ejecuta en la cadena de procesamiento de una petición web.
- **MVC**: patrón de diseño que separa Modelo, Vista y Controlador.
- **CSRF**: *Cross-Site Request Forgery*, ataque que fuerza acciones no deseadas en una sesión autenticada.
- **CSP**: *Content Security Policy*, política que restringe los orígenes de los recursos de una web.
- **Hash**: huella criptográfica de longitud fija; aquí, de las contraseñas.
- **Pool de conexiones**: conjunto de conexiones reutilizables a la base de datos.
- **Websocket**: canal de comunicación bidireccional y persistente entre cliente y servidor.
- **Seed**: datos de ejemplo cargados para pruebas o demostración.
- **Migración**: cambio versionado del esquema de la base de datos.
- **SSR**: *Server-Side Rendering*, generación del HTML en el servidor.

## Anexo D. Índice de figuras

- Figura 1. Arquitectura por capas de la aplicación.
- Figura 2. Ciclo de vida de una petición HTTP.
- Figura 3. Diagrama entidad-relación (vista de núcleo).
- Figura 4. Estructura de carpetas del proyecto.
- Figura 5. Listado de usuarios.
- Figura 6. Vista general de la interfaz (panel principal).
- Figura 7. Pantalla de inicio de sesión.
- Figura 8. Formulario de alta/edición de usuario.
- Figura 9. Asistente de configuración académica.
- Figura 10. Rejilla de horarios.
- Figura 11. Rejilla de calificaciones.
- Figura 12. Registro de asistencia.
- Figura 13. Registro de alumnado.
- Figura 14. Detalle de una incidencia.
- Figura 15. Creación de un parte.
- Figura 16. Listado de comunicados.
- Figura 17. Mensajería interna.
- Figura 18. Agenda y calendario.
- Figura 19. Notificaciones en tiempo real.
- Figura 20. Panel de dirección.
- Figura 21. Configuración del centro.

## Anexo E. Índice de listados de código

- Código 1. Registro de la cadena de middlewares (`src/app.js`).
- Código 2. Publicación de eventos en tiempo real (`realtime.service.js`).
- Código 3. Verificación de credenciales con bcrypt (`auth.service.js`).
- Código 4. Comparación segura del token CSRF (`csrf.middleware.js`).
- Código 5. Consultas parametrizadas y transacciones (`connection.js`).
- Código 6. Middleware de control de acceso por roles (`role.middleware.js`).

## Anexo F. Índice de tablas

- Tabla 1. Actores del sistema y sus responsabilidades.
- Tabla 2. Resumen del stack tecnológico por capas.
- Tabla 3. Mapa de módulos: ruta base y perfil con acceso.
- Tabla 4. Amenazas consideradas y medidas de seguridad adoptadas.
- Tabla 5. Cobertura de las pruebas de integración por área.
- Tabla 6. Variables de entorno principales.
- Tabla 7. Diccionario de datos de la tabla `users`.
- Tabla 8. Diccionario de datos de la tabla `incidents`.
- Tabla 9. Diccionario de datos de las tablas de mensajería.
- Tabla 10. Tablas de evaluación y asistencia.
