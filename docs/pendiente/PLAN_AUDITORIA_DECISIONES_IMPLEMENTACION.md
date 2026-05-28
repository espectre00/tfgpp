# Plan de Implementación Tras Auditoría

## Objetivo

Este documento convierte los hallazgos de auditoría del proyecto en un plan de trabajo ejecutable, respetando las decisiones actuales del proyecto.

El objetivo no es endurecer todo de golpe ni abrir módulos nuevos sin control. El objetivo es estabilizar lo existente, cerrar flujos importantes y preparar el proyecto para una futura entrega/despliegue sin romper el uso actual en localhost ni el flujo de sincronización entre PCs mediante repositorio privado.

## Principios De Trabajo

- No romper localhost.
- No borrar ni desversionar ahora `.env`, `data/app.db`, sesiones locales ni bases locales.
- No limpiar historial Git todavía.
- No introducir cambios de seguridad que bloqueen el desarrollo diario.
- No implementar funcionalidades futuras fuera del alcance decidido.
- Priorizar cambios verificables, pequeños dentro de cada bloque y con pruebas después de cada fase relevante.
- Centralizar estructura de base de datos en migraciones, no en modelos ni tests.
- Mantener compatibilidad razonable con bases locales antiguas, sin que producción dependa de alteraciones DDL en runtime.
- Documentar explícitamente todo lo que se deja como deuda técnica aceptada.

## Estado Aceptado Temporalmente

Actualmente se acepta que el repositorio privado se use para sincronizar el proyecto entre varios PCs, incluyendo temporalmente:

- `.env`
- bases locales bajo `data/`
- sesiones locales
- ficheros SQLite auxiliares

Esto no es ideal para producción ni entrega final, pero se mantiene por comodidad operativa durante desarrollo.

Antes de producción o entrega final será obligatorio:

- rotar secretos reales
- eliminar `.env` del tracking
- eliminar bases locales y sesiones del tracking
- añadir reglas completas a `.gitignore`
- limpiar historial si el repositorio se comparte fuera del entorno privado
- revisar credenciales expuestas en commits anteriores

## Bloques De Trabajo

## Bloque 1. Seguridad Base, Configuración Y Arranque

### Alcance

Este bloque prepara la base técnica sin tocar todavía módulos grandes.

Incluye:

- corregir `getDbDialect`
- endurecer sesiones para producción
- activar CSP compatible
- añadir healthcheck
- ampliar `.env.example`
- documentar variables y deuda técnica
- cambiar autocierre de alertas globales de 5s a 8s

### Cambios Técnicos

#### `getDbDialect`

Problema actual:

- `server.js` importa `getDbDialect`
- `src/database/connection.js` no lo exporta

Acción:

- añadir función `getDbDialect()` en `src/database/connection.js`
- devolver el dialecto actual (`postgres`)
- exportarla junto al resto de utilidades
- mantener compatibilidad con imports existentes

Validación:

- arrancar app
- verificar que el log de arranque no falla

#### Sesiones En Producción

Requisitos:

- `SESSION_SECRET` obligatorio si `NODE_ENV=production`
- fallback permitido en desarrollo
- warning claro si se usa fallback en desarrollo
- soporte para `TRUST_PROXY`
- soporte para `SESSION_COOKIE_SECURE`
- configurar `app.set('trust proxy', 1)` solo cuando proceda

Variables propuestas:

```env
TRUST_PROXY=false
SESSION_COOKIE_SECURE=auto
SESSION_SECRET=...
SESSION_ROLLING=false
```

Comportamiento propuesto:

- `NODE_ENV=production` sin `SESSION_SECRET`: error al arrancar
- `NODE_ENV=development` sin `SESSION_SECRET`: usar fallback y mostrar warning
- `TRUST_PROXY=true` o `TRUST_PROXY=1`: activar `app.set('trust proxy', 1)`
- `SESSION_COOKIE_SECURE=auto`: secure solo si `NODE_ENV=production`
- `SESSION_COOKIE_SECURE=true`: secure siempre
- `SESSION_COOKIE_SECURE=false`: secure desactivado explícitamente

No hacer:

