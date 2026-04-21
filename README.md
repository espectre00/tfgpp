# Panel Interno del Centro

Aplicacion web interna para profesorado y administracion de un centro educativo.
Esta construida como backoffice SSR clasico con Node.js + Express + EJS + Postgres,
organizada por capas (routes/controllers/services/models/views).

## Estado actual (abril 2026)

- Rediseño visual aplicado y unificado en:
  - Dashboard
  - Usuarios
  - Incidencias
  - Comunicados
  - Mensajeria
  - Academico
- Modulo Academico evolucionado a enfoque `clase/materia` (`classId`) con compatibilidad legacy.
- Asistencia integrada dentro de Academico (sesiones + registros + resumenes).
- Workspace docente en `/academico` con selector curso -> asignaturas sin recarga completa del panel.
- Calendario de agenda rehecho con `FullCalendar`:
  - vista mensual y semanal real
  - preview rapido de eventos
  - creacion rapida desde el propio calendario
  - mezcla de eventos personales y globales con permisos por rol
- Mensajeria en tiempo real con Pusher:
  - envio de mensajes sin recarga (AJAX/fetch)
  - recepcion de mensajes al instante
  - popup interno global en cualquier pagina
  - actualizacion realtime de la bandeja (nuevos chats + movimientos por ultimo mensaje)

## Caracteristicas principales

- Autenticacion por usuario o email, sesiones persistentes y logout.
- Dashboard operativo orientado al dia a dia docente:
  - mensajes pendientes
  - ultimos comunicados
  - agenda del dia
  - incidencias relevantes
- Incidencias internas con filtros, detalle, edicion y cambio de estado.
- Comunicados internos con busqueda, detalle, edicion y borrado restringido a admin.
- Usuarios (admin): alta, edicion, activacion/desactivacion, rol y reset de contraseña.
- Mensajeria interna en tiempo real: conversaciones privadas y grupos con control de participantes, popup interno global y bandeja viva.
- Calendario integrado:
  - resumen en `/calendario`
  - agenda real en `/calendario/agenda`
  - horario docente en `/calendario/horario`
  - eventos personales y globales del centro en la misma vista de agenda
- Gestion academica docente:
  - panel global y workspace por clase
  - alumnado
  - actividades evaluables
  - calificaciones
  - modelo de evaluacion con ponderaciones
  - asistencia por sesion

## Stack tecnico

- Node.js (>= 18)
- Express.js
- EJS + express-ejs-layouts
- Postgres (`pg`)
- Sesiones: `express-session` + `connect-pg-simple`
- Seguridad y utilidades: `helmet`, `morgan`, `express-validator`, `bcrypt`
- Calendario UI: `fullcalendar`
- Realtime: `pusher` + `pusher-js`
- UI: CSS propio + Tailwind CSS + daisyUI

## Estructura del proyecto

```text
.
├─ data/
├─ src/
│  ├─ config/
│  ├─ controllers/
│  ├─ database/
│  ├─ middleware/
│  ├─ models/
│  ├─ public/
│  │  ├─ css/
│  │  ├─ img/
│  │  └─ js/
│  ├─ routes/
│  ├─ services/
│  ├─ validators/
│  └─ views/
├─ docs/
├─ .env.example
├─ package.json
├─ tailwind.config.js
└─ server.js
```

## Rutas principales

- Auth: `/login`, `/logout`
- Dashboard: `/dashboard`
- Incidencias: `/incidencias`
- Comunicados: `/comunicados`
- Mensajeria: `/mensajeria`
- Calendario:
  - `/calendario`
  - `/calendario/agenda`
  - `/calendario/horario`
- Usuarios (admin): `/usuarios`
- Academico:
  - Global: `/academico`
  - Clases (ruta nueva): `/academico/clases/:classId/...`
  - Legacy compatible: `/academico/asignaciones/:assignmentId/...`

### Rutas academicas activas (clases)

- `GET /academico/clases/:classId`
- `GET /academico/clases/:classId/resumen`
- `GET /academico/clases/:classId/alumnos`
- `GET /academico/clases/:classId/tareas`
- `GET /academico/clases/:classId/tareas/nueva`
- `POST /academico/clases/:classId/tareas`
- `GET /academico/clases/:classId/tareas/:taskId/editar`
- `POST /academico/clases/:classId/tareas/:taskId`
- `POST /academico/clases/:classId/tareas/:taskId/eliminar`
- `GET /academico/clases/:classId/calificaciones`
- `POST /academico/clases/:classId/calificaciones`
- `GET /academico/clases/:classId/asistencia`
- `GET /academico/clases/:classId/asistencia/nueva`
- `POST /academico/clases/:classId/asistencia`
- `GET /academico/clases/:classId/asistencia/:sessionId`
- `POST /academico/clases/:classId/asistencia/:sessionId`
- `GET /academico/clases/:classId/configuracion`
- `POST /academico/clases/:classId/categorias`
- `POST /academico/clases/:classId/categorias/:categoryId`
- `POST /academico/clases/:classId/categorias/:categoryId/eliminar`

## Instalacion local

1) Instalar dependencias

```bash
npm install
```

2) Crear entorno

En PowerShell:

```powershell
Copy-Item .env.example .env
```

3) Inicializar datos de demo

```bash
npm run seed
```

4) Compilar estilos

```bash
npm run css:build
```

5) Levantar aplicacion

```bash
npm run dev
```

Disponible por defecto en `http://localhost:3000`.

## Scripts npm

