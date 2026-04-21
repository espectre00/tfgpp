# Plan de Ejecucion: Migracion de SQLite local a Supabase

## Objetivo

Migrar la persistencia actual de SQLite local a Supabase Postgres manteniendo la arquitectura existente:

- `Express + EJS`
- login actual
- sesiones basadas en servidor
- controladores, servicios y vistas existentes

Esta fase no incluye implementacion de `Supabase Auth`, `RLS`, `Realtime` ni cambios funcionales visibles para el usuario.

## Resultado esperado

Al finalizar la migracion:

- la aplicacion usara Supabase Postgres como base de datos principal
- las sesiones dejaran de almacenarse en SQLite local
- el comportamiento funcional sera equivalente al actual
- el arranque de la app no creara ni alterara el esquema automaticamente

## Alcance

### En alcance

- migracion de las 19 tablas funcionales del sistema a Postgres
- migracion del almacenamiento de sesiones a Postgres
- configuracion del proyecto y base de datos en Supabase
- adaptacion de la capa de conexion y de todos los modelos SQL
- migracion de seeds y scripts auxiliares de base de datos
- validacion funcional por modulos

### Fuera de alcance

- migracion a `Supabase Auth`
- rediseño del sistema de roles
- aplicacion de `Row Level Security`
- cambios de interfaz o de flujos de usuario
- nuevas funcionalidades

## Estado actual resumido

Persistencia actual identificada en:

- `src/database/connection.js`: conexion SQLite
- `src/database/schema.js`: creacion de tablas e indices al arrancar
- `src/database/seed.js`: seed y reseteo de datos
- `src/config/session.js`: sesiones en `connect-sqlite3`
- `src/models/*.js`: consultas SQL manuales sobre SQLite

Tablas actuales:

- `users`
- `incidents`
- `announcements`
- `conversations`
- `conversation_participants`
- `messages`
- `general_events`
- `personal_events`
- `schedule_blocks`
- `academic_groups`
- `academic_subjects`
- `teaching_assignments`
- `students`
- `group_students`
- `evaluation_categories`
- `evaluation_tasks`
- `student_grades`
- `attendance_sessions`
- `attendance_records`

## Estrategia de migracion

La estrategia recomendada es conservadora:

1. mover la base de datos de SQLite a Supabase Postgres
2. mantener el login y la sesion actuales
3. reescribir solo la capa de persistencia y configuracion asociada
4. validar equivalencia funcional antes de considerar mejoras posteriores

## Fases de ejecucion

## Fase 1. Preparacion y decisiones tecnicas

### Objetivo

Dejar cerradas las decisiones base antes de modificar codigo.

### Decisiones cerradas en esta fase

1. La app seguira accediendo a Supabase por conexion `Postgres`, no por `supabase-js`.
2. La libreria de acceso a datos sera `pg`.
3. El almacenamiento de sesiones en Postgres se hara con `connect-pg-simple`.
4. El login actual con `express-session` y `req.session.user` se mantiene sin rediseño.
5. El runtime del backend usara `DATABASE_URL`.
6. Las migraciones, cargas de datos y tareas administrativas usaran `DATABASE_DIRECT_URL` cuando sea necesario evitar el pooler o trabajar con una conexion directa.
7. No se introduciran `anon key`, `service_role key`, `Supabase Auth` ni `RLS` en esta fase.
8. Se prepararan entornos separados al menos para desarrollo y produccion.
   Recomendacion: un proyecto Supabase distinto por entorno cuando sea viable.

### Tareas

1. Confirmar que la conexion a Supabase se hara por `Postgres` y no por `supabase-js`.
2. Elegir libreria de acceso a base de datos.
   Recomendacion: `pg`.
3. Elegir store de sesiones en Postgres.
   Recomendacion: `connect-pg-simple`.
4. Definir variables de entorno nuevas.
5. Definir entorno de desarrollo y entorno de migracion de datos.

### Entregables

- decision de usar `pg`
- decision de usar `connect-pg-simple`
- listado de variables de entorno nuevas
- contrato de conexion por entorno

### Variables de entorno previstas

- `DATABASE_URL` para el runtime de la aplicacion
- `DATABASE_DIRECT_URL` para migraciones, importacion de datos y tareas administrativas
- `SESSION_SECRET`
- `PORT`
- `NODE_ENV`
- `APP_NAME`

Opcionalmente:

- `SESSION_DATABASE_URL` si las sesiones se separan de la conexion principal
- `SUPABASE_PROJECT_REF` si se quiere documentar el proyecto objetivo

