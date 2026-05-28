# Panel Interno del Centro

Aplicación web interna para profesorado y administración de un centro educativo.
Está construida como backoffice SSR clásico con Node.js + Express + EJS + Postgres,
organizada por capas (routes/controllers/services/models/views).

## Estado actual (abril 2026)

- Rediseño visual aplicado y unificado en:
  - Dashboard
  - Usuarios
  - Incidencias
  - Comunicados
  - Mensajería
  - Académico
- Módulo Académico evolucionado a enfoque `clase/materia` (`classId`) con compatibilidad legacy.
- Asistencia integrada dentro de Académico (sesiones + registros + resúmenes).
- Workspace docente en `/academico` con selector curso -> asignaturas sin recarga completa del panel.
- Calendario de agenda rehecho con `FullCalendar`:
  - vista mensual y semanal real
  - preview rápido de eventos
  - creación rápida desde el propio calendario
  - mezcla de eventos personales y globales con permisos por rol
- Mensajería en tiempo real con Pusher:
  - envío de mensajes sin recarga (AJAX/fetch)
  - recepción de mensajes al instante
  - popup interno global en cualquier página
  - actualización realtime de la bandeja (nuevos chats + movimientos por último mensaje)

## Características principales

- Autenticación por usuario o email, sesiones persistentes y logout.
- Dashboard operativo orientado al día a día docente:
  - mensajes pendientes
  - últimos comunicados
  - agenda del día
  - incidencias relevantes
- Incidencias internas con filtros, detalle, edición y cambio de estado.
- Comunicados internos con búsqueda, detalle, edición y borrado restringido a admin.
- Usuarios (admin): alta, edición, activación/desactivación, rol y reset de contraseña.
- Mensajería interna en tiempo real: conversaciones privadas y grupos con control de participantes, popup interno global y bandeja viva.
- Calendario integrado:
  - resumen en `/calendario`
  - agenda real en `/calendario/agenda`
  - horario docente en `/calendario/horario`
  - eventos personales y globales del centro en la misma vista de agenda
- Gestión académica docente:
  - panel global y workspace por clase
  - alumnado
  - actividades evaluables
  - calificaciones
  - modelo de evaluación con ponderaciones
  - asistencia por sesión

## Stack técnico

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
- Mensajería: `/mensajeria`
- Calendario:
  - `/calendario`
  - `/calendario/agenda`
  - `/calendario/horario`
- Usuarios (admin): `/usuarios`
- Académico:
  - Global: `/academico`
  - Clases (ruta nueva): `/academico/clases/:classId/...`
  - Legacy compatible: `/academico/asignaciones/:assignmentId/...`

### Rutas académicas activas (clases)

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

## Instalación local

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

5) Levantar aplicación

```bash
npm run dev
```

Disponible por defecto en `http://localhost:3000`.

Comprobaciones rápidas útiles:

```bash
curl http://localhost:3000/health
```

## Scripts npm

- `npm run dev`: servidor con nodemon
- `npm start`: servidor en modo normal
- `npm run seed`: reinicia DB con datos de ejemplo
- `npm test`: suite de integración HTTP para auth, permisos, comunicados, incidencias y `Reg. Alumnos`
- `npm run test:integration`: alias explícito de la suite de integración
- `npm run smoke:postgres`: smoke amplio contra Postgres con datos demo
- `npm run lint`: comprobación básica de JavaScript sin formateo automático
- `npm run css:build`: compila Tailwind
- `npm run css:watch`: compila Tailwind en watch

## Tests automatizados

La base automatizada actual usa `node:test` y levanta la aplicación real contra la base configurada en `.env`.

Importante:

- la suite puede crear, editar y borrar datos en la base configurada
- no debe ejecutarse contra producción
- los tests nuevos deben limpiar todo lo que creen
- los helpers de integración reutilizan sesión y token CSRF para no saltarse seguridad real

- `npm test`
  - valida login y proteccion de rutas privadas
  - comprueba permisos por rol en `usuarios`, `Reg. Alumnos` y `Config. academica`
  - cubre validaciones 422 de formularios sensibles
  - recorre happy path de `comunicados`
  - recorre happy path basico de `Reg. Alumnos`
- `npm run smoke:postgres`
  - ejecuta un recorrido mas grande entre modulos
  - es útil como comprobación manual amplia, pero depende más del seed/demo disponible

