# REVIEW ACIDA — `smr-centro-backoffice`

## Lo que está bien (spoiler: es poco)

**La estructura MVC**. Controller → Service → Model → Validator está bien separado. Para alguien aprendiendo, tener esto claro desde el principio es genuinamente impresionante. La mayoría de proyectos "vibecodeados" son un solo archivo de 5000 líneas.

**21 migraciones SQL**. Eso es profesional de verdad. Tienes un historial de base de datos trazable. Chapó.

**19 tests de integración**. Otro punto que casi nadie hace cuando está aprendiendo.

**Usas Helmet, bcrypt, sesiones en PostgreSQL**. Seguridad básica cubierta.

**El diseño visual**. El sistema Nord con daisyUI quedó bien. El toggle de dark mode funciona.

Ahora vamos al infierno.

---

## 1. Teniente, ha habido un accidente nuclear

### `academic-config.controller.js` — **3066 líneas**
### `academic-config.service.js` — **3593 líneas**

Esto no es un controller. Es una novela de Dostoyevski. Un solo archivo maneja: años académicos, etapas, niveles, grupos, asignaturas del catálogo, ofertas formativas, group-subjects, teacher assignments, tutorías, franjas horarias, aulas, sesiones de horario, celdas del grid, autogeneración, conflictos de planificación, checklist, estados del curso, auditoría...

Tío, esto deberían ser al menos **8 controllers separados** y **8 servicios separados**. Ahora mismo tienes un God Object de manual de antipatrones. Si metes un bug en la línea 2500, disfruta debuggeando.

Y lo peor: cada función CRUD es **exactamente igual que la anterior** pero con nombres de variables distintos. Es copy-paste industrial. Podrías abstraer un CRUD genérico en 100 líneas y ahorrarte 2500.

```js
// Lineas 63-113 de academic-config.controller.js
// Esto son 50 lineas de if-else para mapear constraints de BD a campos.
// CADA VEZ que añades una constraint, tienes que añadir otra rama.
// Esto se pudre solo.
if (message.includes('academic_years_name_key')) {
  return { field: 'name', message: 'Ya existe un curso escolar con ese nombre.' };
}
if (message.includes('academic_stages_academic_year_id_code_key')) {
  return { field: 'code', message: 'Ya existe una etapa con ese código...' };
}
// ... 20 ramas más iguales
```

---

## 2. La sidebar duplicada TRES VECES

`src/views/partials/sidebar.ejs` — **270 líneas** que son básicamente:

- Sidebar para admin (líneas 42-127)
- Sidebar para secretaria (líneas 128-184)  
- Sidebar para profesor (líneas 185-242)

Los tres bloques son **idénticos en un 90%** con dos o tres diferencias de roles. Esto es copy-paste terminal. Se soluciona con:

```js
const navItems = [
  { href: '/comunicados', icon: 'campaign', label: 'Comunicados', roles: ['admin','secretaria','profesor'] },
  { href: '/incidencias', icon: 'report_problem', label: 'Incidencias', roles: ['admin','secretaria','profesor'] },
  // ...
];
```

Un bucle y fuera. 270 líneas → 50.

Consejo: **Si te ves copiando y pegando más de 3 veces, estás haciendo algo mal.**

---

## 3. El CSS es un monstruo de Frankenstein

```
src/public/css/
├── styles.css           (importa todo)
├── tailwind.input.css   (1450 líneas)
├── tailwind.css         (compilado)
├── base.css, shell.css, components.css, forms.css, tables.css, night.overrides.css
└── pages/ (11 archivos más)
```

Tienes **23 archivos CSS**. Algunos tienen 10 líneas. Otros 1450. `tailwind.input.css` mezcla el design system, utilidades, componentes, layouts, responsive... todo en el mismo archivo. Y luego tienes `base.css`, `components.css`, `shell.css` por separado que hacen básicamente lo mismo pero en otra parte.

O consolidas todo de verdad, o lo separas de verdad. Ahora mismo es lo peor de los dos mundos.

