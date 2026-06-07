# 6. Implementación: descripción de los módulos

Este capítulo recorre los módulos funcionales de la aplicación. Para cada uno se indica su propósito, las acciones principales que ofrece, el control de acceso aplicado y los aspectos técnicos más relevantes. Cada módulo se corresponde con un conjunto de rutas, un controlador, uno o varios servicios y sus vistas.

A modo de visión de conjunto, la siguiente tabla resume los módulos, su ruta base y el perfil que puede acceder a ellos:

*Tabla 3. Mapa de módulos: ruta base y perfil con acceso.*

| Módulo | Ruta base | Acceso |
|---|---|---|
| Autenticación | `/login`, `/logout` | Público / autenticado |
| Gestión de usuarios | `/usuarios` | `admin` |
| Configuración académica | `/admin/config-academica` | `admin` |
| Módulo académico | `/academico` | `admin`, `profesor` |
| Registro de alumnado | `/reg-alumnos` | `admin`, `secretaria` |
| Incidencias | `/incidencias` | Cualquier usuario |
| Partes de conducta | `/partes` | `admin`, `profesor`, `secretaria` |
| Comunicados | `/comunicados` | Cualquier usuario (borrado: `admin`) |
| Mensajería interna | `/mensajeria` | Cualquier usuario |
| Calendario y horarios | `/calendario` | Cualquier usuario (gestión: `admin`) |
| Notificaciones (tiempo real) | `/realtime`, `/dashboard/notificaciones` | Autenticado |
| Panel de dirección | `/direccion` | Permiso `canViewManagementDashboard` |
| Configuración del centro | `/admin/centro` | `admin` |
| Panel principal | `/dashboard` | Autenticado |

## 6.1. Autenticación y sesiones

**Propósito.** Controlar el acceso a la aplicación.

El acceso se realiza mediante un formulario de inicio de sesión que admite **usuario o correo electrónico** y contraseña. El servicio de autenticación localiza al usuario, comprueba que su cuenta esté **activa** y verifica la contraseña comparándola con su *hash* mediante `bcrypt`. Si las credenciales son correctas, se **regenera la sesión** (medida contra el secuestro de sesión por fijación) y se guardan en ella los datos del usuario y sus permisos.

Las rutas son `GET/POST /login` (solo accesibles para usuarios no autenticados, gracias al middleware `requireGuest`) y `POST /logout` (que destruye la sesión y borra la *cookie*). El resto de la aplicación queda protegido por el middleware `requireAuth`.

![Figura 7. Pantalla de inicio de sesión.](../img/captura-login.png)

*Figura 7. Pantalla de inicio de sesión.*

## 6.2. Gestión de usuarios y roles

**Propósito.** Administrar el personal del centro y sus permisos. **Acceso:** solo `admin` (rutas bajo `/usuarios`).

Permite **listar, crear y editar usuarios**, **activar o desactivar** sus cuentas (`/usuarios/:id/toggle`) y **restablecer su contraseña** (`/usuarios/:id/reset-password`). Al crear o editar un usuario se asigna su rol (`admin`, `profesor` o `secretaria`) y se puede conceder el permiso de acceso al **panel de dirección**.

De forma transversal, cualquier usuario autenticado puede **subir su foto de perfil** (`POST /perfil/foto`). La imagen se valida (tipo JPG/PNG/WEBP y tamaño máximo de 5 MB), se guarda en la base de datos y se sirve mediante una ruta versionada que favorece el cacheo.

![Figura 8. Formulario de alta/edición de usuario.](../img/captura-usuario-form.png)

*Figura 8. Formulario de alta/edición de usuario con selección de rol y permisos.*

## 6.3. Configuración académica

**Propósito.** Definir toda la estructura del curso. **Acceso:** solo `admin` (rutas bajo `/admin/config-academica`). Es el módulo más extenso de la aplicación.

La configuración académica gira en torno al **curso académico** (`academic_year`), que tiene un ciclo de vida con estados —**borrador**, **publicado** y **cerrado**— gestionados mediante las acciones `borrador`, `publicar` y `cerrar`. Dentro de un curso se definen, de forma jerárquica:

- **Estructura**: etapas → niveles → grupos.
- **Asignaturas**: catálogo de asignaturas y su oferta por nivel.
- **Docencia**: asignación de asignaturas a grupos, asignación de profesorado a esas asignaturas y tutorías de grupo.
- **Horarios**: franjas horarias, aulas y sesiones de horario, que pueden crearse a mano, mediante una **rejilla interactiva** (edición celda a celda) o **autogenerarse** para un grupo.

Dos mecanismos hacen de este módulo algo más que un simple CRUD:

- **Detección de conflictos de planificación** (`/conflictos`): el sistema identifica y registra solapamientos de profesor, de grupo o de aula, así como sesiones sin aula o sin docente asignado, y permite recalcularlos y marcar su estado.
- **Lista de comprobación** (`checklist`): un cuadro que resume si la estructura, la docencia, los horarios y los conflictos están en orden, condicionando la publicación del curso.

Además, todas las operaciones quedan reflejadas en una **auditoría** (`/auditoria`), y los cambios de estado del curso se guardan en un historial. Este diseño persigue que la preparación de un curso sea **guiada y verificable**, reduciendo errores.

### 6.3.1. Asistente guiado (*wizard*)

Para facilitar la configuración inicial existe un **asistente paso a paso** (`/admin/config-academica/wizard`). El asistente conduce a la persona administradora a través de **cinco etapas** encadenadas, cada una de las cuales se desbloquea solo cuando la anterior es válida:

1. **Intención** — datos básicos del curso (nombre y fechas).
2. **Organización** — estructura: etapas, niveles y grupos.
3. **Oferta de asignaturas** — qué asignaturas se imparten en cada nivel.
4. **Cobertura docente** — asignación de profesorado a las asignaturas.
5. **Revisión** — comprobación final antes de crear el curso.

Mientras se rellena, el progreso se guarda como un **borrador en la sesión** del usuario, de modo que no se escribe nada en la base de datos hasta el final; el asistente puede **reiniciarse** en cualquier momento. Al **finalizar**, toda la configuración se vuelca a la base de datos dentro de una **única transacción**: si algún dato es incoherente, no se crea nada a medias y se informa del error. Este diseño es la materialización del objetivo de reducir la complejidad y los errores de una configuración manual.

> **Ejemplo de flujo.** La persona administradora abre el asistente, introduce «Curso 2026/2027» (paso 1); define la etapa ESO con sus niveles y los grupos A y B (paso 2); marca las asignaturas de cada nivel (paso 3); asigna a cada asignatura su profesor o profesora (paso 4); y, en la revisión (paso 5), pulsa «Finalizar». El sistema crea el curso completo de una sola vez y redirige a la configuración del curso recién creado.

![Figura 9. Asistente de configuración académica.](../img/captura-wizard.png)

*Figura 9. Asistente de configuración académica (uno de sus pasos).*

![Figura 10. Rejilla de horarios.](../img/captura-horarios.png)

*Figura 10. Rejilla de horarios con la edición de sesiones y el panel de conflictos.*

## 6.4. Módulo académico: evaluación, asistencia y tareas

**Propósito.** Dar soporte al trabajo diario del profesorado con sus clases. **Acceso:** `admin` y `profesor` (rutas bajo `/academico`).

Desde la lista de sus clases/asignaciones, el profesorado accede a cada clase y dispone de:

- **Alumnado**: listado y ficha individual del alumno, con **observaciones** académicas y **recuperaciones**.
- **Tareas/actividades**: creación, edición y eliminación de tareas evaluables, organizadas por **categorías de evaluación** (por ejemplo, exámenes, proyectos, tareas).
- **Calificaciones**: una **rejilla de notas** que permite tanto el guardado masivo como la **edición celda a celda** (`/calificaciones/celda`), pensada para una introducción ágil de las notas.
- **Asistencia**: registro de sesiones de asistencia con estados (presente, ausente, retraso, justificada), con posibilidad de **editar** sesiones anteriores y **exportar** los datos.
- **Evaluación**: posibilidad de **cerrar y reabrir** la evaluación, además de **resúmenes** e **informes** exportables.

![Figura 11. Rejilla de calificaciones.](../img/captura-calificaciones.png)

*Figura 11. Rejilla de calificaciones de una clase.*

![Figura 12. Registro de asistencia.](../img/captura-asistencia.png)

*Figura 12. Hoja de registro de asistencia.*

## 6.5. Registro de alumnado