### Contrato de entornos

- desarrollo: `DATABASE_URL` apuntando al proyecto Supabase de desarrollo
- produccion: `DATABASE_URL` apuntando al proyecto Supabase de produccion
- migraciones y carga de datos: `DATABASE_DIRECT_URL` del entorno destino
- sesion: por defecto comparte `DATABASE_URL`, salvo que despues se decida separar almacenamiento de sesiones

### Criterios operativos definidos

- el backend seguira siendo la unica capa con acceso a la base de datos
- las vistas y el frontend no hablaran directamente con Supabase
- las variables sensibles no se guardaran en el repo
- el cambio de `.env.example` en esta fase es solo contractual; no implica que el runtime actual deje de usar SQLite todavia

### Criterio de cierre

Existe una configuracion objetivo clara y no hay decisiones abiertas sobre acceso a datos o sesiones.

## Fase 2. Configuracion de Supabase

### Objetivo

Dejar preparado el proyecto de Supabase y su base de datos para recibir el esquema, los datos y las conexiones de la aplicacion.

### Configuracion necesaria en Supabase

1. Crear el proyecto de Supabase para esta aplicacion.
2. Elegir la region mas cercana al despliegue real de la app para reducir latencia.
3. Definir una contrasena fuerte para la base de datos y custodiarla fuera del repo.
4. Confirmar el plan de backups y, si esta disponible en el plan contratado, activar `Point in Time Recovery`.
5. Obtener las cadenas de conexion necesarias.
6. Confirmar el uso de SSL en conexiones a Postgres.
7. Decidir si el runtime usara conexion directa o el pooler de Supabase.
8. Confirmar el esquema objetivo, normalmente `public`, para todas las tablas de esta fase.
9. Preparar el flujo de migraciones en Supabase, ya sea con CLI o SQL versionado aplicado manualmente.
10. Verificar que no se necesita configurar `Supabase Auth`, buckets, `Realtime` ni politicas `RLS` en esta fase.

### Proyecto objetivo actual

- `project_ref`: `tgfsuyxpibjtvvskvmhu`
- `supabase_url`: `https://tgfsuyxpibjtvvskvmhu.supabase.co`
- `region`: `WestEU (Ireland)`
- `db_host`: `db.tgfsuyxpibjtvvskvmhu.supabase.co`
- `database_name`: `postgres`
- `database_port`: `5432`

### Dato pendiente para cerrar la fase operativamente

- falta la contrasena real del usuario `postgres` para construir y verificar `DATABASE_URL` y `DATABASE_DIRECT_URL` sin placeholder

### Estado actual de verificacion

- las variables `DATABASE_URL` y `DATABASE_DIRECT_URL` ya estan presentes en el entorno local
- el proyecto objetivo y su region ya estan identificados
- la autenticacion MCP contra Supabase ya esta configurada
- la verificacion de conexion para runtime se completo correctamente usando el pooler `aws-0-eu-west-1.pooler.supabase.com`
- la conexion validada devuelve `postgres` como base de datos, `postgres` como usuario efectivo y `UTC` como zona horaria
- la verificacion de conexion directa a Postgres desde esta maquina sigue pendiente con el host `db.tgfsuyxpibjtvvskvmhu.supabase.co`
- el host directo resolvio por `nslookup` a una direccion IPv6, pero la conexion directa desde este entorno no avanzo correctamente

### Bloqueo actual para cerrar la fase

Se necesita una de estas dos opciones:

1. usar la cadena de conexion del `Supabase pooler`, normalmente mas compatible desde entornos sin salida IPv6 funcional
2. verificar desde una red o maquina con conectividad IPv6 operativa hacia el host directo de la base de datos

La Fase 2 queda validada para runtime de la aplicacion usando el pooler. La validacion de la URL directa queda como comprobacion administrativa pendiente, no como bloqueo para continuar con la migracion.

### Tareas detalladas

1. Crear el proyecto en Supabase con nombre, region y contrasena de base de datos definitivos.
2. Registrar en documentacion interna:
   proyecto
   region
   referencia del proyecto
   entorno al que corresponde
3. Recuperar y guardar de forma segura:
   cadena de conexion directa a Postgres
   cadena de conexion para pooler, si se usara
   credenciales necesarias para tareas de administracion
4. Definir la estrategia de conexiones.
   Recomendacion:
   usar `DATABASE_URL` para runtime
   usar `DATABASE_DIRECT_URL` para migraciones pesadas y carga de datos si se necesita evitar limitaciones del pooler