- `npm run dev`: servidor con nodemon
- `npm start`: servidor en modo normal
- `npm run seed`: reinicia DB con datos de ejemplo
- `npm test`: suite de integracion HTTP para auth, permisos, comunicados, incidencias y `Reg. Alumnos`
- `npm run test:integration`: alias explicito de la suite de integracion
- `npm run smoke:postgres`: smoke amplio contra Postgres con datos demo
- `npm run css:build`: compila Tailwind
- `npm run css:watch`: compila Tailwind en watch

## Tests automatizados

La base automatizada actual usa `node:test` y levanta la aplicacion real contra la base configurada en `.env`.

- `npm test`
  - valida login y proteccion de rutas privadas
  - comprueba permisos por rol en `usuarios`, `Reg. Alumnos` y `Config. academica`
  - cubre validaciones 422 de formularios sensibles
  - recorre happy path de `comunicados`
  - recorre happy path basico de `Reg. Alumnos`
- `npm run smoke:postgres`
  - ejecuta un recorrido mas grande entre modulos
  - es util como comprobacion manual amplia, pero depende mas del seed/demo disponible

En este entorno la suite de `node:test` se ejecuta con `--test-isolation=none` para evitar problemas de `spawn EPERM`.

## Scripts auxiliares de base de datos

Se ejecutan directamente con `node`:

- `node src/database/grant-admin-academic.js`
  - asigna al admin todas las combinaciones grupo x asignatura (si no existen)
- `node src/database/check-admin-academic.js`
  - muestra por consola la carga academica actual del admin
- `node src/database/make-admin-courses-distinct.js`
  - deja asignaturas diferenciadas por curso para probar el selector del workspace

## Variables de entorno

Definidas en `.env.example`:

Obligatorias:

- `PORT`
- `NODE_ENV`
- `APP_NAME`
- `SESSION_SECRET`
- `DATABASE_URL`
- `DATABASE_DIRECT_URL`

Opcionales de base de datos/sesion:

- `DATABASE_POOL_MAX`
- `SESSION_DATABASE_URL`
- `SESSION_DATABASE_POOL_MAX`
- `SESSION_TABLE`
- `DATABASE_SSL`

Opcionales de documentacion/operativa:

- `SUPABASE_PROJECT_REF`

Realtime (Pusher, recomendado en Vercel):

- `PUSHER_APP_ID`
- `PUSHER_KEY`
- `PUSHER_SECRET`
- `PUSHER_CLUSTER`

Si no se configuran las variables de Pusher, la mensajeria sigue funcionando pero sin eventos realtime.

## Despliegue en Vercel (resumen)

- Configura en Vercel las mismas variables de entorno de `.env.example`.
- Para realtime, asegurate de definir `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER`.
- Tras cambiar variables, fuerza un nuevo deploy para aplicar configuracion.

## Credenciales de demo

- Administrador
  - Usuario: `admin`
  - Email: `admin@centro.local`
  - Password: `Admin1234`

- Profesorado
  - `mlopez` / `mlopez@centro.local` / `Profesor1234`
  - `agarcia` / `agarcia@centro.local` / `Profesor1234`
  - `lsanchez` / `lsanchez@centro.local` / `Profesor1234`

## Base de datos

El esquema incluye, entre otras, estas tablas:

- `users`, `incidents`, `announcements`
- `conversations`, `conversation_participants`, `messages`
- `general_events`, `personal_events`, `schedule_blocks`
- `academic_groups`, `academic_subjects`, `teaching_assignments`
- `students`, `group_students`
- `evaluation_categories`, `evaluation_tasks`, `student_grades`
- `attendance_sessions`, `attendance_records`

## Seguridad y control de acceso

- Passwords hasheadas con `bcrypt`
- Rutas privadas protegidas por sesion
- Restricciones por rol (`admin` / `profesor` / `secretaria`)
- Validacion server-side en formularios
- Control de acceso en conversaciones de mensajeria
- Rehidratacion de usuario de sesion contra DB para evitar sesiones obsoletas tras reseed

## Academico: documentacion y estado

- Documento funcional/tecnico: `docs/modulos/academico/ACADEMICO_REDISENO.md`
- Implementado actualmente:
  - panel academico global y workspace clase/materia
  - resumen de clase
  - alumnado (listado)
  - actividades evaluables
  - calificaciones
  - modelo de evaluacion
  - asistencia integrada
- Pendiente en roadmap:
  - informes de clase
  - ficha individual de alumno
  - mejoras adicionales de reporting/exportacion

## Planificacion TFG (configuracion academica)

- Roadmap tecnico por sprints: `docs/config-academica/CONFIGURACION_ACADEMICA_ROADMAP_SPRINTS.md`
- Version corta para presentacion: `docs/config-academica/CONFIGURACION_ACADEMICA_PRESENTACION_TFG.md`
- Checklist operativo de ejecucion: `docs/config-academica/CONFIGURACION_ACADEMICA_CHECKLIST_EJECUCION.md`

## Notas importantes

- `npm run seed` borra y recrea datos de demo.
- Este proyecto esta preparado para entorno local o red interna educativa.
- Documentacion tecnica de mensajeria realtime: `docs/modulos/mensajeria/mensajeria-realtime-vercel-pusher.md`.

## Trabajo en varios equipos (recomendado)

Usa Git con remoto privado (GitHub/GitLab/Bitbucket).

`.gitignore` recomendado minimo:

```gitignore
node_modules/
.env
data/*.db
data/*.db-wal
data/*.db-shm
data/sessions.sqlite
src/public/css/tailwind.css
```

Flujo diario:

```bash
git add .
git commit -m "mensaje"
git push
```

En el otro equipo:

```bash
git pull
```