- no cambiar todavía SSL de Postgres
- no tocar `rejectUnauthorized: false`

Validación:

- arrancar en desarrollo sin romper login local
- revisar que cookies siguen funcionando en localhost
- documentar configuración recomendada para producción

#### CSP Compatible

Objetivo:

- activar una primera capa CSP sin romper vistas EJS, scripts existentes, estilos inline, Chart.js, Google Fonts, Pusher, imágenes, canvas, `data:` y `blob:`

Directivas iniciales tolerantes:

```js
defaultSrc: ["'self'"]
scriptSrc: ["'self'", "'unsafe-inline'", "https://js.pusher.com"]
styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"]
fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"]
imgSrc: ["'self'", "data:", "blob:"]
connectSrc: ["'self'", "https://*.pusher.com", "wss://*.pusher.com"]
frameSrc: ["'self'"]
objectSrc: ["'none'"]
baseUri: ["'self'"]
formAction: ["'self'"]
```

Directivas temporales que se deben documentar:

- `unsafe-inline` en scripts
- `unsafe-inline` en estilos
- conexiones amplias a Pusher
- `data:` para imágenes/fuentes
- `blob:` para imágenes si se usa preview o uploads

Mejora futura:

- mover scripts inline a JS externo
- eliminar handlers inline `onsubmit`
- usar nonces si merece la pena
- endurecer `script-src`
- endurecer `style-src`

Validación:

- login
- dashboard
- panel de dirección con Chart.js
- mensajería con Pusher si variables disponibles
- calendario
- configuración académica
- centro y apariencia

#### Healthcheck

Endpoint propuesto:

- `GET /health`

Respuesta básica:

```json
{
  "ok": true,
  "status": "healthy",
  "database": "ok",
  "timestamp": "..."
}
```

Comportamiento:

- si la app responde pero DB falla, devolver estado no saludable
- no filtrar datos sensibles
- no requerir sesión

Validación:

- `GET /health` devuelve `200` con DB disponible
- devuelve estado claro si la DB falla

#### Alertas Globales

Cambio requerido:

- cambiar autocierre de alertas de `5000` a `8000` ms

No hacer:

- no diferenciar por tipo de alerta todavía
- no crear lógica compleja de persistencia

## Bloque 2. Migración Formal Para `can_view_management_dashboard`

### Problema

Actualmente el modelo de usuario puede crear la columna `can_view_management_dashboard` en runtime.

Eso implica:

- estructura de DB fuera de migraciones
- comportamiento distinto según permisos del usuario de base de datos
- tests alterando esquema manualmente
- riesgo en producción

### Acción

Crear migración SQL formal en `supabase/migrations`:

```sql
alter table public.users
  add column if not exists can_view_management_dashboard boolean not null default false;

create index if not exists idx_users_can_view_management_dashboard
  on public.users (can_view_management_dashboard)
  where can_view_management_dashboard = true;
```

### Cambios En Código

- eliminar `ALTER TABLE` runtime de `src/models/user.model.js`
- mantener comprobación defensiva de columnas si se quiere soportar bases antiguas
- si falta la columna, no modificar estructura desde la app
- decidir comportamiento defensivo:
  - lectura: `false AS can_view_management_dashboard`
  - escritura: fallar con mensaje claro o documentar que requiere migración

### Cambios En Tests

- quitar `ALTER TABLE users ADD COLUMN...` de tests
- asumir que la migración está aplicada
- documentar que las bases locales antiguas deben aplicar migraciones

### Validación

- login admin
- pantalla usuarios
- crear usuario con permiso dirección
- editar permiso dirección
- acceder o bloquear `/direccion` según permiso
- `npm test`

## Bloque 3. CSRF

### Objetivo

Añadir protección CSRF a rutas mutantes con sesión sin romper formularios ni AJAX existentes.

### Enfoque Técnico

Implementar middleware propio compatible con sesiones:

- generar token con `crypto.randomBytes`
- guardar token en `req.session.csrfToken`
- exponer `res.locals.csrfToken`
- validar en métodos mutantes:
  - `POST`
  - `PUT`
  - `PATCH`
  - `DELETE`
