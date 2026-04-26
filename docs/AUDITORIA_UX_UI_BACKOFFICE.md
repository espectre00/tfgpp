# Auditoria UX/UI del Backoffice

Documento de analisis guardado sin iniciar implementacion.

## Alcance

Revision estatica de vistas EJS, layout, CSS y JS de interaccion del backoffice. No se ha hecho rediseño ni cambios de comportamiento. Tampoco sustituye una pasada manual completa en navegador, pero permite detectar varios problemas claros de UX/UI por implementacion.

## Hallazgos prioritarios

1. La experiencia movil de la shell principal esta mal resuelta.

El layout pasa de sidebar lateral a bloque completo encima del contenido en movil, pero no existe un patron real de menu plegable o drawer. Eso hace que, en pantallas pequenas, el usuario tenga que atravesar toda la navegacion antes de llegar al contenido util.

Referencias:
- `src/public/css/shell.css:803-868`
- `src/views/partials/topbar.ejs:17-81`
- `src/views/partials/sidebar.ejs:22-270`

Propuesta:
Convertir el sidebar en un drawer o menu plegable en `<900px`, con un disparador claro en topbar y prioridad al contenido de la pantalla actual.

2. Varias pantallas siguen siendo tablas con scroll horizontal, no interfaces realmente adaptadas a movil.

Se usa `overflow-x: auto` como estrategia base en listados importantes. Eso mantiene la funcionalidad, pero penaliza lectura, comparacion y accion en movil, sobre todo en modulos operativos como usuarios, alumnos y configuracion academica.

Referencias:
- `src/public/css/tables.css:1-3`
- `src/public/css/pages/users.css:266-346`
- `src/views/users/index.ejs:141-199`
- `src/views/reg-alumnos/index.ejs:226-451`
- `src/views/academic-config/timetable-index.ejs:205-250`

Propuesta:
Pasar a vistas tipo card o filas apiladas en movil para los listados mas usados. El scroll horizontal deberia quedar como fallback, no como patron principal.

3. Hay demasiadas acciones importantes reducidas a iconos sin etiqueta visible.

Muchos flujos dependen de botones icon-only para editar, activar, archivar o borrar. En escritorio el `title` ayuda algo; en touch y en tareas repetitivas la comprension baja mucho.

Referencias:
- `src/views/users/index.ejs:184-193`
- `src/views/academic-config/years-index.ejs:234-249`
- `src/views/academic-config/timetable-index.ejs:231-240`

Propuesta:
Mostrar etiqueta visible en movil o agrupar acciones en un menu de contexto con texto. Los iconos solos deberian reservarse para acciones muy obvias y frecuentes.

4. Las confirmaciones destructivas son inconsistentes y muchas siguen siendo demasiado pobres.

El sistema mezcla un modal mas seguro en algunos casos con muchos `confirm()` inline repartidos por modulos. Eso rompe consistencia y deja acciones sensibles con un patron demasiado simple para el riesgo que tienen.

Referencias:
- `src/views/academic-config/years-index.ejs:269-296`
- `src/public/js/app.js:1097-1149`
- `src/views/messages/index.ejs:201-257`
- `src/views/academic-config/structure-index.ejs:398-445`
- `src/views/calendar/general/show.ejs:47`

Propuesta:
Unificar borrados, cierres, transferencias y archivados en un mismo patron de confirmacion con contexto, consecuencias y CTA claros. En acciones irreversibles, priorizar modal propio frente a `confirm()` nativo.

5. El feedback desaparece demasiado rapido en flujos largos.

Los avisos globales se autocerran a los 5 segundos y los toasts de mensajes a los 7. En modulos administrativos con formularios largos o varias correcciones, ese feedback se pierde antes de que el usuario termine de procesarlo.

Referencias:
- `src/views/partials/alerts.ejs:1-34`
- `src/public/js/app.js:632-661`
- `src/public/js/app.js:1923-1994`

Propuesta:
Mantener persistentes los mensajes importantes hasta cierre manual, o ampliar reglas de persistencia en modulos complejos como `config-academica`, `reg-alumnos` y `mensajeria`.

6. Configuracion academica tiene una carga cognitiva alta por el exceso de contexto repartido.

La cantidad de `courseId`, `section`, `edit...Id`, `groupId` y subpasos deja claro que el usuario debe sostener demasiado contexto a la vez. Se entiende la potencia funcional, pero la operativa diaria puede sentirse fragmentada y fragil.

Referencias:
- `src/views/academic-config/structure-index.ejs:2-16`
- `src/views/academic-config/teaching-index.ejs:2-16`
- `src/views/academic-config/timetable-index.ejs:20-69`
- `src/views/partials/academic-config-flow-header.ejs:17-77`

Propuesta:
Persistir mejor el curso activo entre modulos, reducir query params dedicadas a estado de edicion y mover mas acciones a patrones inline o panel lateral para no mezclar navegacion y edicion.

7. Mensajeria concentra demasiadas decisiones en una sola vista.

La pantalla principal ya resuelve listado, filtros e hilo, pero ademas incorpora archivado, moderacion, administradores, propiedad, cierre de grupo, renombrado y alta de participantes desde el mismo contexto. El modulo es potente, pero visual y cognitivamente denso.

Referencias:
- `src/views/messages/index.ejs:72-124`
- `src/views/messages/index.ejs:186-337`
- `src/public/css/pages/messaging.css:406-418`

Propuesta:
Dejar el menu rapido para acciones ligeras y mover la gestion completa del grupo a un panel o pantalla especifica de detalles.

8. El login tiene un fallo directo de confianza y otro de resiliencia visual.

Se muestra un enlace de recuperacion que no lleva a un flujo real y, ademas, el layout bloquea el scroll vertical en desktop por defecto. El primer punto genera frustracion inmediata; el segundo puede recortar contenido en viewport bajos o con zoom.

Referencias:
- `src/views/auth/login.ejs:67-70`
- `src/public/css/pages/auth.css:1-10`

Propuesta:
Ocultar o desactivar el enlace hasta tener recuperacion real y permitir scroll vertical por defecto en la pantalla de acceso.

## Priorizacion sugerida

1. Navegacion movil de la shell.
2. Adaptacion real de tablas y listados a movil.
3. Confirmaciones destructivas consistentes.
4. Reduccion de densidad en mensajeria y configuracion academica.
5. Ajuste del feedback efimero.

## Nota final

Este documento recoge hallazgos y propuestas. No se ha empezado ninguna implementacion a partir de esta auditoria.