5. Confirmar que el servidor donde corre Express puede alcanzar la base de datos de Supabase.
6. Revisar limites de conexiones del plan de Supabase para dimensionar el pool de `pg`.
7. Decidir si la tabla de sesiones la creara automaticamente `connect-pg-simple` o si se versionara tambien como migracion SQL.
8. Preparar el canal operativo para aplicar migraciones y ejecutar carga de datos con trazabilidad.
9. Verificar manualmente desde un cliente SQL que la conexion responde antes de tocar la app.

### Configuracion recomendada

- usar `UTC` como referencia temporal de base de datos
- usar SSL en todas las conexiones
- conservar una URL directa para administracion y una URL de runtime separada si el entorno lo requiere
- no usar `anon key` ni `service_role key` desde el backend para esta fase, porque la app se conectara por Postgres
- no habilitar componentes no necesarios de Supabase en esta etapa

### Entregables

- proyecto de Supabase creado
- conexion verificada desde entorno local o de despliegue
- variables de entorno definitivas documentadas
- criterio claro sobre uso de pooler o conexion directa
- estrategia de backups confirmada
- identificacion completa del proyecto objetivo

### Criterio de cierre

Supabase esta listo para recibir migraciones y datos, y la aplicacion ya tiene definidos sus endpoints de conexion y operativa basica.

## Fase 3. Diseno del esquema Postgres

### Objetivo

Traducir `src/database/schema.js` a migraciones SQL compatibles con Supabase.

### Tareas

1. Recrear tablas, indices, claves unicas, `check constraints` y `foreign keys`.
2. Convertir tipos SQLite a tipos reales de Postgres.
3. Reproducir cascadas y restricciones funcionales existentes.
4. Eliminar la logica de alteracion incremental embebida en arranque.
5. Crear migraciones versionadas para entorno Supabase.

### Conversiones de tipos recomendadas

- `INTEGER PRIMARY KEY AUTOINCREMENT` -> `integer generated by default as identity`
- `TEXT` con fechas -> `date`
- `TEXT` con horas -> `time`
- `TEXT` de marcas temporales -> `timestamptz`
- `INTEGER` para flags como `is_active` -> `boolean`
- `REAL` -> `numeric` o `double precision` segun necesidad

### Puntos delicados del esquema

1. `evaluation_tasks.task_type` ahora se asegura con una alteracion condicional en `schema.js`.
   En Postgres debe quedar integrado en migraciones formales.
2. `student_grades` depende de una `UNIQUE(task_id, student_id)` para el `upsert`.
3. `attendance_records` y `conversation_participants` usan claves compuestas y comportamiento relacional sensible.

### Entregables

- migracion inicial SQL para Postgres
- migraciones posteriores si se separa algun ajuste incremental

### Resultado actual

- migracion inicial creada en `supabase/migrations/20260416133000_initial_schema.sql`
- migracion aplicada correctamente al proyecto Supabase de desarrollo
- esquema `public` provisionado con las 19 tablas funcionales previstas
- indices custom creados: 21
- `evaluation_tasks.task_type` ya queda integrado en el esquema inicial y no depende de logica incremental en arranque

### Pendientes derivados de esta fase

- la futura importacion de datos debera normalizar cualquier `task_type` legacy invalido antes de insertar en Postgres
- `server.js` y `src/database/schema.js` todavia no se han desacoplado del flujo SQLite actual; eso corresponde a la Fase 4

### Criterio de cierre

Supabase puede provisionar un esquema equivalente al actual sin depender de `ensureSchema()`.

## Fase 4. Nueva capa de conexion y configuracion

### Objetivo

Preparar la app para usar Postgres sin tocar aun la logica funcional.

### Archivos objetivo

- `src/database/connection.js`
- `src/config/env.js`
- `.env.example`
- `server.js`

### Tareas

1. Reemplazar la conexion SQLite por un pool de Postgres.
2. Exponer helpers equivalentes para consultas simples y transacciones.
3. Retirar dependencias de `DB_PATH`.
4. Cambiar el arranque para que no cree el esquema al iniciar.
5. Mantener una interfaz lo bastante estable para minimizar cambios en modelos.

### Resultado actual