- aceptar token desde:
  - body `_csrf`
  - header `x-csrf-token`
  - header `csrf-token`

### Orden Correcto De Middlewares

Necesario:

1. `express.urlencoded`
2. `express.json`
3. `express.static`
4. `expressLayouts`
5. `sessionMiddleware`
6. `csrfMiddleware`
7. `flashMiddleware`
8. `localsMiddleware`
9. rutas

Nota para multipart:

- formularios con `multipart/form-data` no tienen `req.body` disponible antes de `multer`
- para estos endpoints se puede validar CSRF después de `multer`, usando token incluido en body
- rutas afectadas:
  - `/perfil/foto`
  - `/admin/centro`

### Formularios EJS

Añadir input hidden en todos los formularios mutantes:

```ejs
<input type="hidden" name="_csrf" value="<%= csrfToken %>" />
```

Áreas prioritarias:

- auth
- logout
- usuarios
- perfil/foto
- centro/apariencia
- académico
- configuración académica
- registro de alumnos
- incidencias
- partes
- comunicados
- calendario
- mensajería
- alertas con acción POST

### AJAX / Fetch

Añadir token accesible en layout:

```ejs
<meta name="csrf-token" content="<%= csrfToken %>" />
```

Actualizar JS para incluir header:

```js
'X-CSRF-Token': csrfToken
```

Fetch detectados:

- `src/public/js/app.js`
- `src/public/js/calendar-agenda.js`
- `src/public/js/academic-config-live.js`

Casos importantes:

- autosave de notas
- mensajería AJAX
- preferencias calendario
- creación rápida de eventos
- config académica live/timetable grid

### Error CSRF

Comportamiento requerido:

- HTML normal: flash claro y redirección segura
- JSON/AJAX: `403` con `{ ok: false, error: '...' }`

Mensaje sugerido:

> La sesión de seguridad del formulario ha caducado. Vuelve a intentarlo.

### Tests

Actualizar helper de integración:

- extraer token de formularios GET antes de hacer POST
- o mantener token en sesión si se expone en HTML
- añadir helper `formWithCsrf(path, data)`
- evitar que tests fallen por falta de token

### Validación

- login
- logout
- crear usuario
- cambiar foto perfil
- guardar centro/apariencia
- crear incidencia
- cambiar estado incidencia
- enviar mensaje AJAX
- guardar nota AJAX
- crear evento calendario
- wizard config académica

## Bloque 4. Login Y Sesión Nueva

### Objetivo

Evitar session fixation regenerando sesión tras credenciales válidas.

### Flujo Correcto

1. validar formulario
2. autenticar usuario
3. si credenciales no válidas, render `401`
4. llamar a `req.session.regenerate(...)`
5. guardar:
   - `req.session.user`
   - `req.session.userVerifiedAt`
6. guardar flash
7. redirigir a `/dashboard`

### Manejo De Errores

- si `regenerate` falla, pasar a `next(error)`
- no dejar usuario en sesión antigua
- no redirigir parcialmente

### Logout

Mantener:

- `req.session.destroy(...)`
- `res.clearCookie('connect.sid')`
- redirect `/login`

Revisar:

- nombre cookie si se configura en un futuro
- errores de destroy

### Validación

- login correcto
- login incorrecto
- logout
- rutas privadas tras logout
- tests de auth

## Bloque 5. Tests Y Limpieza De Datos

### Decisión

No se exige `TEST_DATABASE_URL` por ahora.

Los tests pueden tocar la DB configurada, pero deben limpiar siempre lo que crean.

### Problemas Actuales

- tests crean usuarios y datos asociados
- algunas limpiezas están en `test.after`
- si un test falla antes de registrar IDs, puede dejar residuos
- sesiones en DB pueden quedar persistidas
- runner lista tests manualmente

### Estrategia

Crear helpers centralizados:

- generación de identificadores únicos con prefijo `test_`
- tracking de usuarios creados
- tracking de incidencias creadas
- tracking de partes creados
- tracking de comunicados creados
- tracking de conversaciones/mensajes creados
- tracking de alumnos/matrículas creadas
- limpieza de sesiones asociadas si es viable

