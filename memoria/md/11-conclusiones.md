# 10. Conclusiones y reflexión

## 10.1. Cumplimiento de los objetivos

El proyecto ha alcanzado el **objetivo general** planteado: se ha diseñado y desarrollado una aplicación web de *backoffice*, segura y modular, que centraliza la gestión académica, administrativa y de comunicación interna de un centro educativo. Revisando los objetivos específicos del capítulo 2, el balance es el siguiente:

- Se ha implementado la **autenticación y el control de acceso por roles y permisos** (objetivos 1 y 9), verificados además mediante pruebas.
- Se ha modelado y construido una **base de datos relacional** completa, con más de cuarenta tablas e integridad referencial (objetivo 2).
- Se ha desarrollado la **configuración académica** con su **asistente guiado** y la **detección de conflictos** de planificación (objetivo 3).
- Está operativo el **módulo académico** de calificaciones, asistencia y tareas (objetivo 4), así como la **gestión de incidencias y de partes** con historial (objetivo 5).
- Funciona la **comunicación interna**: comunicados con seguimiento de lectura y mensajería en **tiempo real** (objetivo 6).
- Se ofrecen las herramientas de **planificación** (agenda y horarios) y el **panel de dirección** con gráficos (objetivos 7 y 8).
- La **calidad y mantenibilidad** se sustentan en una arquitectura por capas y en una batería de pruebas de integración (objetivo 10).

En conjunto, todos los objetivos se consideran cumplidos.

## 10.2. Dificultades encontradas y soluciones

Durante el desarrollo aparecieron varias dificultades de las que se extrajeron aprendizajes:

- **La complejidad del dominio académico.** Modelar correctamente la estructura de un curso (cursos, etapas, niveles, grupos, asignaturas, oferta, asignaciones, horarios, aulas) fue, con diferencia, lo más laborioso. La solución pasó por **descomponer el problema** en muchas tablas pequeñas y bien relacionadas y por añadir mecanismos de validación (conflictos y lista de comprobación) que ayudan al usuario a no equivocarse.
- **La seguridad transversal.** Aplicar CSRF, control de acceso y validación de forma **consistente** en decenas de rutas obligó a centralizar estas tareas en *middlewares* reutilizables, en lugar de repetir código en cada controlador.
- **El tiempo real.** Integrar la mensajería instantánea sin complicar el resto de la aplicación se resolvió delegando en **Pusher** y diseñando una **degradación elegante**: si el servicio no está configurado, la aplicación funciona igual, solo que sin actualización instantánea.
- **La consistencia de los datos.** Para que operaciones que tocan varias tablas no dejaran datos a medias, se recurrió de forma sistemática a las **transacciones**.

## 10.3. Reflexión sobre el aprendizaje

Más allá del producto, el proyecto ha sido una oportunidad para **integrar** conocimientos que durante el ciclo se estudian por separado. Hemos comprobado de primera mano cómo se conectan la administración de sistemas (despliegue, variables de entorno), las redes y los servicios (cliente-servidor, HTTP, sesiones, *websockets*), las bases de datos (diseño relacional, transacciones, integridad) y la seguridad (autenticación, cifrado, control de acceso).

También hemos asimilado lecciones que no se aprenden hasta que se construye algo grande: la importancia de una **buena arquitectura** desde el principio para que el proyecto siga siendo manejable a medida que crece; el valor de las **pruebas automatizadas** para poder modificar el código con confianza; y la necesidad de pensar en la **seguridad y la privacidad** como un requisito de diseño y no como un parche final. Al tratarse de un trabajo en equipo, hemos practicado además el uso de un sistema de **control de versiones** y el reparto y la coordinación de tareas.

## 10.4. Líneas futuras de mejora

El sistema queda abierto a futuras ampliaciones, entre las que destacamos:

- **Portal para familias y alumnado**, que actualmente quedan fuera del *backoffice*, para que pudieran consultar calificaciones, asistencia o comunicados.
- **Notificaciones por correo electrónico** complementarias a las de tiempo real.
- **Informes y estadísticas más ricos** en el panel de dirección, con más indicadores y exportaciones.
- **Evolución del *frontend*** hacia una interfaz más interactiva (por ejemplo, una *single page application* con un framework como Angular), manteniendo el actual servidor como API.
- **Internacionalización** y mejoras de accesibilidad.
- **Despliegue continuo** (CI/CD) que ejecute las pruebas automáticamente en cada cambio.

## 10.5. Conclusión final

El resultado es una aplicación **completa, funcional y segura** que resuelve un problema real y que demuestra, de forma integrada, las competencias adquiridas en el ciclo. El proyecto no solo cumple los objetivos marcados, sino que sienta una base sólida y mantenible sobre la que seguir construyendo.