- `src/database/connection.js` ya expone seleccion por proveedor con `DB_CLIENT`
- `sqlite` sigue siendo el valor por defecto para no romper el estado actual mientras los modelos siguen pendientes de migracion
- se ha introducido un pool de `pg` con verificacion de conexion y adaptador base para Postgres
- `server.js` ya no depende directamente de `ensureSchema()` y ahora usa `ensureDatabaseReady()`
- con `DB_CLIENT=sqlite` el arranque sigue preparando el esquema local actual
- con `DB_CLIENT=postgres` el arranque valida la conexion a Postgres sin intentar crear el esquema en runtime

### Cambios aplicados

- nueva dependencia: `pg`
- `.env.example` actualizado con `DB_CLIENT`, `DATABASE_POOL_MAX` y `DATABASE_SSL`
- el log de arranque ahora informa del proveedor de base de datos activo

### Verificacion realizada

- `ensureDatabaseReady()` devuelve `sqlite` con la configuracion actual por defecto
- `ensureDatabaseReady()` devuelve `postgres` al forzar `DB_CLIENT=postgres`

### Limite actual de la fase

Aunque la capa de conexion ya soporta Postgres, los modelos siguen usando SQL orientado a SQLite. Por tanto, activar `DB_CLIENT=postgres` en la app completa antes de la Fase 6 puede hacer que algunas rutas fallen. El cambio seguro en esta fase es dejar preparada la infraestructura de conexion, no conmutar todavia todo el runtime funcional.

### Criterio de cierre

La aplicacion puede arrancar con configuracion de Postgres y la conexion base queda centralizada.

## Fase 5. Migracion del almacenamiento de sesiones

### Objetivo

Sacar las sesiones de SQLite manteniendo el flujo actual de autenticacion.

### Archivos objetivo

- `src/config/session.js`
- `package.json`
- `package-lock.json`

### Tareas

1. Sustituir `connect-sqlite3` por `connect-pg-simple`.
2. Mantener `req.session.user` como contrato actual.
3. Mantener `requireAuth` y `requireGuest` sin cambios de comportamiento.
4. Verificar cookies y expiracion en desarrollo y produccion.

### Resultado actual

- `src/config/session.js` ya soporta dos stores: `sqlite` y `postgres`
- el store se selecciona con `SESSION_STORE`
- si `SESSION_STORE` no se define, el comportamiento por defecto sigue siendo `sqlite` mientras la app no haya migrado por completo
- si `SESSION_STORE=postgres`, las sesiones se almacenan en Postgres sin cambiar el contrato de `req.session.user`
- se ha mantenido intacto el flujo de `requireAuth`, `requireGuest`, login y logout

### Cambios aplicados

- nueva dependencia: `connect-pg-simple`
- nueva migracion: `supabase/migrations/20260416150000_session_store.sql`
- nueva tabla de sesiones en Supabase: `public.user_sessions`
- `.env.example` actualizado con `SESSION_STORE`, `SESSION_DATABASE_URL`, `SESSION_DATABASE_POOL_MAX` y `SESSION_TABLE`

### Verificacion realizada

- la seleccion por defecto devuelve `sqlite`
- al forzar `SESSION_STORE=postgres`, la configuracion devuelve `postgres`
- la app carga correctamente con `SESSION_STORE=sqlite`
- la app carga correctamente con `SESSION_STORE=postgres`
- la tabla `public.user_sessions` existe en Supabase

### Decision de implementacion

En lugar de forzar ya la sustitucion total del store SQLite, se ha dejado soporte dual para poder mover las sesiones a Postgres antes de completar la migracion de todos los modelos. Esto permite activar el almacenamiento de sesiones en Postgres de forma segura e independiente del proveedor de datos principal.

### Consideraciones

- no se migraran sesiones activas
- tras despliegue se forzara relogin

### Activacion prevista

- desarrollo actual: `SESSION_STORE=sqlite`
- validacion de sesiones en Postgres: `SESSION_STORE=postgres`
- estado final deseado una vez avance la migracion: `SESSION_STORE=postgres`

### Criterio de cierre

Login y logout funcionan igual que antes, y la app ya puede almacenar sesiones en Postgres al activar `SESSION_STORE=postgres`.

## Fase 6. Adaptacion de modelos SQL

### Objetivo

Migrar todos los modelos a SQL compatible con Postgres.

### Regla general de conversion

1. `?` -> `$1`, `$2`, ...
2. `db.get` -> helper equivalente que devuelva una fila
3. `db.all` -> helper equivalente que devuelva varias filas
4. `db.run` -> `query` con `rowCount` o `RETURNING`
5. `lastID` -> `INSERT ... RETURNING id`

### Bloque 5.1. Usuarios y autenticacion

