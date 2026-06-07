# Resumen

Este proyecto consiste en el diseño y desarrollo de una **aplicación web de backoffice** para la gestión interna de un centro educativo. La herramienta unifica en un único entorno las tareas que, habitualmente, quedan repartidas entre hojas de cálculo, correos electrónicos, grupos de mensajería personales y documentos en papel: la configuración del curso académico, la evaluación y el seguimiento del alumnado, el control de asistencia, la gestión de incidencias técnicas y de partes de conducta, la comunicación interna entre el profesorado y la dirección, y la planificación de horarios y eventos.

La aplicación se ha construido con tecnologías web actuales del ecosistema **JavaScript/Node.js**: un servidor **Express** que renderiza vistas con plantillas **EJS**, una base de datos relacional **PostgreSQL** (desplegada sobre el servicio gestionado *Supabase*) y una capa de presentación basada en **Tailwind CSS**. Incorpora, además, funcionalidades avanzadas como notificaciones y mensajería **en tiempo real** mediante *Pusher*, paneles con gráficos interactivos (*Chart.js*) y una agenda con calendario (*FullCalendar*).

El sistema implementa un **control de acceso basado en roles** (administración, profesorado y secretaría) y un conjunto de medidas de seguridad —cifrado de contraseñas con *bcrypt*, protección frente a CSRF, cabeceras de seguridad con *Helmet*, validación de entradas y consultas parametrizadas— que protegen unos datos especialmente sensibles, como son los del alumnado.

El resultado es una plataforma modular, segura y mantenible que cubre el ciclo de trabajo diario de un centro y que demuestra, de forma integrada, las competencias adquiridas durante el ciclo formativo en administración de sistemas, redes, bases de datos y desarrollo de aplicaciones.

**Palabras clave:** backoffice educativo, Node.js, Express, PostgreSQL, gestión académica, control de acceso por roles, tiempo real, seguridad web.
