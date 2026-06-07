# 4. Tecnologías y herramientas

Este capítulo describe y justifica las tecnologías empleadas. La elección se guió por tres criterios: que fueran **tecnologías actuales y demandadas** en el mercado, que formaran un **ecosistema coherente** (un mismo lenguaje en cliente y servidor) y que resultaran **adecuadas al problema**, especialmente en lo relativo a la seguridad y al manejo de datos relacionales.

## 4.1. Lenguaje y entorno de ejecución

El proyecto se desarrolla íntegramente en **JavaScript**, ejecutado en el servidor sobre **Node.js** (versión 18 o superior) [1]. Node.js es un entorno de ejecución basado en el motor V8 que sigue un modelo de E/S asíncrona y no bloqueante, muy apropiado para aplicaciones web con muchas operaciones de entrada/salida concurrentes (peticiones HTTP, consultas a base de datos, mensajería). Usar JavaScript tanto en el servidor como en el navegador reduce el cambio de contexto y permite reutilizar conocimientos y, en ocasiones, código.

La gestión de dependencias se realiza con **npm**, el gestor de paquetes estándar de Node.js. Las dependencias y los *scripts* del proyecto se declaran en el fichero `package.json`.

## 4.2. Servidor web: Express

El servidor HTTP se construye con **Express** [2], el framework web minimalista más extendido de Node.js. Express aporta un sistema de **enrutamiento** y de **middlewares** que encaja perfectamente con la arquitectura por capas del proyecto: cada petición atraviesa una cadena de middlewares (seguridad, sesión, validación de CSRF, etc.) antes de llegar a su controlador. Su flexibilidad y su enorme ecosistema de complementos lo hacen idóneo para un proyecto modular como este.

## 4.3. Motor de plantillas: EJS

Las vistas se generan en el servidor con **EJS** (*Embedded JavaScript*) [3], un motor de plantillas que permite incrustar JavaScript dentro del HTML. Se complementa con **express-ejs-layouts**, que habilita un sistema de *layouts* (plantillas base reutilizables) para no repetir la estructura común de las páginas. Se optó por **renderizado en servidor** (SSR) en lugar de una *single page application* porque simplifica la arquitectura, mejora la carga inicial y resulta más que suficiente para una herramienta interna de gestión.

## 4.4. Base de datos: PostgreSQL y Supabase

La persistencia se apoya en **PostgreSQL** [4], un sistema gestor de bases de datos relacional, de código abierto, robusto y con un fuerte soporte de integridad referencial, transacciones y tipos avanzados. Un dominio como el de un centro educativo —con multitud de entidades relacionadas entre sí— se modela de forma natural con un esquema relacional.

El acceso a la base de datos desde Node.js se realiza con el controlador oficial **node-postgres (`pg`)** [5], utilizando un *pool* de conexiones para reutilizar conexiones y mejorar el rendimiento. En producción, la base de datos se despliega sobre **Supabase** [6], una plataforma que ofrece PostgreSQL como servicio gestionado (con copias de seguridad, conexión segura por SSL y un *pooler* de conexiones), lo que evita tener que administrar manualmente el servidor de base de datos.

Sobre el controlador `pg` se ha construido un pequeño **adaptador de acceso a datos** propio que expone métodos uniformes (`get`, `all`, `run`, `exec`, `transaction`) y que convierte los marcadores de parámetros `?` a la notación `$1, $2…` de PostgreSQL. Este adaptador centraliza el uso de **consultas parametrizadas** (protección frente a inyección SQL) y de **transacciones** (`BEGIN`/`COMMIT`/`ROLLBACK`).

## 4.5. Capa de presentación: Tailwind CSS y DaisyUI

El estilo de la interfaz se construye con **Tailwind CSS** [7], un framework CSS basado en *utility classes* que permite maquetar de forma rápida y consistente directamente en el marcado. Sobre Tailwind se emplea **DaisyUI** [8], una colección de componentes (botones, tarjetas, modales, etc.) y de temas que acelera el desarrollo de una interfaz homogénea. La iconografía utiliza el conjunto **Material Symbols** de Google. Esta combinación permite un sistema de diseño coherente y un soporte responsivo sin escribir grandes cantidades de CSS a mano.

## 4.6. Visualización y calendario: Chart.js y FullCalendar

Para los **gráficos** del panel de dirección se utiliza **Chart.js** [9], una biblioteca ligera que dibuja gráficos sobre `<canvas>`. Para la **agenda**, se emplea **FullCalendar** [10], una biblioteca de calendario interactivo ampliamente usada, que ofrece vistas de mes, semana y día y una buena experiencia de usuario. Ambas se sirven localmente desde el proyecto (no por CDN externo), lo que mejora la privacidad y la disponibilidad.

## 4.7. Comunicación en tiempo real: Pusher

La **mensajería** y las **notificaciones** en tiempo real se implementan con **Pusher** [11], un servicio que abstrae la complejidad de los *websockets* mediante un modelo de canales y eventos de publicación/suscripción. El uso de **canales privados**, autorizados por el propio servidor, garantiza que cada usuario solo reciba los eventos que le corresponden. Frente a una implementación manual de websockets, Pusher reduce drásticamente el esfuerzo y aporta fiabilidad.

## 4.8. Seguridad

La seguridad se apoya en varias bibliotecas especializadas, descritas en detalle en el capítulo 7:

- **Helmet** [12]: establece cabeceras HTTP de seguridad, incluida una política de seguridad de contenidos (CSP).
- **bcrypt** [13]: algoritmo de *hashing* con sal para almacenar las contraseñas de forma segura.
- **express-validator** [14]: validación y saneamiento de los datos de entrada.
- **multer** [15]: gestión de la subida de ficheros (fotos de perfil, logotipo), con límites de tamaño y de tipo.
- **express-session** [16] con **connect-pg-simple** [17]: gestión de sesiones del lado del servidor, almacenadas en PostgreSQL.
- Protección **CSRF** propia mediante *tokens* sincronizados con la sesión.

## 4.9. Herramientas de desarrollo

- **Git** como sistema de control de versiones.
- **ESLint** para el análisis estático del código y el mantenimiento de un estilo coherente.
- **nodemon** para reiniciar automáticamente el servidor durante el desarrollo, junto con **livereload** para refrescar el navegador ante cambios.
- **dotenv** para cargar la configuración desde variables de entorno (fichero `.env`).
- **morgan** para el registro (*logging*) de las peticiones HTTP.
- La **CLI de Tailwind** para compilar las hojas de estilo.

## 4.10. Resumen del *stack*

*Tabla 2. Resumen del stack tecnológico por capas.*

| Capa | Tecnología |
|---|---|
| Lenguaje / entorno | JavaScript · Node.js (≥ 18) |
| Servidor web | Express |
| Vistas | EJS + express-ejs-layouts |
| Estilos / UI | Tailwind CSS + DaisyUI + Material Symbols |
| Base de datos | PostgreSQL (Supabase) · controlador `pg` |
| Tiempo real | Pusher |
| Gráficos / agenda | Chart.js · FullCalendar |
| Seguridad | Helmet · bcrypt · express-validator · multer · express-session |
| Herramientas | Git · ESLint · nodemon · npm · dotenv · morgan |