Y NO tienes un bundler. Los imports de CSS se resuelven en runtime. Sin PostCSS más allá de Tailwind. Sin minificación. Sin purging real (solo el que Tailwind hace).

---

## 4. El JS del cliente es una máquina del tiempo a 2012

`src/public/js/app.js` — **2227 líneas** de vanilla JS.

```js
const item = document.createElement('a');
item.className = 'dashboard-notification-item';
item.href = href;

const iconWrapper = document.createElement('div');
iconWrapper.className = `dashboard-notification-item-icon ${toneClass}`;

const iconElement = document.createElement('span');
// ...
iconWrapper.appendChild(iconElement);

const copyWrapper = document.createElement('div');
// ... 2000 líneas más de esto
```

No tienes React. No tienes Vue. No tienes Svelte. Ni siquiera tienes jQuery (que al menos te ahorraría la mitad del código). Es `document.createElement` y `appendChild` para **TODO**. Esto es exactamente como se programaba en 2010 antes de que existieran los frameworks.

Para un proyecto de este tamaño, o metes un frontend framework ligero (Alpine.js, Petite-Vue, HTMX), o al menos usas template literals con `insertAdjacentHTML`. Pero NO manual DOM building en 2026.

---

## 5. SQLite disfrazado de PostgreSQL

```js
// connection.js línea 33
function convertPlaceholders(sql) {
  let parameterIndex = 0;
  return sql.replace(/\?/g, () => `$${++parameterIndex}`);
}
```

Esto es una chapuza enorme. Estás escribiendo SQL con placeholders `?` al estilo SQLite y luego haciendo regex replace global para convertirlos a `$1, $2, $3...` de PostgreSQL. ¿Por qué? Porque **claramente empezaste este proyecto con SQLite** y luego hiciste port a PostgreSQL. El adaptador es una prótesis.

El problema no es que no funcione (funciona). El problema es que cualquier `?` dentro de un string literal en SQL (ej: `WHERE name = '¿qué?'`) se va a corromper. Y lo sabes, por eso no pones interrogaciones en tus datos.

---

## 6. Fotos de perfil en base64 dentro de la base de datos

