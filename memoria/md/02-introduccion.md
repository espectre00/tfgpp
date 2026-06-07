# 1. Introducción

## 1.1. Presentación del proyecto

El presente documento constituye la memoria del Proyecto Final de Ciclo del Grado Medio en Sistemas Microinformáticos y Redes, desarrollado de forma conjunta por sus dos autores. El proyecto es el **Gestor Integral de Centro Educativo**, una **aplicación web** de tipo *backoffice* —es decir, una herramienta de uso interno, no destinada al público general— concebida para dar soporte a la gestión diaria de un centro educativo.

Lejos de resolver una única tarea, la aplicación abarca catorce áreas funcionales y se apoya en una base de datos de más de cuarenta tablas, lo que la acerca a un producto real y la convierte en un escaparate de las competencias adquiridas a lo largo del ciclo.

A lo largo de un curso, un centro genera una gran cantidad de información y de tareas administrativas: hay que dar de alta el curso académico con sus etapas, niveles, grupos y asignaturas; asignar profesorado y tutorías; matricular alumnado; calificar y controlar la asistencia; registrar incidencias en los equipos informáticos; documentar partes de conducta; comunicar avisos a todo el claustro; y coordinar reuniones y eventos. En muchos centros, estas tareas se resuelven con herramientas dispersas y poco conectadas entre sí, lo que provoca duplicidad de datos, pérdida de información y una comunicación poco trazable.

La aplicación desarrollada aborda este problema ofreciendo **una única plataforma integrada**, accesible desde el navegador, en la que cada miembro del personal accede —según su rol— a las funciones que le corresponden, con la información centralizada en una base de datos relacional y protegida mediante un sistema de autenticación y permisos.

## 1.2. Motivación y justificación

La elección de este proyecto responde a una doble motivación. Por un lado, una motivación **práctica**: se trata de un problema real y reconocible, que cualquier persona que haya pasado por un centro educativo entiende de inmediato, y cuya solución aporta un valor tangible. Por otro lado, una motivación **formativa**: un sistema de estas características permite poner en juego, de forma conjunta y realista, prácticamente todas las áreas trabajadas durante el ciclo:

- **Sistemas operativos y administración**: despliegue de un servidor, gestión de variables de entorno, ejecución de procesos y servicios.
- **Redes y servicios en red**: arquitectura cliente-servidor, comunicación HTTP, sesiones, comunicación en tiempo real mediante websockets.
- **Bases de datos**: diseño de un modelo relacional normalizado, integridad referencial, consultas y transacciones.
- **Seguridad informática**: autenticación, cifrado de credenciales, control de acceso, protección frente a ataques web habituales.
- **Desarrollo de aplicaciones**: programación del lado del servidor, generación dinámica de interfaces y maquetación web.

Frente a la alternativa de construir una aplicación pequeña y centrada en una sola función, se optó deliberadamente por un sistema **amplio y modular**, más cercano a un producto real, porque refleja mejor la complejidad de un entorno profesional y obliga a tomar decisiones de arquitectura, organización del código y seguridad que de otro modo no aparecerían.

## 1.3. Contexto y problema que se resuelve

El sistema se sitúa en el contexto de un centro educativo —con etapas como ESO y Bachillerato— en el que varios perfiles de personal trabajan de forma coordinada. Las necesidades concretas que la aplicación cubre son:

- Disponer de un **punto único de acceso** para el profesorado, la secretaría y el equipo directivo.
- **Configurar el curso académico** de manera guiada, reduciendo los errores de una configuración manual.
- **Evaluar y hacer seguimiento del alumnado** (calificaciones, asistencia, tareas, observaciones) de forma estructurada.
- **Registrar y dar seguimiento a incidencias técnicas** de los equipos y espacios del centro.
- **Documentar partes de conducta** con su historial y su estado.
- **Comunicarse internamente** mediante comunicados globales (con control de lectura) y mensajería privada y de grupo en tiempo real.
- **Planificar** mediante una agenda compartida y horarios.
- Ofrecer a la dirección una **visión agregada** del estado del centro.

Todo ello manteniendo la **seguridad y la privacidad** de la información, un requisito ineludible cuando se manejan datos de menores y datos académicos.

## 1.4. Estructura de la memoria

La memoria se organiza siguiendo un recorrido que va de lo general a lo concreto. Tras esta introducción, el **capítulo 2** fija los objetivos del proyecto. El **capítulo 3** analiza las necesidades y define los requisitos funcionales y no funcionales, así como los actores del sistema. El **capítulo 4** justifica las tecnologías y herramientas empleadas. El **capítulo 5** describe el diseño y la arquitectura, incluyendo el modelo de datos. El **capítulo 6**, el más extenso, detalla la implementación de cada módulo funcional. El **capítulo 7** se centra en la seguridad; el **capítulo 8**, en las pruebas; y el **capítulo 9**, en el despliegue y la instalación. Finalmente, el **capítulo 10** recoge las conclusiones y la reflexión sobre el aprendizaje, seguido de los anexos y la bibliografía.
