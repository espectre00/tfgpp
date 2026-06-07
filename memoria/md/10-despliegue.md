# 9. Despliegue e instalación

## 9.1. Requisitos

Para ejecutar la aplicación se necesita:

- **Node.js** versión 18 o superior y **npm**.
- Acceso a una base de datos **PostgreSQL** (en el proyecto se utiliza **Supabase** como servicio gestionado, pero sirve cualquier instancia de PostgreSQL).
- Opcionalmente, una cuenta de **Pusher** para habilitar la mensajería y las notificaciones en tiempo real.

## 9.2. Configuración mediante variables de entorno

Toda la configuración se realiza a través de variables de entorno, partiendo de la plantilla `.env.example`. Las principales son:

*Tabla 6. Variables de entorno principales.*

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor (3000 por defecto). |
| `NODE_ENV` | Entorno de ejecución (`development` / `production`). |
| `APP_NAME` | Nombre de la aplicación que se muestra en la interfaz. |
| `SESSION_SECRET` | Secreto para firmar las sesiones (obligatorio en producción). |
| `SESSION_COOKIE_SECURE` | Controla si la *cookie* exige HTTPS (`auto` en producción). |
| `DATABASE_URL` | Cadena de conexión a PostgreSQL (runtime). |
| `DATABASE_DIRECT_URL` | Conexión directa, reservada para migraciones y tareas administrativas. |
| `DATABASE_POOL_MAX` | Tamaño máximo del *pool* de conexiones. |
| `DATABASE_SSL` | Activación de SSL en la conexión. |
| `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER` | Credenciales de Pusher (tiempo real). |

Los valores reales **no se incluyen en el repositorio**: cada entorno define su propio fichero `.env`.

## 9.3. Base de datos y migraciones

El esquema de la base de datos se gestiona mediante **migraciones** SQL versionadas, ubicadas en `supabase/migrations/`. Cada migración lleva una marca temporal en su nombre y representa un cambio incremental del esquema (creación de tablas, adición de columnas, nuevos módulos, etc.). El proyecto cuenta con **25 migraciones**, que reflejan la evolución del sistema —desde el esquema inicial hasta los últimos módulos de comunicados, partes, configuración del centro o cierre de evaluación—.

Para disponer de datos con los que probar la aplicación, existe un *script* de **datos de ejemplo** (`npm run seed`) que crea usuarios de cada rol, un curso académico completo (etapas, niveles, grupos, asignaturas, horarios y aulas), alumnado, calificaciones, asistencia, incidencias, partes, comunicados y eventos.

## 9.4. Instalación y ejecución

El procedimiento de puesta en marcha es:

1. **Clonar** el repositorio e instalar las dependencias con `npm install`.
2. **Crear** el fichero `.env` a partir de `.env.example` y completarlo con la configuración del entorno.
3. **Aplicar** las migraciones sobre la base de datos PostgreSQL.
4. (Opcional) **Cargar** datos de ejemplo con `npm run seed`.
5. **Compilar** los estilos con `npm run css:build`.
6. **Arrancar** la aplicación:
   - en desarrollo, `npm run dev` (con recarga automática mediante *nodemon* y *livereload*);
   - en producción, `npm start`.

Una vez arrancada, la aplicación queda disponible en `http://localhost:3000` (o el puerto configurado), y el *endpoint* `GET /health` permite verificar que el servidor y la base de datos responden correctamente.

## 9.5. Consideraciones de despliegue en producción

Para un despliegue en producción se recomienda: definir `NODE_ENV=production` y un `SESSION_SECRET` robusto; servir la aplicación tras un proxy inverso con HTTPS (activando `TRUST_PROXY`); habilitar las credenciales de Pusher; y rotar todos los secretos antes de la entrega. La elección de **Supabase** simplifica esta fase, al proporcionar PostgreSQL gestionado con SSL y copias de seguridad sin administración manual del servidor.