### Convenciones

Prefijos:

- usuarios: `test_user_...`
- alumnos: `Test Alumno ...`
- comunicados: `test_comunicado_...`
- incidencias: `test_incidencia_...`
- conversaciones: `test_chat_...`

Limpieza:

- ejecutar en `after` siempre que sea posible
- usar `try/finally` dentro de tests que crean muchos datos
- borrar en orden por dependencias FK
- no borrar datos que no tengan marcador de test

### Documentación

Actualizar README/tests:

- los tests usan la DB configurada en `.env`
- deben ejecutarse preferentemente sobre base local o de prueba
- no ejecutar contra producción
- todo test nuevo debe limpiar lo creado
- usar helpers y prefijos obligatoriamente

## Bloque 6. `npm audit` Y Lint

### Audit

Hallazgo actual:

- 2 vulnerabilidades altas
- `tar`
- `@mapbox/node-pre-gyp`

Acción:

1. ejecutar `npm audit fix`
2. revisar cambios en `package-lock.json`
3. no forzar cambios mayores
4. verificar instalación
5. ejecutar `npm audit --omit=dev`

Si no se corrige sin cambios peligrosos:

- documentar dependencia que arrastra el problema
- proponer actualización mínima manual
- no romper dependencias nativas como `bcrypt`

### Lint Básico

Objetivo:

- detectar errores comunes JS
- no imponer formateo agresivo
- no bloquear desarrollo con reglas excesivas

Propuesta:

- añadir ESLint
- script `npm run lint`
- reglas recomendadas básicas
- entorno Node/browser según carpetas
- ignorar `node_modules`, `data`, CSS generado si procede

No hacer:

- no añadir CI
- no añadir coverage
- no aplicar formateo masivo

## Bloque 7. Registro De Alumnos: Historial Trazable

### Objetivo

Poder reconstruir qué pasó con un alumno ante problemas administrativos, matrícula, pagos, secretaría o dirección.

### Movimientos A Registrar

- alta inicial
- baja
- traslado
- archivado
- reactivación
- opcional: edición de datos personales sensibles

### Nueva Tabla Propuesta

```sql
create table if not exists public.student_registry_movements (
  id integer generated by default as identity primary key,
  student_id integer not null references public.students (id) on delete cascade,
  enrollment_id integer references public.academic_student_enrollments (id) on delete set null,
  actor_user_id integer references public.users (id) on delete set null,
  movement_type text not null check (movement_type in ('created', 'withdrawn', 'moved', 'archived', 'reactivated', 'updated')),
  from_status text,
  to_status text,
  from_group_id integer references public.academic_config_groups (id) on delete set null,
  to_group_id integer references public.academic_config_groups (id) on delete set null,
  from_academic_year_id integer references public.academic_years (id) on delete set null,
  to_academic_year_id integer references public.academic_years (id) on delete set null,
  reason text,
  observations text,
  payload_json jsonb,
  created_at timestamptz not null default now()
);
```

Índices:

```sql
create index if not exists idx_student_registry_movements_student_created
  on public.student_registry_movements (student_id, created_at desc, id desc);

create index if not exists idx_student_registry_movements_type
  on public.student_registry_movements (movement_type, created_at desc);

create index if not exists idx_student_registry_movements_actor
  on public.student_registry_movements (actor_user_id, created_at desc)
  where actor_user_id is not null;
```

### Datos A Guardar

Siempre que estén disponibles:

- fecha/hora
- tipo de movimiento
- estado anterior
- estado nuevo
- curso anterior
- curso nuevo
- grupo anterior
- grupo nuevo
- motivo
- observaciones
- usuario actor
- datos de matrícula/registro relacionados
- snapshot parcial en `payload_json`

### Cambios En Código

- pasar `currentUser.id` a operaciones de alta y matrícula
- registrar movimiento al crear alumno con matrícula
- registrar movimiento al crear baja
- registrar movimiento al crear traslado
- registrar movimiento al archivar
- registrar movimiento al reactivar
- mostrar historial en ficha de alumno

### UX

- listados normales siguen limpios
- ficha de alumno incluye bloque de historial administrativo
- no convertir listado en auditoría completa

