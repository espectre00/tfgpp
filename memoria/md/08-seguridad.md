# 7. Seguridad

La seguridad ha sido una preocupación central del proyecto, no un añadido posterior, dado que el sistema maneja **datos personales y académicos**, en muchos casos de menores. Las medidas adoptadas siguen las recomendaciones de referencia en seguridad de aplicaciones web [18, 20]. Este capítulo reúne dichas medidas, organizadas por ámbito.

## 7.1. Autenticación y contraseñas

Las contraseñas **nunca se almacenan en claro**. Se cifran con **bcrypt**, un algoritmo de *hashing* diseñado específicamente para contraseñas, que incorpora una *sal* aleatoria y un coste computacional configurable que dificulta los ataques de fuerza bruta. En el inicio de sesión, la contraseña introducida se compara con el *hash* almacenado mediante la función de verificación de bcrypt, sin necesidad de descifrar nada. El servicio de autenticación comprueba además que la cuenta esté **activa** antes de validar la contraseña:

![Código 3. Verificación de credenciales con bcrypt.](../img/codigo-login.png)

*Código 3. Autenticación de usuario: cuenta activa y verificación con bcrypt (`auth.service.js`).*

## 7.2. Gestión de sesiones

La sesión se gestiona con **express-session** y se almacena del lado del servidor en **PostgreSQL** (mediante `connect-pg-simple`), no en la *cookie*. La *cookie* de sesión solo contiene un identificador y está configurada con las opciones de seguridad recomendadas:

- `httpOnly`: la *cookie* no es accesible desde JavaScript, lo que mitiga el robo de sesión por XSS.
- `sameSite: 'lax'`: limita el envío de la *cookie* en peticiones de terceros, reforzando la protección anti-CSRF.
- `secure`: en producción la *cookie* solo viaja por HTTPS.
- `maxAge` de 8 horas, con expiración automática.

Además, **la sesión se regenera tras un inicio de sesión correcto**, lo que neutraliza los ataques de fijación de sesión, y las sesiones caducadas se purgan periódicamente. En producción se exige obligatoriamente un `SESSION_SECRET` fuerte.

## 7.3. Protección frente a CSRF

Todas las operaciones que **modifican datos** (métodos `POST`, `PUT`, `PATCH`, `DELETE`) están protegidas frente a *Cross-Site Request Forgery* mediante un **token sincronizado con la sesión**, siguiendo el patrón recomendado por OWASP [19]. El servidor genera un *token* aleatorio (32 bytes), lo guarda en la sesión y lo inserta en cada formulario como campo oculto; al recibir la petición, comprueba que el *token* enviado coincide con el de la sesión, utilizando una **comparación de tiempo constante** (`crypto.timingSafeEqual`) para evitar ataques de temporización. Las subidas de ficheros (peticiones *multipart*) se validan con un middleware específico tras procesar el archivo.

![Código 4. Comparación segura del token CSRF.](../img/codigo-csrf.png)

*Código 4. Comparación del token CSRF en tiempo constante (`csrf.middleware.js`).*

## 7.4. Cabeceras de seguridad y CSP

Mediante **Helmet** se establecen cabeceras de seguridad HTTP y, en particular, una **política de seguridad de contenidos (CSP)** que restringe los orígenes desde los que se pueden cargar *scripts*, estilos, fuentes, imágenes y conexiones. La política está afinada para permitir solo lo necesario (los recursos propios, las fuentes de Google y los dominios de Pusher para el tiempo real) y bloquear el resto, lo que reduce la superficie de ataques de inyección de contenido. En producción se fuerza, además, la actualización a conexiones seguras (HTTPS).

## 7.5. Validación de entradas

Los datos que llegan del usuario se **validan y sanean** con **express-validator** antes de procesarse. Cada módulo define sus propias cadenas de validación (por ejemplo, longitud y formato de los campos, obligatoriedad, valores permitidos), de modo que los datos incorrectos se rechazan con un mensaje claro y no llegan a la lógica de negocio ni a la base de datos.

## 7.6. Protección de la base de datos

Todo el acceso a la base de datos se realiza mediante **consultas parametrizadas**: los valores nunca se concatenan en el texto SQL, sino que se envían como parámetros separados. Esto **elimina la inyección SQL** como vector de ataque. El adaptador de datos centraliza este comportamiento, y las operaciones que afectan a varias tablas se ejecutan dentro de **transacciones**, garantizando que un fallo a mitad de proceso no deje datos inconsistentes.

![Código 5. Consultas parametrizadas y transacciones.](../img/codigo-transaccion.png)

*Código 5. Conversión de parámetros y ejecución transaccional en el adaptador de datos (`connection.js`).*

## 7.7. Control de acceso (autorización)

Sobre la autenticación se construye un **control de acceso basado en roles y permisos**, aplicado mediante middlewares:

- `requireAuth` exige sesión iniciada para cualquier área privada.
- `requireRoles([...])` (y sus variantes `requireAdmin`, `requireAdminOrTeacher`) restringe el acceso a los roles indicados.
- `requireManagementDashboardAccess` comprueba el permiso específico del panel de dirección.

De este modo, cada módulo solo es accesible para quien debe usarlo: la configuración académica y la gestión de usuarios para administración; el módulo académico para profesorado y administración; el registro de alumnado para secretaría y administración; etc. La autorización se verifica en el **servidor** en cada petición, no solo ocultando opciones en la interfaz.

![Código 6. Middleware de control de acceso por roles.](../img/codigo-roles.png)

*Código 6. Middleware `requireRoles` que restringe el acceso según el rol (`role.middleware.js`).*

## 7.8. Subida de ficheros

Las imágenes (fotos de perfil, logotipo y favicon) se gestionan con **multer** en memoria, con dos controles: un **límite de tamaño** (5 MB) y una **lista blanca de tipos MIME** (JPG, PNG y, según el caso, WEBP). Los ficheros que no cumplen se rechazan con un mensaje al usuario. Las imágenes se guardan en la base de datos y se sirven por rutas versionadas controladas por la aplicación.

## 7.9. Gestión de la configuración sensible

La configuración sensible (cadena de conexión a la base de datos, secreto de sesión, claves de Pusher) **no está escrita en el código**, sino que se externaliza en **variables de entorno** cargadas mediante `dotenv`. El repositorio incluye un fichero `.env.example` con la plantilla de configuración pero sin valores reales. Como medida de cara a la entrega, está previsto rotar los secretos y excluir del repositorio cualquier fichero con credenciales reales.

## 7.10. Resumen

*Tabla 4. Amenazas consideradas y medidas de seguridad adoptadas.*

| Amenaza | Medida adoptada |
|---|---|
| Robo de credenciales | *Hashing* con bcrypt + sal |
| Secuestro de sesión | Sesión en servidor, *cookie* `httpOnly`/`secure`, regeneración en login |
| CSRF | *Token* por sesión + comparación de tiempo constante |
| XSS / inyección de contenido | CSP con Helmet, escape de plantillas, *cookie* `httpOnly` |
| Inyección SQL | Consultas parametrizadas |
| Datos inválidos | Validación con express-validator |
| Acceso no autorizado | Control de acceso por rol/permiso en el servidor |
| Subida de ficheros maliciosos | Límite de tamaño y lista blanca de tipos |
| Exposición de secretos | Variables de entorno fuera del código |
