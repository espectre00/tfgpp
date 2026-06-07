# 5. Diseño y arquitectura

## 5.1. Arquitectura general

La aplicación sigue una **arquitectura web cliente-servidor** con renderizado en el servidor y una organización interna **por capas**, inspirada en el patrón Modelo-Vista-Controlador (MVC). El objetivo de esta separación es que cada pieza tenga una única responsabilidad, lo que facilita el mantenimiento, las pruebas y la incorporación de nuevas funcionalidades.

Las capas, de la más externa a la más interna, son:

- **Rutas (*routes*)**: definen las URL de la aplicación y a qué controlador y middlewares se dirige cada una. Las rutas se agrupan por módulo funcional y se componen en un enrutador principal.
- **Middlewares**: funciones que se ejecutan en cadena para cada petición y que resuelven aspectos transversales (autenticación, autorización por rol, validación de CSRF, mensajes *flash*, carga de datos comunes a las vistas, manejo de errores).
- **Controladores (*controllers*)**: reciben la petición ya validada, orquestan la lógica necesaria apoyándose en los servicios y deciden qué vista renderizar o qué respuesta devolver.
- **Servicios (*services*)**: contienen la lógica de negocio (reglas, cálculos, validaciones de dominio) de forma independiente del framework web.
- **Modelos (*models*)**: encapsulan el acceso a la base de datos y traducen entre las tablas y los objetos que usa la aplicación.
- **Adaptador de base de datos**: capa común sobre el controlador `pg` que ofrece consultas parametrizadas y transacciones.
- **Base de datos PostgreSQL**: la persistencia.

![Figura 1. Arquitectura por capas de la aplicación.](../diagramas/arquitectura.png)

*Figura 1. Arquitectura por capas: el navegador se comunica por HTTP con el servidor Express, cuya petición atraviesa los middlewares y llega a la capa de rutas → controladores → servicios → modelos → adaptador → PostgreSQL. La comunicación en tiempo real se canaliza a través de Pusher.*

## 5.2. Estructura de carpetas

El código del servidor se organiza dentro de `src/` reflejando esa separación por capas y por módulos:

![Figura 4. Estructura de carpetas del proyecto.](../img/estructura.png)

*Figura 4. Estructura de carpetas del proyecto dentro de `src/`.*

El punto de arranque es `server.js`, que carga la configuración, comprueba la conexión con la base de datos y levanta el servidor en el puerto configurado (3000 por defecto).

## 5.3. Ciclo de vida de una petición

Cuando llega una petición, esta atraviesa una **cadena de middlewares** configurada en `src/app.js`, en este orden:

1. **Helmet**: añade las cabeceras de seguridad y la política de seguridad de contenidos (CSP).
2. **morgan**: registra la petición para depuración.
3. **Parsers** (`urlencoded` y `json`): interpretan el cuerpo de la petición.
4. **Ficheros estáticos**: sirven CSS, JavaScript e imágenes desde `public/` (y las bibliotecas de terceros desde `vendor/`).
5. **express-ejs-layouts**: habilita el sistema de plantillas.
6. **Sesión**: recupera o crea la sesión del usuario (almacenada en PostgreSQL).
7. **CSRF**: genera/valida el *token* anti-CSRF en las peticiones que modifican datos.
8. **Flash**: gestiona los mensajes temporales entre peticiones.
9. **Locals**: inyecta en las vistas datos comunes (usuario actual, contadores de notificaciones, configuración de tiempo real).
10. **Rutas**: se resuelve la ruta concreta, que aplica sus middlewares de autenticación/rol y ejecuta el controlador.
11. **404 y manejo de errores**: si ninguna ruta coincide, o si se produce un error (por ejemplo, un *token* CSRF inválido), se renderiza la página correspondiente.

![Figura 2. Ciclo de vida de una petición HTTP.](../diagramas/peticion.png)

*Figura 2. Recorrido de una petición a través de la cadena de middlewares hasta el controlador y la respuesta.*