#### Archivos

- `src/models/user.model.js`
- `src/services/auth.service.js`

#### Tareas

1. Adaptar consultas de usuarios a Postgres.
2. Revisar las busquedas con `LIKE` y convertirlas a `ILIKE` si se quiere mantener comportamiento parecido.
3. Verificar altas, actualizaciones, cambio de estado y cambio de contrasena.

#### Riesgos

- diferencias de sensibilidad a mayusculas en busquedas

### Bloque 5.2. Incidencias

#### Archivo

- `src/models/incident.model.js`

#### Tareas

1. Adaptar filtros y ordenaciones.
2. Revisar busquedas por texto con `ILIKE`.
3. Validar creacion y cambio de estado.

### Bloque 5.3. Anuncios

#### Archivo

- `src/models/announcement.model.js`

#### Tareas

1. Adaptar consultas y estadisticas.
2. Reemplazar comparaciones temporales SQLite por expresiones Postgres.
3. Validar crear, editar y eliminar.

### Bloque 5.4. Chat

#### Archivo

- `src/models/chat.model.js`

#### Tareas

1. Adaptar transacciones de creacion de conversaciones y mensajes.
2. Reescribir calculo de no leidos.
3. Revisar orden temporal de mensajes y conversaciones.
4. Mantener la logica de `private_key` y conflictos unicos.

#### Riesgos

- comparaciones temporales con `datetime(...)`
- consistencia de `last_read_at` y `last_message_at`

### Bloque 5.5. Calendario y horario

#### Archivos

- `src/models/general-event.model.js`
- `src/models/personal-event.model.js`
- `src/models/schedule.model.js`

#### Tareas

1. Reescribir condiciones de eventos futuros sin concatenaciones SQLite de fecha y hora.
2. Asegurar que `date` y `time` de Postgres conservan el orden esperado.
3. Validar listados, detalle, creacion, edicion y borrado.

### Bloque 5.6. Academico

#### Archivo

- `src/models/academic.model.js`

#### Tareas

1. Adaptar todas las consultas con joins, agregados y subconsultas.
2. Adaptar transacciones de asistencia.
3. Mantener el `upsert` de `student_grades` usando `ON CONFLICT` de Postgres.
4. Verificar calculos de resumen y ordenaciones.

#### Riesgos

- es el modelo mas grande y sensible
- tiene agregados, subconsultas y transacciones
- cualquier regresion aqui impacta resumen, calificaciones y asistencia

### Bloque 5.7. Dashboard

#### Archivo

- `src/models/dashboard.model.js`

#### Tareas

1. Reescribir comparaciones de fechas y ventanas temporales.
2. Validar agenda, incidencias relevantes, anuncios recientes y conversaciones pendientes.
3. Confirmar que el dashboard no pierde orden ni relevancia funcional.

### Resultado actual

- `src/models/user.model.js` migrado para manejar booleanos, busquedas compatibles y `RETURNING id`
- `src/models/incident.model.js` migrado con filtros y altas compatibles con Postgres
- `src/models/announcement.model.js` migrado con estadisticas temporales compatibles con Postgres
- `src/models/general-event.model.js`, `src/models/personal-event.model.js` y `src/models/schedule.model.js` migrados con fechas y horas compatibles con Postgres
- `src/models/chat.model.js` migrado a transacciones reales y calculo de no leidos compatible con Postgres
- `src/models/academic.model.js` migrado con `RETURNING`, `GROUP BY` valido en Postgres y transacciones de asistencia adaptadas
- `src/models/dashboard.model.js` migrado con ventanas temporales y comparaciones de mensajes compatibles con Postgres
- `src/database/connection.js` ampliado con parsers numericos, wrapper uniforme para SQLite y transacciones reales en Postgres

### Verificacion realizada

- se ejecuto un smoke test real contra Supabase Postgres con `DB_CLIENT=postgres`
- el test creo datos minimos, ejecuto operaciones de todos los modelos y limpio despues
- se validaron altas y lecturas en usuarios, incidencias, anuncios, calendario, horario, chat, academico y dashboard
- se corrigieron durante la verificacion dos diferencias reales de Postgres:
  - `ROUND(double precision, integer)` en el resumen academico
  - `GROUP BY` mas estricto en consultas agregadas de asistencia

### Estado al cierre de la fase

- la capa de modelos ya funciona con Postgres
- se mantiene compatibilidad transitoria con SQLite mientras no se migren aun los scripts y seeds de base de datos
- ya no hay bloqueos funcionales para ejecutar la app con `DB_CLIENT=postgres` por culpa de `src/models`