### Validación

- alta crea movimiento `created`
- baja crea movimiento `withdrawn`
- traslado crea movimiento `moved`
- archivado crea movimiento `archived`
- reactivación crea movimiento `reactivated`
- usuario actor aparece correctamente
- ficha muestra histórico ordenado
- CSV no se contamina con auditoría salvo que se añada export específico futuro

## Bloque 8. Configuración Académica: Wizard Como Flujo Principal

### Objetivo

Limpiar la configuración académica para que el wizard sea el flujo principal y no haya caminos legacy duplicados para crear/configurar cursos.

### Estado Actual Observado

Existen accesos visibles a:

- Cursos
- Estructura
- Asignaturas
- Docencia
- Horarios
- Conflictos
- Checklist final
- Auditoría
- Wizard / modo guiado

El wizard ya cubre:

- curso
- estructura
- oferta/asignaturas
- docencia
- revisión

El wizard declara explícitamente que horarios quedan fuera.

### Decisión

- wizard como flujo principal de creación/configuración inicial
- horarios fuera del wizard
- conflictos y checklist como secciones independientes conectadas al cierre/publicación
- auditoría como sección de consulta
- mantenimiento avanzado puede existir, pero no debe competir visualmente con el wizard ni duplicar guías de creación

### Acciones

1. Revisar `home-index.ejs`.
2. Reordenar accesos:
   - principal: `Modo guiado`
   - mantenimiento: estructura/asignaturas/docencia si se mantiene
   - planificación: horarios/conflictos/checklist
   - consulta: auditoría
3. Retirar o rebajar visualmente `Cursos` si duplica creación con wizard.
4. Eliminar guía interna dentro de creador de cursos si duplica wizard.
5. Mantener rutas legacy si son necesarias internamente, pero no como flujo visible principal.
6. Documentar qué queda fuera del wizard por diseño.

### No Hacer

- no meter horarios en wizard sin análisis
- no eliminar rutas que todavía usan controladores/tests sin revisar dependencias
- no borrar datos ni migraciones antiguas

### Validación

- admin entra a config académica
- wizard accesible y destacado
- creación guiada funciona
- horarios siguen accesibles como sección independiente
- conflictos y checklist accesibles y conectados al curso seleccionado
- tests de config académica siguen pasando

## Bloque 9. Académico: Cierre De Evaluación, Recuperaciones Y Observaciones

### Objetivo

Cerrar el flujo académico para evitar modificaciones silenciosas después de cierre y permitir reapertura trazable.

### Modelo Propuesto

Añadir entidad de evaluación por asignación/docencia.

Tabla sugerida:

```sql
create table if not exists public.academic_evaluation_periods (
  id integer generated by default as identity primary key,
  assignment_id integer not null references public.teaching_assignments (id) on delete cascade,
  name text not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  closed_at timestamptz,
  closed_by integer references public.users (id) on delete set null,
  reopened_at timestamptz,
  reopened_by integer references public.users (id) on delete set null,
  reopen_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Historial:

```sql
create table if not exists public.academic_evaluation_period_history (
  id integer generated by default as identity primary key,
  evaluation_period_id integer not null references public.academic_evaluation_periods (id) on delete cascade,
  actor_user_id integer references public.users (id) on delete set null,
  action_key text not null check (action_key in ('created', 'closed', 'reopened')),
  from_status text,
  to_status text,
  reason text,
  payload_json jsonb,
  created_at timestamptz not null default now()
);
```

Recuperaciones:

```sql
create table if not exists public.student_grade_recoveries (
  id integer generated by default as identity primary key,
  evaluation_period_id integer references public.academic_evaluation_periods (id) on delete set null,
  assignment_id integer not null references public.teaching_assignments (id) on delete cascade,
  student_id integer not null references public.students (id) on delete cascade,
  task_id integer references public.evaluation_tasks (id) on delete set null,
  original_score double precision,
  recovery_score double precision not null,
  final_score double precision not null,
  notes text,
  created_by integer references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Observaciones docentes:

```sql
create table if not exists public.student_academic_observations (
  id integer generated by default as identity primary key,
  evaluation_period_id integer references public.academic_evaluation_periods (id) on delete set null,
  assignment_id integer not null references public.teaching_assignments (id) on delete cascade,
  student_id integer not null references public.students (id) on delete cascade,
  observation text not null,
  visibility text not null default 'internal' check (visibility in ('internal', 'team')),
  created_by integer references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

### Reglas De Negocio

- evaluación abierta: edición normal permitida según permisos actuales
- evaluación cerrada: bloquear edición normal de notas
- evaluación cerrada: bloquear recuperaciones
- evaluación cerrada: bloquear observaciones
- reapertura requiere permiso adecuado y motivo obligatorio
- cada cierre y reapertura genera historial
- nuevo cierre posterior también queda registrado

### Permisos

Pendiente de decisión fina:

- profesor asignado puede cerrar su evaluación
- admin puede cerrar/reabrir
- reapertura quizá solo admin o docente asignado con motivo

Decisión prudente inicial:

- cerrar: docente asignado o admin
- reabrir: admin

### UX

- mostrar estado de evaluación en workspace académico
- banner si está cerrada
- botones de cerrar/reabrir según permiso
- formulario de motivo obligatorio para reapertura
- historial visible en configuración/resumen de clase

### Exportes Útiles

Prioridad baja dentro del bloque:

- CSV resumen por clase/evaluación
- incluir nota original, recuperación, final y observaciones si procede
- PDF solo si no dispara alcance

### Validación

- cerrar bloquea autosave de notas
- cerrar bloquea POST normal de calificaciones
- cerrar bloquea recuperación
- cerrar bloquea observación
- reabrir sin motivo falla
- reabrir con motivo registra historial
- tras reabrir se puede editar
- nuevo cierre registra nuevo evento

## Bloque 10. Incidencias Con SLA

### Objetivo

Convertir incidencias en un flujo operativo más maduro con SLA por prioridad.

### Prioridades

Añadir prioridad nueva:

- `urgente`: 24h
- `alta`: 48h
- `media`: 5 días
- `baja`: 10 días

### Migración

Actualizar constraint de prioridad.

Riesgo:

- modificar constraints en Postgres requiere revisar nombre real
- puede haber constraint anónimo

Acción prudente:

- crear migración que elimine constraint si existe por nombre conocido
- añadir nueva constraint
- revisar esquema inicial para nombre generado o usar `information_schema` si hace falta

### Cálculos

Campos derivados:

- antigüedad: desde `created_at`
- última actualización: `updated_at`
- fecha límite SLA: `created_at + intervalo por prioridad`
- vencida: no resuelta y fecha actual mayor que límite
- atascada: sin actualización reciente según regla inicial
- sin responsable: `assigned_to is null` y no resuelta

Regla inicial para atascada:

- abierta/en proceso sin actualización en más del 50% del SLA o sin responsable tras 24h
- documentar como criterio inicial ajustable

### UI Listado

Mostrar:

- prioridad
- estado
- responsable
- antigüedad
- última actualización
- marca vencida
- marca atascada
- marca sin responsable

Filtros:

- responsable
- prioridad
- estado
- vencidas
- atascadas
- antigüedad

### Detalle

- hacer historial más visible
- mostrar timeline más claro
- destacar cambios de responsable y estado
- mantener acciones existentes

### Validación

- crear urgente
- listar vencidas simulando fechas si test lo permite
- filtrar por responsable
- filtrar por estado/prioridad
- detalle muestra historial

## Bloque 11. Calendario Básico Serio

### Objetivo

Mejorar calendario sin convertirlo en sistema avanzado.

### Alcance Incluido

- eventos normales
- filtros útiles
- validación de conflictos
- mejora visual del uso

### Alcance Excluido

- recurrencia compleja
- sincronización externa
- ICS avanzado
- integraciones externas

### Conflictos A Validar

Según datos disponibles:

- mismo usuario, misma fecha, solape horario
- evento global con mismo aula/espacio si se modela
- horario docente vs evento personal si hay información suficiente

Si faltan datos:

- implementar solo conflictos verificables
- documentar límites

### Filtros Útiles

- tipo de evento
- personales/globales
- fecha/rango
- creador si admin
- grupo/aula si los datos existen

### Validación

- crear evento normal
- conflicto bloqueado o advertido según regla
- filtros mantienen rango
- agenda sigue funcionando con FullCalendar

## Bloque 12. Mensajería Básica Seria

### Objetivo

Mejorar utilidad sin convertir mensajería en producto avanzado.

### Alcance Incluido

- búsqueda mejorada
- menciones simples
- mensajes fijados si encaja sin demasiada complejidad
- UI más cómoda

### Alcance Excluido

- adjuntos
- permisos complejos tipo Slack/Teams
- reacciones avanzadas
- threads
- editor enriquecido pesado

### Búsqueda

Mejoras posibles:

- buscar por contenido
- buscar por participante
- mantener filtros de archivadas/activas
- resaltar resultado si es razonable

### Menciones Simples

Formato:

- `@usuario`
- detectar participantes de conversación
- guardar texto normal
- crear notificación interna si encaja con sistema actual

No hacer:

- autocompletado avanzado si dispara alcance
- permisos especiales por mención

### Mensajes Fijados

Modelo simple:

- columna `is_pinned` en messages o tabla `pinned_messages`
- permiso: participantes admin/propietario en grupos, participantes normales en privados según decisión

Decisión prudente:

- grupos: owner/admin del grupo
- privado: cualquiera de los participantes

### Validación

- búsqueda encuentra mensaje nuevo
- mencionar participante no rompe envío AJAX
- fijar/desfijar mensaje si se implementa
- realtime sigue funcionando

## Bloque 13. Accesibilidad Del Panel De Dirección

### Objetivo

Corregir accesibilidad sin rediseñar visualmente.

### Cambios

Filtros:

- añadir labels accesibles a `period`, `level`, `groupId`
- usar clase visually-hidden si no encaja visualmente
- asegurar nombre accesible claro

Radar:

- añadir resumen textual cercano
- conectar canvas con `aria-describedby`
- asociar desglose con ID
- mantener `<dl>` como alternativa textual

### Validación

- HTML renderiza igual visualmente
- lectores de pantalla tienen nombre para cada select
- canvas apunta a descripción/desglose

## Bloque 14. Sidebar Y `aria-current`

### Decisión

No cambiar directamente.

### Acción

- verificar si ya existe comunicación accesible equivalente
- no duplicar atributos
- no añadir `aria-current` sin comprobar

### Criterio

Solo corregir si realmente falta comunicación accesible de página actual.

Si se verifica que `is-active` no comunica por sí solo a lectores de pantalla y no hay otro mecanismo, documentar antes de modificar.

## Bloque 15. Documentación

### Objetivo

Rehacer documentación para que sirva de verdad.

Debe permitir:

- clonar el proyecto
- entender qué es
- arrancarlo
- configurar variables
- ejecutar migraciones
- ejecutar tests
- saber qué está hecho
- saber qué queda pendiente
- entender riesgos aceptados temporalmente

### Documentos A Revisar

- `README.md`
- `docs/README.md`
- `docs/pendiente/PLAN_PENDIENTES.md`
- `docs/MEJORAS_RECOMENDADAS_SISTEMA.md`
- `docs/AUDITORIA_UX_UI_BACKOFFICE.md`
- documentación de módulos activos
- documentación archivada solo como referencia histórica

### Problemas A Corregir

- enlaces a documentos inexistentes
- referencias a rutas legacy
- estado funcional obsoleto
- duplicidad entre planes
- mezcla de histórico y vivo
- instrucciones de producción incompletas
- ausencia de advertencia clara sobre `.env` y `data` versionados temporalmente

### Estructura Recomendada

```text
docs/
  README.md
  estado/
    ESTADO_ACTUAL.md
    ROADMAP.md
    DECISIONES_TECNICAS.md
  desarrollo/
    ARRANQUE_LOCAL.md
    VARIABLES_ENTORNO.md
    TESTS.md
    MIGRACIONES.md
  seguridad/
    SEGURIDAD_OPERATIVA.md
    LIMPIEZA_PRE_PRODUCCION.md
  modulos/
    registro-alumnos.md
    academico.md
    config-academica.md
    incidencias.md
    calendario.md
    mensajeria.md
  archivados/
```

No es obligatorio crear toda la estructura si resulta excesivo, pero sí dejar documentación viva coherente.

### Contenido Obligatorio

README principal:

- descripción del proyecto
- stack
- requisitos
- instalación local
- variables
- comandos npm
- migraciones
- tests
- advertencias de seguridad
- credenciales demo si siguen aplicando
- estado del proyecto

Docs internas:

- decisiones de seguridad
- plan de limpieza futura
- módulos cerrados y pendientes
- cómo ejecutar tests sin tocar producción
- cómo aplicar migraciones

## Exclusiones Explícitas

No se hará ahora:

- desversionar `.env`
- desversionar `data/`
- limpiar historial Git
- rate limiting en login
- modificar SSL Postgres
- cambiar `rejectUnauthorized: false`
- validar uploads con magic bytes
- navegación móvil/drawer
- rediseño responsive de tablas
- recurrencia compleja en calendario
- ICS avanzado
- adjuntos en mensajería
- CI
- coverage
- formateo agresivo

## Orden Recomendado De Ejecución

1. Seguridad base, sesiones, CSP compatible, healthcheck, alertas, docs mínimas de variables.
2. Migración formal de `can_view_management_dashboard` y eliminación de DDL runtime.
3. CSRF completo con adaptación de formularios, AJAX y tests.
4. Regeneración de sesión tras login.
5. Helpers de tests y limpieza de datos creados.
6. `npm audit fix`, lint básico y verificación.
7. Registro de alumnos con historial trazable.
8. Configuración académica: wizard como flujo visible principal.
9. Académico: cierre/reapertura, recuperaciones, observaciones.
10. Incidencias con SLA.
11. Calendario básico serio.
12. Mensajería básica seria.
13. Accesibilidad del panel de dirección.
14. Verificación del sidebar.
15. Rehacer documentación completa.

## Validaciones Por Bloque

### Validación Mínima General

```bash
npm start
npm test
npm run css:build
npm audit --omit=dev
```

### Cuando Exista Lint

```bash
npm run lint
```

### Smoke Postgres

```bash
npm run smoke:postgres
```

Nota: usar `smoke:postgres` solo cuando la DB configurada esté preparada para ello.

## Riesgos Principales

### CSRF

Riesgo:

- romper formularios o AJAX si falta token

Mitigación:

- añadir helper común
- adaptar tests
- revisar formularios por grep
- validar módulo por módulo

### CSP

Riesgo:

- romper scripts inline, estilos inline, Pusher o Chart.js

Mitigación:

- CSP tolerante inicial
- documentar `unsafe-inline` como temporal
- endurecer más adelante

### Migraciones

Riesgo:

- bases locales antiguas sin columnas nuevas

Mitigación:

- documentación clara
- comprobación defensiva de lectura si no ensucia producción
- no DDL runtime

### Tests Contra DB Configurada

Riesgo:

- residuos si falla un test

Mitigación:

- prefijos `test_`
- helpers centralizados
- `try/finally`
- limpieza por IDs y por marcadores

### Módulos Grandes

Riesgo:

- alcance excesivo en académico, calendario y mensajería

Mitigación:

- cortar por MVP serio
- no implementar adjuntos, ICS avanzado ni recurrencia compleja
- validar cada flujo antes de ampliar

## Criterio De Hecho

Un bloque se considera cerrado cuando:

- el código está implementado
- la documentación mínima está actualizada
- la app arranca
- los tests relevantes pasan o se documenta por qué no se pudieron ejecutar
- no se han tocado exclusiones explícitas
- no se han borrado datos locales ni secretos del tracking

## Nota Final

La mejora más importante ahora no es añadir más superficie funcional, sino convertir lo ya construido en un sistema más fiable, trazable y mantenible.

La secuencia segura es: primero base de seguridad y migraciones, después CSRF y tests, después módulos funcionales con historial y reglas de negocio, y finalmente documentación limpia para que el proyecto sea entendible y defendible.
