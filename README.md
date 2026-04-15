# Panel Interno del Centro

Aplicacion web interna para profesorado y administracion de un centro educativo. Esta construida como backoffice SSR clasico (Node + Express + EJS + SQLite), con arquitectura por capas y modulos independientes para crecer sin mezclar responsabilidades.

## Caracteristicas principales

- Autenticacion por usuario o email, sesiones persistentes y logout.
- Dashboard operativo orientado al dia a dia docente:
  - mensajes pendientes,
  - ultimos comunicados,
  - agenda del dia (con prioridad a proximas horas),
  - incidencias relevantes.
- Incidencias internas con filtros, detalle, edicion y cambio de estado.
- Comunicados internos con busqueda, detalle, edicion y borrado restringido a admin.
- Usuarios (admin): alta, edicion, activacion/desactivacion, rol y reset de contraseña.
- Mensajeria interna: conversaciones privadas y grupos con control de participantes.
- Calendario:
  - general del centro,
  - personal por docente,
  - horario docente (gestion por admin).
- Gestion academica docente:
  - cursos y asignaciones,
  - alumnado,
  - tareas evaluables,
  - calificaciones,
  - categorias ponderadas,
  - resumen de resultados.

## Stack tecnico

- Node.js (>= 18)
- Express.js
- EJS + express-ejs-layouts
- SQLite (`sqlite3` + `sqlite`)
- Sesiones: `express-session` + `connect-sqlite3`
- Seguridad y utilidades: `helmet`, `morgan`, `express-validator`, `bcrypt`
- UI:
  - CSS base del proyecto,
  - Tailwind CSS,
  - daisyUI (integrado en pipeline de Tailwind)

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
- Calendario: `/calendario/general`, `/calendario/personal`, `/calendario/horario`
- Academico: `/academico`
- Usuarios (admin): `/usuarios`

## Instalacion local

1. Instalar dependencias

```bash
npm install
```

2. Crear entorno

En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

3. Inicializar datos de demo

```bash
npm run seed
```

4. Compilar estilos

```bash
npm run css:build
```

5. Levantar aplicacion

```bash
npm run dev
```

Disponible por defecto en `http://localhost:3000`.

## Scripts

- `npm run dev`: servidor con nodemon
- `npm start`: servidor en modo normal
- `npm run seed`: reinicia DB con datos de ejemplo
- `npm run css:build`: compila `src/public/css/tailwind.input.css` -> `src/public/css/tailwind.css`
- `npm run css:watch`: compila Tailwind en watch

## Variables de entorno

Definidas en `.env.example`:

- `PORT`
- `NODE_ENV`
- `APP_NAME`
- `SESSION_SECRET`
- `DB_PATH`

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

## Seguridad y control de acceso

- Passwords hasheadas con `bcrypt`
- Rutas privadas protegidas por sesion
- Restricciones por rol (`admin` / `profesor`)
- Validacion server-side en formularios
- Control de acceso en conversaciones de mensajeria

## Estado actual de UI

- Tema base activo: Nord (daisyUI + capas CSS propias)
- Navbar lateral con iconografia SVG
- Logo de marca en sidebar mediante imagen (`src/public/img/navbar-logo.png`)
- Topbar con accion de logout contextual en hover

## Notas importantes

- `npm run seed` borra y recrea datos de demo.
- Puede aparecer warning `DEP0169` asociado a dependencias de sesion SQLite en Node moderno; no bloquea la app.
- Este proyecto esta preparado para entorno local o red interna educativa.

## Trabajar desde casa y oficina sin copiar archivos manualmente

La forma correcta es usar Git con repositorio remoto privado (GitHub/GitLab/Bitbucket).

### 1) Crear `.gitignore` (obligatorio)

Guarda al menos esto:

```gitignore
node_modules/
.env
data/*.db
data/sessions.sqlite
src/public/css/tailwind.css
```

### 2) Inicializar y subir por primera vez

```bash
git init
git add .
git commit -m "Initial project"
git branch -M main
git remote add origin <URL_PRIVADA>
git push -u origin main
```

### 3) En el equipo de la oficina

```bash
git clone <URL_PRIVADA>
cd aplicacion
npm install
npm run css:build
```

Y crear `.env` local desde `.env.example`.

### 4) Flujo diario recomendado

- Antes de cambiar de equipo:

```bash
git add .
git commit -m "mensaje"
git push
```

- Al llegar al otro equipo:

```bash
git pull
```

### 5) Sobre "subir todo tal cual"

Se puede, pero no es recomendable subir `node_modules`, `.env` o `.db` al remoto.
Si quieres exactamente el mismo estado de datos entre equipos, lo ideal es:

- migrar a DB remota compartida, o
- aceptar sincronizar el `.db` por otro canal controlado.