### Criterio de cierre de la fase

Todos los modelos funcionan correctamente con `DB_CLIENT=postgres` y la sintaxis especifica de SQLite ya no bloquea la ejecucion de `src/models` sobre Postgres.

## Fase 7. Migracion de scripts de base de datos

### Objetivo

Adaptar seeds y scripts auxiliares para el nuevo entorno.

### Archivos objetivo

- `src/database/seed.js`
- `src/database/grant-admin-academic.js`
- `src/database/make-admin-courses-distinct.js`
- `src/database/check-admin-academic.js`

### Tareas

1. Reescribir el seed para Postgres.
2. Eliminar `DELETE FROM sqlite_sequence`.
3. Reemplazar `INSERT OR IGNORE` por `ON CONFLICT DO NOTHING`.
4. Revisar que cualquier script de comprobacion o mantenimiento siga siendo valido.

### Resultado actual

- `src/database/seed.js` reescrito sobre la nueva capa `getDb()` y `db.transaction()`
- el seed ya no depende de `prepare()` ni de sentencias SQLite-only para funcionar en Postgres
- el reseteo de datos usa `TRUNCATE ... RESTART IDENTITY CASCADE` en Postgres y mantiene el borrado ordenado en SQLite
- `src/database/grant-admin-academic.js` adaptado a inserciones idempotentes en Postgres
- `src/database/make-admin-courses-distinct.js` adaptado a transacciones uniformes
- `src/database/check-admin-academic.js` ya funciona sin cambios SQLite-especificos

### Verificacion realizada

- seed ejecutado correctamente contra Supabase con `DB_CLIENT=postgres`
- conteos finales verificados en Postgres:
  - `users`: 4
  - `incidents`: 4
  - `announcements`: 3
  - `general_events`: 3
  - `personal_events`: 2
  - `schedule_blocks`: 8
  - `academic_groups`: 3
  - `academic_subjects`: 4
  - `teaching_assignments`: 17
  - `students`: 12
  - `group_students`: 12
  - `evaluation_categories`: 9
  - `evaluation_tasks`: 3
  - `student_grades`: 12
  - `attendance_sessions`: 2
  - `attendance_records`: 8
- `check-admin-academic.js` verificado con `admin` y 12 asignaciones academicas esperadas
- `grant-admin-academic.js` y `make-admin-courses-distinct.js` ejecutados correctamente sobre Postgres

### Decision de implementacion

Se ha mantenido compatibilidad transitoria con SQLite en los scripts para no romper utilidades locales durante la transicion, pero el camino de Postgres ya queda validado y operativo.

### Criterio de cierre

Existe un seed compatible con Postgres y no queda ningun script operativo atado a SQLite.

## Fase 8. Migracion de datos reales

### Objetivo

Mover los datos actuales de SQLite a Supabase Postgres sin romper relaciones.

### Estrategia recomendada

Preservar ids existentes durante la carga para evitar remapeos de claves foraneas.

### Orden de carga sugerido

1. `users`
2. `incidents`
3. `announcements`
4. `conversations`
5. `conversation_participants`
6. `messages`
7. `general_events`
8. `personal_events`
9. `schedule_blocks`
10. `academic_groups`
11. `academic_subjects`
12. `teaching_assignments`
13. `students`
14. `group_students`
15. `evaluation_categories`
16. `evaluation_tasks`
17. `student_grades`
18. `attendance_sessions`
19. `attendance_records`

### Tareas

1. Crear un script de exportacion desde SQLite.
2. Crear un script de insercion en Postgres preservando ids.
3. Ajustar secuencias tras la insercion.
4. Validar conteos tabla a tabla.
5. Validar algunas relaciones manualmente.

### Resultado actual

- script creado: `src/database/migrate-sqlite-to-postgres.js`
- script npm creado: `npm run migrate:sqlite-to-postgres`
- la migracion trunca el destino Postgres, preserva IDs del origen SQLite y reajusta las secuencias al final
- la migracion limpia tambien `public.user_sessions` para evitar sesiones invalidas tras el cambio de datos

### Ejecucion realizada

- origen usado: `data/app.db`
- destino usado: proyecto Supabase de desarrollo sobre `aws-0-eu-west-1.pooler.supabase.com`
- migracion ejecutada correctamente

### Conteos migrados