Esta cadena se declara de forma explícita y ordenada en el arranque de la aplicación, lo que hace que el flujo sea fácil de seguir y de auditar:

![Código 1. Registro de la cadena de middlewares.](../img/codigo-middlewares.png)

*Código 1. Registro de la cadena de middlewares en `src/app.js`.*

## 5.4. Modelo de datos

El modelo de datos es el núcleo del sistema. Está compuesto por una **base de datos relacional** con más de cuarenta tablas, organizadas en varios grupos temáticos. La integridad se garantiza mediante claves primarias y foráneas, restricciones de unicidad y de comprobación (`CHECK`), e índices sobre las columnas de búsqueda frecuente.

Los grandes grupos de entidades son:

- **Usuarios y sesiones**: `users` (personal del centro, con rol y permisos) y `user_sessions` (sesiones activas).
- **Configuración académica**: `academic_years`, `academic_stages`, `academic_levels`, `academic_config_groups`, `academic_catalog_subjects`, `academic_subject_offerings`, `academic_group_subjects`, `academic_teacher_assignments`, `academic_group_tutorships`, `academic_classrooms`, `academic_time_slots`, `academic_school_days` y `academic_timetable_sessions`, además de las tablas de control `academic_planning_conflicts`, `academic_configuration_checkpoints`, `academic_audit_log` y `academic_year_status_history`.
- **Alumnado**: `students`, `academic_student_enrollments` (matrículas) y `student_registry_movements` (movimientos).
- **Evaluación**: `evaluation_categories`, `evaluation_tasks`, `student_grades`, `academic_evaluation_periods` y observaciones del alumnado.
- **Asistencia**: `attendance_sessions` y `attendance_records`.
- **Incidencias y partes**: `incidents` / `incident_history` y `parts` / `part_history`.
- **Comunicación**: `announcements` / `announcement_reads`, y `conversations`, `conversation_participants` y `messages`.
- **Agenda y centro**: `general_events`, `personal_events`, `schedule_blocks`, `user_calendar_preferences` y `center_settings`.

El diagrama entidad-relación de la Figura 3 muestra las entidades principales y sus relaciones (se ofrece una versión simplificada, centrada en el núcleo; el diccionario de datos completo se incluye en el Anexo A).

![Figura 3. Diagrama entidad-relación (vista de núcleo).](../diagramas/modelo-er.png)

*Figura 3. Modelo entidad-relación simplificado, con las entidades principales y sus relaciones.*

Un rasgo de diseño destacable es la presencia de **tablas de historial** (`incident_history`, `part_history`, `academic_audit_log`, `academic_year_status_history`). Estas tablas registran cada cambio relevante (creación, asignación, cambio de estado…) junto con su autor y su fecha, lo que aporta **trazabilidad** completa, un aspecto importante cuando se gestionan incidencias o partes que pueden ser revisados posteriormente.

## 5.5. Diseño de la interfaz

La interfaz se apoya en dos *layouts* principales: `layouts/auth` para la pantalla de inicio de sesión y `layouts/main` para el resto de la aplicación una vez autenticado. El *layout* principal define la estructura común a todas las páginas:

- una **barra lateral** (*sidebar*) de navegación que agrupa los módulos y que se adapta a los permisos del usuario;
- una **barra superior** (*topbar*) con el acceso al perfil, las notificaciones y la mensajería;
- y el **área de contenido**, donde se renderiza cada vista.

Los elementos repetidos se extraen a **partials** reutilizables (cabecera, *sidebar*, *topbar*, alertas, tarjetas de estadística, etc.), lo que mantiene la coherencia visual y evita la duplicación. El diseño es **responsivo** gracias a Tailwind, de modo que la herramienta es usable tanto en ordenador como en dispositivos de menor tamaño.

![Figura 6. Vista general de la interfaz.](../img/captura-dashboard.png)

*Figura 6. Vista general de la interfaz: barra lateral, barra superior y área de contenido (panel principal).*