En este entorno la suite de `node:test` se ejecuta con `--test-isolation=none` para evitar problemas de `spawn EPERM`.

## Scripts auxiliares de base de datos

Se ejecutan directamente con `node`:

- `node src/database/grant-admin-academic.js`
  - asigna al admin todas las combinaciones grupo x asignatura (si no existen)
- `node src/database/check-admin-academic.js`
  - muestra por consola la carga académica actual del admin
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

Opcionales de base de datos/sesión:

- `DATABASE_POOL_MAX`
- `SESSION_DATABASE_URL`
- `SESSION_DATABASE_POOL_MAX`
- `SESSION_TABLE`
- `TRUST_PROXY`
- `SESSION_COOKIE_SECURE`
- `SESSION_ROLLING`
- `DATABASE_SSL`

Opcionales de documentación/operativa:

- `SUPABASE_PROJECT_REF`

Realtime (Pusher, recomendado en Vercel):

- `PUSHER_APP_ID`
- `PUSHER_KEY`
- `PUSHER_SECRET`
- `PUSHER_CLUSTER`

Si no se configuran las variables de Pusher, la mensajería sigue funcionando pero sin eventos realtime.

Notas de seguridad y operativa:

- `SESSION_SECRET` es obligatorio cuando `NODE_ENV=production`
- en desarrollo existe fallback inseguro solo para no romper localhost, con warning en arranque
- `TRUST_PROXY=true` debe activarse cuando la app vaya detrás de proxy HTTPS
- `SESSION_COOKIE_SECURE=auto` deja cookie `secure` solo en producción; también acepta `true` y `false`
- existe CSP inicial compatible; incluye permisos temporales como `unsafe-inline` mientras la app siga usando scripts/estilos inline heredados
- CSRF está activo en rutas mutantes con sesión; formularios SSR y `fetch` autenticados deben enviar token

## Healthcheck

- `GET /health`
- devuelve estado JSON de aplicación y comprobación básica de base de datos
- pensado para validación local o futura monitorización de despliegue

## Nota Temporal Del Repositorio

Por comodidad de desarrollo entre varios PCs, este repositorio privado puede seguir versionando temporalmente:

- `.env`
- bases locales en `data/`
- sesiones locales

Esto no es válido para producción ni para una entrega final limpia.

Antes de producción o entrega final habrá que:

- rotar secretos
- sacar `.env` y `data/` del tracking
- añadir reglas completas a `.gitignore`
- revisar credenciales históricas
- limpiar historial si procede

## Despliegue en Vercel (resumen)

- Configura en Vercel las mismas variables de entorno de `.env.example`.
- Para realtime, asegúrate de definir `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER`.
- Tras cambiar variables, fuerza un nuevo deploy para aplicar configuración.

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
- Rutas privadas protegidas por sesión
- Restricciones por rol (`admin` / `profesor` / `secretaria`)
- Validación server-side en formularios
- Control de acceso en conversaciones de mensajería
- Rehidratación de usuario de sesión contra DB para evitar sesiones obsoletas tras reseed

## Académico: documentación y estado

- Documento funcional/técnico: `docs/modulos/academico/ACADEMICO_REDISENO.md`
- Implementado actualmente:
  - panel académico global y workspace clase/materia
  - resumen de clase
  - alumnado (listado)
  - actividades evaluables
  - calificaciones
  - modelo de evaluación
  - asistencia integrada
- Pendiente en roadmap:
  - informes de clase
  - ficha individual de alumno
  - mejoras adicionales de reporting/exportación

## Planificación TFG (configuración académica)

- Roadmap técnico por sprints: `docs/config-academica/CONFIGURACION_ACADEMICA_ROADMAP_SPRINTS.md`
- Versión corta para presentación: `docs/config-academica/CONFIGURACION_ACADEMICA_PRESENTACION_TFG.md`
- Checklist operativo de ejecución: `docs/config-academica/CONFIGURACION_ACADEMICA_CHECKLIST_EJECUCION.md`

## Notas importantes

- `npm run seed` borra y recrea datos de demo.
- Este proyecto está preparado para entorno local o red interna educativa.
- Documentación técnica de mensajería realtime: `docs/modulos/mensajeria/mensajeria-realtime-vercel-pusher.md`.

## Trabajo en varios equipos (recomendado)

Usa Git con remoto privado (GitHub/GitLab/Bitbucket).

`.gitignore` recomendado mínimo:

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