- `users`: 5
- `incidents`: 4
- `announcements`: 3
- `conversations`: 0
- `conversation_participants`: 0
- `messages`: 0
- `general_events`: 3
- `personal_events`: 2
- `schedule_blocks`: 8
- `academic_groups`: 3
- `academic_subjects`: 4
- `teaching_assignments`: 17
- `students`: 12
- `group_students`: 12
- `evaluation_categories`: 12
- `evaluation_tasks`: 6
- `student_grades`: 24
- `attendance_sessions`: 2
- `attendance_records`: 8

### Validacion realizada

- conteos SQLite y Postgres iguales para las 19 tablas funcionales
- validaciones relacionales sin huerfanos en las comprobaciones implementadas:
  - incidencias -> usuarios
  - anuncios -> usuarios
  - mensajes -> conversaciones
  - notas -> tareas
  - sesiones de asistencia -> asignaciones docentes
- `task_type` legacy del origen se normaliza durante la importacion si hiciera falta

### Estado al cierre de la fase

- los datos reales de SQLite ya estan cargados en Supabase Postgres de desarrollo
- el entorno Supabase ya no contiene solo el seed de ejemplo, sino la informacion migrada desde `data/app.db`

### Validaciones minimas

- numero de filas por tabla coincide
- relaciones principales no tienen huerfanos
- usuarios pueden seguir autenticando con hashes actuales
- conversaciones y mensajes mantienen su historial
- notas y asistencias mantienen integridad

### Criterio de cierre

Los datos reales estan cargados en Supabase Postgres con integridad referencial correcta.

## Fase 9. Validacion funcional

### Objetivo

Comprobar que la app se comporta igual tras la migracion.

### Bateria de comprobacion

1. Login y logout.
2. Listado, alta, edicion y estado de usuarios.
3. Listado, filtro, alta y cambio de estado de incidencias.
4. Listado, alta, edicion y borrado de anuncios.
5. Conversaciones privadas y de grupo.
6. Envio de mensajes y contador de no leidos.
7. Calendario general: listado, alta, detalle, edicion, borrado.
8. Calendario personal: listado, alta, detalle, edicion, borrado.
9. Horario docente: listado, alta, edicion, borrado.
10. Modulo academico: grupos visibles, categorias, tareas, notas, asistencia y resumen.
11. Dashboard: agenda, incidencias, anuncios y conversaciones.

### Resultado actual

- script de validacion funcional creado: `scripts/validate-postgres-smoke.js`
- script npm creado: `npm run smoke:postgres`
- la validacion arranca la app contra Postgres y sesiones en Postgres, ejecuta peticiones HTTP reales y cierra el servidor al terminar

### Verificacion realizada

- acceso anonimo a `/dashboard` redirige a `/login`
- login admin correcto con sesion en Postgres
- login profesor correcto con sesion en Postgres
- logout correcto para admin y profesor
- modulos verificados con `200` en entorno Postgres:
  - `/dashboard`
  - `/usuarios` como admin
  - `/incidencias`
  - `/comunicados`
  - `/calendario/general`
  - `/calendario/personal`
  - `/calendario/horario`
  - `/academico`
  - resumen academico de admin y profesor
  - `/mensajeria` y detalle de conversacion
- permisos verificados:
  - profesor redirigido desde `/usuarios` a `/dashboard`
- operaciones de escritura verificadas por HTTP real:
  - crear incidencia y cambiar su estado
  - crear comunicado
  - crear evento personal
  - crear grupo de mensajeria y enviar mensaje
- comprobacion posterior en base de datos validada para las escrituras anteriores
- los datos creados por el smoke test se limpian al finalizar

### Riesgos residuales

- la validacion funcional es de tipo smoke test, no una suite completa de regresion visual ni de validacion exhaustiva de formularios
- sigue apareciendo un `DeprecationWarning` de `url.parse()` procedente de dependencias externas del stack de sesiones/Postgres; no bloquea el funcionamiento actual

### Estado al cierre de la fase

- la aplicacion funciona de extremo a extremo contra Supabase Postgres en el flujo principal validado
- autenticacion, sesiones, listados clave, permisos y varias escrituras criticas ya han sido comprobadas en runtime real

### Resultado esperado

No hay regresiones funcionales perceptibles respecto al comportamiento actual.

## Fase 10. Limpieza y retirada de SQLite

### Objetivo

Eliminar dependencias residuales de SQLite una vez validada la migracion.

### Tareas

