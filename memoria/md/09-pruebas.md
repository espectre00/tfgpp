# 8. Pruebas

## 8.1. Estrategia de pruebas

Para garantizar la calidad y evitar regresiones se ha optado por una batería de **pruebas de integración automatizadas**. Frente a las pruebas unitarias (que aíslan funciones concretas), las pruebas de integración ejercitan la aplicación **de extremo a extremo**: levantan el servidor real, realizan peticiones HTTP autenticadas y comprueban tanto la respuesta como el efecto sobre la base de datos. Esta elección es coherente con la naturaleza del proyecto, en el que lo importante es que los **flujos completos** (con sus permisos, su validación y su persistencia) funcionen correctamente.

Las pruebas utilizan el **ejecutor de pruebas integrado de Node.js** (`node:test`) junto con el módulo de aserciones `node:assert`, sin dependencias externas de *testing*.

## 8.2. Infraestructura de pruebas

Un conjunto de utilidades (`tests/helpers`) facilita la escritura de las pruebas:

- un **cliente de sesión** que mantiene las *cookies* y el *token* CSRF entre peticiones, imitando a un navegador;
- funciones para **arrancar y detener** el servidor de pruebas;
- ayudantes para **iniciar sesión** con cada rol y para **crear y eliminar usuarios** temporales.

Todas las suites se ejecutan con el comando `npm test`, que lanza secuencialmente cada fichero de pruebas y detiene el proceso si alguno falla.

## 8.3. Cobertura

La batería consta de **21 suites de pruebas** que cubren los aspectos más críticos de cada módulo. Entre ellas:

*Tabla 5. Cobertura de las pruebas de integración por área.*

| Área | Qué se comprueba |
|---|---|
| Autenticación y permisos | Acceso restringido por rol, redirecciones, control de acceso. |
| Gestión de usuarios | Alta/edición y el permiso de acceso al panel de dirección. |
| Panel de dirección | Que solo accede quien tiene el permiso. |
| Validación de formularios | Que las entradas inválidas se rechazan. |
| Incidencias | Permisos y registro del historial de cambios. |
| Comunicados | Publicación, lectura y seguimiento. |
| Notificaciones | El *endpoint* de notificaciones de la barra superior. |
| Partes | El flujo completo de creación y cambio de estado. |
| Mensajería | Gestión de grupos, archivado por usuario y filtros de búsqueda. |
| Calendario | Persistencia de preferencias y permisos de creación rápida. |
| Módulo académico | Flujos del espacio de trabajo del profesorado. |
| Registro de alumnado | El camino feliz de alta y matrícula. |
| Configuración del centro | Operaciones de administración. |
| Configuración académica | Permisos, CRUD de cursos, **guardas de borrado** (que impiden borrar elementos con dependencias) y el flujo del asistente. |

Especial mención merecen las pruebas de **guardas de borrado** de la configuración académica, que verifican que no se pueda eliminar un elemento (una etapa, un nivel, un curso…) del que dependan otros datos, protegiendo así la integridad referencial.

## 8.4. Comprobación de salud y *smoke test*

La aplicación expone un *endpoint* de **comprobación de salud** (`GET /health`) que verifica la conexión con la base de datos y responde con un estado `healthy` (200) o `unhealthy` (503). Este *endpoint* es útil para la monitorización en producción y para los sistemas de despliegue. Además, existe un *script* de **prueba de humo** (`npm run smoke:postgres`) que valida la conectividad con PostgreSQL.

## 8.5. Análisis estático

Como complemento a las pruebas funcionales, se emplea **ESLint** (`npm run lint`) para el análisis estático del código, lo que ayuda a detectar errores comunes y a mantener un estilo de codificación uniforme en todo el proyecto.