**Propósito.** Gestión administrativa del alumnado. **Acceso:** `admin` y `secretaria` (rutas bajo `/reg-alumnos`).

Este módulo, orientado a la secretaría, permite **registrar nuevo alumnado**, consultar y **editar** su ficha, **imprimir** una versión para archivo y **exportar** el registro a CSV. El alumnado puede **archivarse** y **reactivarse** (en lugar de eliminarse, preservando su histórico), y puede **matricularse** en un grupo de un curso académico (`/reg-alumnos/matriculas`).

![Figura 13. Registro de alumnado.](../img/captura-alumnado.png)

*Figura 13. Registro de alumnado con las acciones de alta, edición y archivado.*

## 6.6. Incidencias

**Propósito.** Registrar y dar seguimiento a las incidencias técnicas del centro (equipos, aulas, conexiones…). **Acceso:** cualquier usuario autenticado (rutas bajo `/incidencias`).

Cualquier miembro del personal puede **crear una incidencia** indicando título, descripción, ubicación y prioridad. Sobre cada incidencia se puede **editar** la información, **cambiar su estado** (abierta, en proceso, resuelta) y **asignarla** a un responsable. Cada uno de estos cambios se anota en una **tabla de historial** (`incident_history`) junto con su autor y su fecha, lo que ofrece una trazabilidad completa del ciclo de vida de la incidencia.

![Figura 14. Detalle de una incidencia.](../img/captura-incidencia.png)

*Figura 14. Detalle de una incidencia con su historial de cambios.*

## 6.7. Partes de conducta

**Propósito.** Documentar los partes disciplinarios o de convivencia del alumnado. **Acceso:** `admin`, `profesor` y `secretaria` (rutas bajo `/partes`).

El funcionamiento es análogo al de las incidencias: se **crea un parte** asociado a un alumno (con tipo —conducta, retraso, convivencia…—, descripción y medidas adoptadas), se puede **editar** y **cambiar su estado** (pendiente, revisado, cerrado), y todo queda registrado en un **historial** (`part_history`). La separación entre incidencias (técnicas) y partes (de alumnado) responde a que son procesos distintos con destinatarios y permisos diferentes.

![Figura 15. Creación de un parte.](../img/captura-parte.png)

*Figura 15. Formulario de creación de un parte de conducta.*

## 6.8. Comunicados

**Propósito.** Difundir avisos a todo el personal. **Acceso:** lectura y creación para cualquier usuario autenticado; el borrado queda reservado a `admin` (rutas bajo `/comunicados`).

Permite **publicar comunicados** (título y contenido) y **listarlos y consultarlos**. Su rasgo distintivo es el **seguimiento de lectura**: el sistema registra qué usuarios han leído cada comunicado (`announcement_reads`), lo que permite saber el alcance real de un aviso —algo imposible con el correo o la mensajería informal—.

![Figura 16. Listado de comunicados.](../img/captura-comunicados.png)

*Figura 16. Listado de comunicados con indicador de leído/no leído.*

## 6.9. Mensajería interna

**Propósito.** Comunicación directa entre el personal. **Acceso:** cualquier usuario autenticado (rutas bajo `/mensajeria`).

Ofrece **conversaciones privadas** (uno a uno) y **grupos**. Sobre los grupos se dispone de una gestión completa: **edición** de los datos del grupo, **añadir y quitar participantes**, **promover o revocar administradores**, **transferir la propiedad** y **cerrar o reabrir** el grupo. Las conversaciones pueden **archivarse y desarchivarse**, y existe un **contador de mensajes no leídos** (`/mensajeria/unread/count`) que se refleja en la navegación.

El envío de mensajes (`/mensajeria/:id/mensajes`) se integra con el sistema de **tiempo real** (apartado 6.11): cuando alguien envía un mensaje, los destinatarios lo reciben al instante sin recargar la página.

![Figura 17. Mensajería interna.](../img/captura-mensajeria.png)

*Figura 17. Conversación de mensajería con la lista de chats y el panel de conversación.*

## 6.10. Calendario, agenda y horarios

**Propósito.** Planificación temporal. **Acceso:** cualquier usuario autenticado; la gestión de eventos del centro y de horarios queda reservada a `admin` (rutas bajo `/calendario`).

El módulo combina tres elementos:

- **Agenda** (basada en FullCalendar): una vista de calendario que reúne, a través de un *feed* de eventos, tanto los **eventos del centro** como los **personales**, con creación rápida y **preferencias** de visualización por usuario.
- **Eventos del centro** (solo `admin`): reuniones, evaluaciones, reservas de espacios, etc., visibles para todo el personal.
- **Eventos personales**: cada usuario gestiona sus propios eventos privados.
- **Horario** (`/calendario/horario`): cada usuario consulta su horario; la administración gestiona los bloques horarios del personal.

![Figura 18. Agenda y calendario.](../img/captura-agenda.png)

*Figura 18. Vista de la agenda con eventos del centro y personales.*

## 6.11. Notificaciones y mensajería en tiempo real

**Propósito.** Mantener la interfaz actualizada sin recargas. Se apoya en **Pusher**.

El sistema define un **canal privado por usuario** (`private-user-<id>`). Cuando el cliente se conecta, solicita autorización al servidor (`POST /realtime/auth`), que solo concede el acceso al canal propio del usuario autenticado —comprobando que el nombre del canal coincide exactamente con su identificador—; así, ningún usuario puede suscribirse al canal de otro. A partir de ahí, el servidor **publica eventos** hacia los canales de los usuarios implicados, y el cliente los procesa para actualizar los contadores y los listados en tiempo real. Si la configuración de Pusher no está presente, la aplicación sigue funcionando con normalidad (degradación elegante), simplemente sin actualización instantánea.

> **Ejemplo de flujo (envío de un mensaje).** Una profesora escribe a un compañero y envía el mensaje (`POST /mensajeria/:id/mensajes`). El servidor valida y **guarda el mensaje** en la base de datos y, a continuación, **publica el evento `message:new`** —con el contenido, el remitente y la conversación— en el canal privado del destinatario. El navegador del destinatario, que está suscrito a su canal, recibe el evento al instante y muestra el mensaje y el aviso de no leído **sin recargar la página**. De forma análoga se notifican otros sucesos, como la creación de una conversación (`conversation:new`).

La publicación de eventos se concentra en una única función, que además contempla la **degradación elegante** cuando el servicio no está configurado:

![Código 2. Publicación de eventos en tiempo real.](../img/codigo-realtime.png)

*Código 2. Publicación de eventos a los canales privados de los destinatarios (`realtime.service.js`).*

El **centro de notificaciones** de la barra superior (`/dashboard/notificaciones`) reúne los avisos relevantes para el usuario.

![Figura 19. Notificaciones en tiempo real.](../img/captura-notificaciones.png)

*Figura 19. Centro de notificaciones y contador de mensajes no leídos en la barra superior.*

## 6.12. Panel de dirección

**Propósito.** Ofrecer al equipo directivo una visión agregada del centro. **Acceso:** usuarios con el permiso `canViewManagementDashboard` (ruta `/direccion`).

A diferencia de los demás módulos, el acceso no depende del rol sino de un **permiso específico** que la administración concede por usuario. El panel reúne **indicadores agregados** del estado del centro y los presenta con **visualizaciones gráficas** (Chart.js), de modo que la dirección pueda hacerse una idea rápida de la situación.

![Figura 20. Panel de dirección.](../img/captura-direccion.png)

*Figura 20. Panel de dirección con sus gráficos e indicadores.*

## 6.13. Configuración del centro (identidad visual)

**Propósito.** Personalizar la identidad visual de la aplicación. **Acceso:** solo `admin` (ruta `/admin/centro`).

Permite establecer el **nombre del centro** y subir su **logotipo** y su **favicon** (con validación de tipo y tamaño mediante `multer`). Estos recursos se guardan en la base de datos y se sirven mediante rutas versionadas (`/centro/logo/v/:version`, `/centro/favicon/v/:version`), de forma que el navegador pueda cachearlos y, a la vez, refrescarlos cuando cambian. Así, la herramienta se adapta a la imagen de cualquier centro sin tocar el código.

![Figura 21. Configuración del centro.](../img/captura-centro.png)

*Figura 21. Pantalla de configuración del centro con la previsualización del logotipo.*

## 6.14. Panel principal (*dashboard*)

Al iniciar sesión, el usuario llega al **panel principal** (`/dashboard`), que actúa como punto de entrada: resume la información más relevante para el usuario y da acceso a los distintos módulos a través de la navegación lateral, adaptada a su rol y permisos (véase la Figura 6).