1. Eliminar dependencias `sqlite`, `sqlite3` y `connect-sqlite3` del proyecto.
2. Retirar referencias a `DB_PATH` y a `data/app.db`.
3. Eliminar o archivar scripts obsoletos exclusivos de SQLite.
4. Actualizar documentacion del proyecto.

### Resultado actual

- `src/database/connection.js` simplificado a Postgres-only
- `src/config/session.js` simplificado a Postgres-only
- `src/database/seed.js` simplificado a Postgres-only
- `.env.example` ya no expone `DB_CLIENT`, `SESSION_STORE` ni `DB_PATH`
- `package.json` ya no incluye script de migracion SQLite -> Postgres
- palabras clave del proyecto actualizadas de `sqlite` a `postgres`

### Retirada realizada

- dependencias eliminadas: `sqlite`, `sqlite3`, `connect-sqlite3`
- archivos retirados por obsoletos:
  - `src/database/schema.js`
  - `src/database/migrate-sqlite-to-postgres.js`

### Verificacion realizada

- no quedan referencias activas a SQLite en `src`, `package.json`, `package-lock.json` ni `.env.example`
- arranque de la app verificado correctamente en Postgres
- `npm run smoke:postgres` ejecutado de nuevo con exito tras la retirada completa de SQLite

### Estado al cierre de la fase

- la aplicacion queda operativa solo sobre Supabase Postgres
- las sesiones quedan operativas solo sobre Postgres
- el flujo normal de ejecucion ya no depende de SQLite en codigo, configuracion ni dependencias npm

### Nota operativa

Los archivos locales historicos como `data/app.db` o `data/sessions.sqlite` pueden conservarse temporalmente como copia o referencia manual, pero ya no participan en el runtime de la aplicacion.

### Criterio de cierre

La aplicacion ya no depende de SQLite en codigo, configuracion ni documentacion operativa.

## Lista de archivos previsiblemente afectados

### Configuracion y arranque

- `.env.example`
- `package.json`
- `package-lock.json`
- `server.js`
- `src/config/env.js`
- `src/config/session.js`
- `src/database/connection.js`

### Configuracion en Supabase

- proyecto de Supabase
- region del proyecto
- cadenas de conexion directas y/o pooler
- ajustes de backups y recuperacion
- operativa de migraciones SQL
- verificaciones de acceso desde el entorno de despliegue

### Base de datos

- `src/database/schema.js`
- `src/database/seed.js`
- `src/database/grant-admin-academic.js`
- `src/database/make-admin-courses-distinct.js`
- `src/database/check-admin-academic.js`
- nuevas migraciones SQL para Supabase
- nuevo script de migracion de datos si se crea dentro del repo

### Modelos

- `src/models/user.model.js`
- `src/models/incident.model.js`
- `src/models/announcement.model.js`
- `src/models/chat.model.js`
- `src/models/general-event.model.js`
- `src/models/personal-event.model.js`
- `src/models/schedule.model.js`
- `src/models/academic.model.js`
- `src/models/dashboard.model.js`

## Riesgos principales

1. Diferencias semanticas entre SQLite y Postgres en fechas y comparaciones temporales.
2. Diferencias de `LIKE` frente a `ILIKE`.
3. Dependencia de `CURRENT_TIMESTAMP` y ordenacion temporal en chat y dashboard.
4. Modulo academico por volumen de consultas y transacciones.
5. Ausencia de una suite de tests automatizados visible en el repo.

## Orden recomendado de implementacion

1. Fase 1: decisiones tecnicas.
2. Fase 2: configuracion del proyecto en Supabase.
3. Fase 3: esquema Postgres y migraciones.
4. Fase 4: conexion y configuracion base.
5. Fase 5: sesiones en Postgres.
6. Fase 6: modelos por bloques, empezando por usuarios e incidencias.
7. Fase 7: scripts y seeds.
8. Fase 8: migracion de datos.
9. Fase 9: validacion funcional.
10. Fase 10: retirada de SQLite.

## Definicion de terminado

La migracion se considerara terminada cuando:

- la app arranque y funcione contra Supabase Postgres
- el proyecto de Supabase quede configurado y operativo para desarrollo y despliegue
- el login actual siga funcionando sin cambios para el usuario
- las sesiones se almacenen en Postgres
- todos los modulos principales pasen la validacion funcional
- no queden dependencias activas de SQLite en el flujo normal de ejecucion

## Nota final

Este documento describe el plan de ejecucion. No implica comenzar la implementacion inmediata. La recomendacion es ejecutar las fases en orden y cerrar cada una con verificacion antes de avanzar a la siguiente.