```js
// user.model.js línea 232
async function updateUserProfilePhoto(id, profilePhotoMimeType, profilePhotoData) {
  await db.run(
    `UPDATE users SET profile_photo_mime_type = ?, profile_photo_data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    [profilePhotoMimeType, profilePhotoData, id]
  );
}
```

Hermano. Estás metiendo **datos binarios codificados en base64** directamente en PostgreSQL. Esto:
- Infla la base de datos un ~33% (el overhead de base64)
- Destroza el rendimiento de cualquier query que toque la tabla `users`
- No se puede cachear con CDN
- Hace que cada carga de página que muestre una foto de perfil tenga que pasar por Express → leer de BD → decodificar

La solución: guarda las imágenes en el sistema de archivos o en Supabase Storage y solo guarda la ruta en la BD. Ya usas Supabase, **tienes Storage integrado**. Úsalo.

---

## 7. Vulnerabilidades de seguridad

- **Sin rate limiting** en `/login`. Si quiero brute-forcer contraseñas, puedo hacer 10.000 requests por minuto y no hay nada que me detenga.
- **Sin CSRF tokens** en formularios. SameSite Lax te salva parcialmente, pero no es suficiente para formularios POST.
- **El error middleware escupe `error.message` en development**. Si el error es de base de datos, estás filtrando nombres de tablas, columnas, y posiblemente datos. `error.middleware.js:27` — peligro.
- `SESSION_SECRET` tiene fallback `'desarrollo-no-seguro'` en `session.js:46`. Si alguien olvida configurarlo en producción, todas las sesiones son forgeables.

---

## 8. La semilla es un monolito de 1471 líneas

`src/database/seed.js` hace TRUNCATE de TODAS las tablas y luego inserta datos "a pelo". No es idempotente, no se puede ejecutar parcialmente, y si falla en la línea 1200, toda la transacción hace rollback y te quedas sin datos. No hay factory functions reutilizables. Es un script procedural gigante.

---

## 9. No hay TypeScript

0 tipos. Cero. Programar un sistema de este tamaño sin tipos es jugar a la ruleta rusa con cada refactor. Un typo en `profilePhotoUrl` vs `profile_photo_url` y explota en runtime sin que te enteres hasta que un usuario se queja.

---

## 10. Las rutas "legacy" que no son legacy

```js
// academic.controller.js línea 34
function isLegacyAcademicRoute(req) {
  return String(req.originalUrl || req.url || '').startsWith('/academico/asignaciones/');
}
```

Esto está **esparcido por todo el controller**. Cada función comprueba si viene de una ruta legacy y genera URLs diferentes. ¿Legado de qué? ¡Si no has lanzado esto a producción todavía! Borra las rutas legacy y punto. O mejor, pon un redirect 301 desde las viejas a las nuevas y limpia el controller.

---

## Resumen ejecutivo

| Área | Nota | Por qué |
|------|------|---------|
| Arquitectura | 6/10 | MVC bien, pero God Objects aniquilan la mantenibilidad |
| Código backend | 5/10 | Copy-paste masivo, sin abstracciones, archivos de 3000+ líneas |
| Frontend JS | 2/10 | Vanilla DOM sin framework en 2026 es masoquismo |
| CSS | 4/10 | Fragmentado, sin bundler real, 23 archivos sin criterio claro |
| Base de datos | 5/10 | Migraciones bien, pero SQLite-wrapped-as-Postgres y base64 en BD son pecados |
| Seguridad | 4/10 | Lo básico, pero sin rate limiting, CSRF, ni secret management real |
| Tests | 7/10 | 19 tests de integración está MUY bien para un aprendiz |
| Mantenibilidad | 3/10 | Si vuelves en 3 meses no vas a entender ni tu propio código |

---

# Plan de migración a Angular

## Arquitectura objetivo

```
smr-centro-backoffice/
├── backend/                          # API REST en Express (se mantiene)
│   ├── src/
│   │   ├── controllers/              # Solo lógica HTTP, sin vistas
│   │   ├── services/                 # Lógica de negocio intacta
│   │   ├── models/                   # Acceso a datos intacto
│   │   ├── middleware/               # Auth, roles, error (se mantiene)
│   │   ├── routes/                   # Se convierten a API REST (JSON)
│   │   └── validators/               # Validaciones de entrada
│   └── ...
├── frontend/                         # Nueva app Angular
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/                 # Singleton services, guards, interceptors
│   │   │   │   ├── auth/             # AuthService, AuthGuard, RoleGuard
│   │   │   │   ├── http/             # HTTP interceptors (JWT, error handling)
│   │   │   │   ├── realtime/         # Pusher service wrapper
│   │   │   │   └── models/           # Interfaces TypeScript para cada entidad
│   │   │   ├── features/             # Módulos lazy-loaded por funcionalidad
│   │   │   │   ├── dashboard/
│   │   │   │   ├── academic/
│   │   │   │   │   ├── workspace/    # Vista del profesor
│   │   │   │   │   └── config/       # Configuración académica (admin)
│   │   │   │   │       ├── courses/
│   │   │   │   │       ├── structure/
│   │   │   │   │       ├── subjects/
│   │   │   │   │       ├── teaching/
│   │   │   │   │       ├── timetable/
│   │   │   │   │       ├── conflicts/
│   │   │   │   │       └── checklist/
│   │   │   │   ├── announcements/
│   │   │   │   ├── incidents/
│   │   │   │   ├── parts/
│   │   │   │   ├── messaging/
│   │   │   │   ├── calendar/
│   │   │   │   ├── students/
│   │   │   │   ├── users/
│   │   │   │   └── center-settings/
│   │   │   └── shared/               # Componentes reutilizables
│   │   │       ├── components/       # Tablas, formularios, modales, stat-cards
│   │   │       ├── directives/
│   │   │       └── pipes/
│   │   ├── assets/                   # Imágenes, fuentes
│   │   └── styles/                   # Estilos globales (se migra Tailwind)
│   ├── angular.json
│   ├── package.json
│   └── tsconfig.json
├── supabase/
│   └── migrations/                   # Sin cambios
└── tests/                            # Tests e2e con Playwright/Cypress
```

## Fase 1: Preparación del backend (2-3 semanas)

### 1.1 Convertir Express a API REST pura

Actualmente Express renderiza vistas EJS y sirve assets estáticos. Hay que convertirlo en una API REST que solo devuelva JSON.

**Cambios necesarios:**

- **Eliminar `express-ejs-layouts` y todas las vistas EJS.** Toda respuesta `res.render()` se convierte en `res.json()`.
- **Eliminar `connect-livereload` y el servidor livereload.** Angular tiene su propio dev server con HMR.
- **Añadir JWT además de sesiones.** Las sesiones con cookies funcionan mal en SPAs. Se añade JWT (access token + refresh token) usando `jsonwebtoken`. El flujo:
  ```
  POST /api/auth/login  →  { accessToken, refreshToken }
  Todas las peticiones llevan  Authorization: Bearer <accessToken>
  ```
- **Migrar `locals.middleware.js` a endpoints dedicados:**
  ```
  GET /api/me                    → datos del usuario actual
  GET /api/me/navigation-counts  → contadores de sidebar/topbar
  GET /api/me/notifications      → notificaciones de topbar
  GET /api/center-settings       → configuración del centro (pública)
  ```
- **Añadir CORS.** `cors` middleware configurado para el dominio de desarrollo (`localhost:4200`).
- **Prefix todo con `/api/`.** El router principal monta todo bajo `/api`:
  ```
  /api/auth/login
  /api/auth/logout
  /api/academico/clases/:classId/alumnos
  /api/admin/config-academica/estructura/etapas
  ...
  ```

### 1.2 Partir `academic-config` en módulos independientes

```
backend/src/
├── controllers/
│   ├── academic-config/
│   │   ├── courses.controller.js
│   │   ├── structure.controller.js
│   │   ├── subjects.controller.js
│   │   ├── teaching.controller.js
│   │   ├── timetable.controller.js
│   │   ├── conflicts.controller.js
│   │   ├── checklist.controller.js
│   │   └── audit.controller.js
├── services/
│   ├── academic-config/
│   │   ├── courses.service.js
│   │   ├── structure.service.js
│   │   ├── subjects.service.js
│   │   ├── teaching.service.js
│   │   ├── timetable.service.js
│   │   ├── conflicts.service.js
│   │   └── checklist.service.js
├── routes/
│   ├── academic-config/
│   │   ├── courses.routes.js
│   │   ├── structure.routes.js
│   │   ├── subjects.routes.js
│   │   ├── teaching.routes.js
│   │   ├── timetable.routes.js
│   │   ├── conflicts.routes.js
│   │   └── checklist.routes.js
```

**Cada archivo no debe superar las 400 líneas.** Si un controller supera eso, se parte más.

### 1.3 Migrar fotos de perfil a Supabase Storage

```
POST /api/me/photo  →  multer recibe el archivo → supabase.storage.upload('avatars/userId.jpg')
GET  /api/users/:id/photo  →  redirect a la URL pública de Supabase Storage
```

Se elimina la columna `profile_photo_data` de la tabla `users` (nueva migración). Solo se guarda `profile_photo_url`.

### 1.4 Eliminar rutas legacy

Redirigir `/academico/asignaciones/:id/*` → `/academico/clases/:id/*` con HTTP 301. Eliminar toda la lógica `isLegacyAcademicRoute()` del controller.

### 1.5 Añadir seguridad faltante

- `express-rate-limit` en `/api/auth/login`: máximo 5 intentos por IP cada 15 minutos.
- CSRF deja de ser un problema con JWT + Angular (Angular añade `X-XSRF-TOKEN` automáticamente si usas cookies).
- Validar variables de entorno al arrancar con `joi` o `zod`.
- Quitar el fallback de `SESSION_SECRET`. Si no está definida, la app no arranca.

---

## Fase 2: Setup de Angular (1 semana)

### 2.1 Crear el proyecto

```bash
ng new frontend --routing --style=scss --ssr=false
```

### 2.2 Dependencias a instalar

```json
{
  "dependencies": {
    "@angular/animations": "^18",
    "@angular/cdk": "^18",           // Componentes de Material
    "@angular/material": "^18",      // UI components (tablas, diálogos, form fields, snackbar)
    "@fullcalendar/angular": "^6",   // Calendario
    "@fullcalendar/core": "^6",
    "@fullcalendar/daygrid": "^6",
    "@fullcalendar/timegrid": "^6",
    "@fullcalendar/interaction": "^6",
    "pusher-js": "^8",              // Realtime (mismo que backend)
    "date-fns": "^3",               // Formateo de fechas (mucho más ligero que moment)
    "ngx-toastr": "^18",            // Notificaciones toast
    "tailwindcss": "^3",            // Mismo diseño que el actual
    "daisyui": "^5"
  },
  "devDependencies": {
    "@tailwindcss/forms": "^0.5",
    "@tailwindcss/typography": "^0.5",
    "postcss": "^8",
    "autoprefixer": "^10"
  }
}
```

### 2.3 Configurar Tailwind en Angular

```bash
npx tailwindcss init
```

```js
// tailwind.config.js
module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        premium: {
          ink: '#142235',
          muted: '#637388',
          line: '#d4deea',
          panel: '#ffffff',
          soft: '#f4f7fb',
          brand: '#275d8f',
          brandDark: '#1f4b72',
          accent: '#168a66',
          accentDark: '#12684f',
        },
      },
      fontFamily: {
        sans: ['Public Sans', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [require('daisyui')],
};
```

### 2.4 Estructura de carpetas detallada

```
frontend/src/app/
├── core/
│   ├── auth/
│   │   ├── auth.service.ts          // login, logout, refresh token, currentUser$
│   │   ├── auth.guard.ts            // canActivate: comprueba autenticación
│   │   ├── role.guard.ts            // canActivate: comprueba rol(es)
│   │   └── auth.interceptor.ts      // Añade Authorization header a cada request
│   ├── http/
│   │   ├── api.service.ts           // HttpClient wrapper con base URL /api
│   │   └── error.interceptor.ts     // Manejo global de errores HTTP
│   ├── realtime/
│   │   └── realtime.service.ts      // Pusher connection, channel subscriptions
│   └── models/
│       ├── user.model.ts
│       ├── academic.model.ts
│       ├── incident.model.ts
│       ├── message.model.ts
│       ├── announcement.model.ts
│       └── ...
├── features/                         // Cada feature es un módulo lazy
│   ├── auth/
│   │   ├── login/
│   │   │   ├── login.component.ts
│   │   │   ├── login.component.html
│   │   │   └── login.component.scss
│   │   └── auth.module.ts
│   ├── dashboard/
│   │   ├── dashboard.component.ts/html/scss
│   │   └── dashboard.module.ts
│   ├── academic/
│   │   ├── workspace/               // Vista del profesor (clases, alumnado, notas...)
│   │   │   ├── course-list/
│   │   │   ├── class-home/
│   │   │   ├── students/
│   │   │   ├── tasks/
│   │   │   ├── grades/
│   │   │   ├── attendance/
│   │   │   └── academic-workspace.module.ts
│   │   └── config/                  // Admin: configuración académica
│   │       ├── courses/
│   │       ├── structure/
│   │       ├── subjects/
│   │       ├── teaching/
│   │       ├── timetable/
│   │       ├── conflicts/
│   │       ├── checklist/
│   │       ├── audit/
│   │       ├── wizard/
│   │       └── academic-config.module.ts
│   ├── announcements/
│   ├── incidents/
│   ├── parts/
│   ├── messaging/
│   ├── calendar/
│   ├── students/
│   ├── users/
│   └── center-settings/
├── shared/
│   ├── components/
│   │   ├── data-table/              // Tabla genérica con sort, filter, pagination
│   │   ├── stat-card/
│   │   ├── confirm-dialog/
│   │   ├── empty-state/
│   │   ├── page-header/
│   │   ├── form-field/
│   │   └── avatar/
│   ├── directives/
│   │   └── has-role.directive.ts    // *hasRole="['admin', 'secretaria']"
│   ├── pipes/
│   │   ├── relative-time.pipe.ts
│   │   ├── status-label.pipe.ts
│   │   └── role-label.pipe.ts
│   └── shared.module.ts
├── layouts/
│   ├── auth-layout/                  // Layout para login (sin sidebar)
│   │   └── auth-layout.component.ts/html/scss
│   ├── main-layout/                  // Layout con sidebar + topbar + router-outlet
│   │   ├── main-layout.component.ts/html/scss
│   │   ├── sidebar/
│   │   │   └── sidebar.component.ts/html/scss
│   │   └── topbar/
│   │       └── topbar.component.ts/html/scss
│   └── layouts.module.ts
├── app.component.ts
├── app.config.ts                     // Standalone bootstrap con provideHttpClient, provideRouter, etc.
├── app.routes.ts                     // Rutas principales con lazy loading
└── styles.scss                       // Tailwind directives + estilos globales
```

---

## Fase 3: Migración incremental por módulos (6-8 semanas)

### Estrategia: Strangler Fig Pattern

No se reescribe todo de golpe. Se migra módulo por módulo, manteniendo Express+EJS funcionando para lo no migrado aún.

1. **Semana 1-2: Auth + Layout + Dashboard**
   - Login page en Angular.
   - AuthService con JWT (access + refresh tokens).
   - Main layout con sidebar funcional (los items de navegación como array, no copy-paste).
   - Topbar con dropdown de notificaciones.
   - Dashboard con widgets (anuncios recientes, incidencias, agenda).

2. **Semana 3: Usuarios + Incidencias + Comunicados**
   - CRUD de usuarios (admin).
   - CRUD de incidencias con historial de estados.
   - CRUD de comunicados con tracking de lectura.
   - Aquí se crean los componentes `data-table` y `confirm-dialog` compartidos.

3. **Semana 4: Mensajería**
   - Lista de conversaciones con filtros (activas/archivadas, búsqueda, tipo).
   - Vista de conversación con burbujas de chat.
   - Creación de chat privado y grupal.
   - Gestión de participantes, admins, ownership.
   - Integración Pusher para mensajes en tiempo real.

4. **Semana 5: Calendario + Horario**
   - FullCalendar Angular component.
   - CRUD de eventos personales y de centro.
   - Gestión de horarios docentes.
   - Quick-create de eventos desde el calendario.
   - Preferencias de agenda persistentes.

5. **Semana 6: Académico workspace (profesor)**
   - Selector de curso y clase/asignatura.
   - Listado de alumnos con fichas de perfil.
   - CRUD de actividades evaluables.
   - Matriz de calificaciones con edición inline.
   - Sesiones de asistencia con grid de estados.
   - Eliminación total de rutas legacy.

6. **Semana 7-8: Configuración académica (admin)**
   - Wizard guiado de configuración inicial.
   - Submódulos independientes (cursos, estructura, asignaturas, docencia, horarios, conflictos, checklist).
   - Grid de horarios interactivo con drag & drop / edición de celdas.
   - Checklist de validación con indicadores visuales.
   - Ciclo de vida del curso (draft → published → closed).
   - Auditoría.

7. **Semana 9: Partes + Registro de alumnos + Centro y apariencia**
   - CRUD de partes disciplinarios con historial.
   - Registro de alumnos con archivado/reactivación.
   - Configuración de branding (nombre, colores, logo, favicon).
   - Preview en tiempo real de cambios de apariencia.

### Cómo se convierte una vista EJS a Angular

**Ejemplo: Listado de incidencias**

Antes (EJS): 
```html
<!-- incidents/index.ejs -->
<% incidents.forEach(function(incident) { %>
  <tr>
    <td><a href="/incidencias/<%= incident.id %>"><%= incident.title %></a></td>
    <td><%= helpers.getStatusLabel(incident.status) %></td>
    ...
  </tr>
<% }) %>
```

Después (Angular):
```typescript
// incidents/incident-list.component.ts
@Component({
  template: `
    <app-page-header title="Incidencias" [createLink]="['/incidencias/nueva']" />
    
    <app-data-table
      [columns]="columns"
      [data]="incidents$ | async"
      [clickableRows]="true"
      (rowClick)="openIncident($event)"
    />
  `,
})
export class IncidentListComponent {
  columns = [
    { key: 'title', label: 'Título' },
    { key: 'status', label: 'Estado', pipe: 'statusLabel' },
    { key: 'priority', label: 'Prioridad', pipe: 'statusLabel' },
  ];

  incidents$ = this.incidentService.getAll();

  constructor(private incidentService: IncidentService) {}
}
```

`app-data-table` es un componente compartido genérico que acepta columnas configurables y datos. Maneja sort, filter, paginación y estado vacío. **Se construye una vez y se reutiliza en todos los CRUDs.**

---

## Fase 4: Eliminación del viejo frontend (1 semana)

Una vez todos los módulos migrados y testeados:

1. Eliminar `src/views/`, `src/public/` del backend.
2. Eliminar `express-ejs-layouts`, `connect-livereload`, `livereload` del `package.json`.
3. Eliminar los middlewares de `express.static` y livereload de `app.js`.
4. Angular se sirve en producción con `ng build` → archivos estáticos en `dist/`. Express puede servirlos o se despliegan por separado (CDN).
5. Todos los tests de integración se reescriben como tests e2e con Playwright o Cypress.

---

## Fase 5: TypeScript en el backend (opcional pero recomendado)

Una vez el frontend está en Angular (que es TypeScript por defecto), migrar el backend a TypeScript es natural:

```bash
npm install -D typescript @types/node @types/express @types/bcrypt @types/multer ...
```

Ventajas:
- Mismos tipos compartidos entre frontend y backend (interfaces de request/response).
- Autocompletado y refactoring seguro en todo el stack.
- Se eliminan bugs de "typo en nombre de propiedad".

---

## Estimación de tiempos

| Fase | Duración | Esfuerzo |
|------|----------|----------|
| Fase 1: Preparación backend | 2-3 semanas | Medio |
| Fase 2: Setup Angular | 1 semana | Bajo |
| Fase 3: Migración incremental | 6-8 semanas | Alto |
| Fase 4: Eliminación frontend viejo | 1 semana | Bajo |
| Fase 5: TypeScript backend (opcional) | 1-2 semanas | Medio |
| **Total** | **11-15 semanas** | |

---

## ¿Por qué Angular y no React o Vue?

1. **Es un backoffice.** Formularios, tablas de datos, CRUD, grids de horarios. Angular con `@angular/material` tiene componentes enterprise-ready para esto (mat-table con sort/filter/paginate, mat-dialog, mat-form-field, mat-stepper para el wizard, drag & drop de CDK para el grid de horarios).

2. **TypeScript built-in.** Sin configurar nada. El proyecto ya necesita tipos desesperadamente. Con Angular vienen por defecto.

3. **Arquitectura opinada.** Módulos, servicios, guards, interceptors, pipes. Angular te obliga a estructurar bien el código. Justo lo que necesitas después del God Object de 3066 líneas.

4. **CLI potente.** `ng generate component features/academic/config/courses/course-form` te crea los 4 archivos (.ts, .html, .scss, .spec.ts) y los registra automáticamente.

5. **Lazy loading nativo.** Cada feature se carga solo cuando el usuario navega a ella. Reduce el bundle inicial drásticamente.

---

## Conclusión

El proyecto actual funciona, pero no escala. La migración a Angular no es capricho estético: es pasar de un monolito EJS con vanilla JS a una arquitectura mantenible, tipada, testeable y profesional. 

El coste en tiempo es alto (3-4 meses), pero el resultado es un sistema que podrás mantener durante años sin que cada feature nueva te dé ganas de cerrar el editor y dedicarte a la carpintería.
