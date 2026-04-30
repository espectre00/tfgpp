# Plan Consolidado de Pendientes

Este documento reúne todo lo pendiente detectado en la documentación viva de `docs/` y lo deja concentrado en `docs/pendiente/` como referencia única de trabajo.

Se han tomado como fuente principal:

- `docs/MEJORAS_RECOMENDADAS_SISTEMA.md`
- `docs/ANALISIS_COMPETENCIA_FUNCIONAL.md`
- `docs/AUDITORIA_UX_UI_BACKOFFICE.md`
- `docs/modulos/reg-alumnos/REG_ALUMNOS_PROGRESO_IMPLEMENTACION.md`
- `docs/diseno/PLAN_MIGRACION_STYLES_CSS.md`
- `docs/infraestructura/vps-plan.md`
- `docs/README.md`

## Lo Más Inmediato

1. Rematar `Reg. Alumnos`.

Referencias: `docs/modulos/reg-alumnos/REG_ALUMNOS_PROGRESO_IMPLEMENTACION.md:114-147`, `docs/MEJORAS_RECOMENDADAS_SISTEMA.md:26-39`.

Validado hoy:

- alta inicial, edición, ficha individual, ficha imprimible y exportación CSV ya están cerradas
- baja, traslado, archivado, reactivación y filtro de fichas archivadas también están cubiertos
- existe test de integración específico en `tests/integration/student-registry-happy-path.test.js`

Falta:

- limpiar textos y documentación para hablar de `ficha`, `movimiento`, `baja`, `traslado` y `archivado`
- confirmar si el flujo heredado de `Matrículas` en `Config. académica` se mantiene solo como soporte interno o se retira del todo; en la práctica ya no aparece en el panel principal
- validar manualmente el flujo completo `alta -> baja/traslado -> archivado -> reactivación`
- cerrar la coherencia final con `Académico`

2. Convertir `Config. académica` en un módulo de mantenimiento real.

Referencia: `docs/MEJORAS_RECOMENDADAS_SISTEMA.md:40-53`.

Situación actual validada:

- ya existe panel de módulos con `Cursos`, `Estructura`, `Asignaturas`, `Docencia`, `Horarios`, `Conflictos`, `Checklist final` y `Auditoría`
- también hay `wizard` y soporte de mantenimiento real para varias piezas clave del curso
- el flujo heredado de `Matrículas` sigue accesible por ruta, pero ya no está expuesto como bloque principal del panel

Falta:

- CRUD más completo y cómodo
- mejores confirmaciones antes de borrar
- visibilidad de dependencias y efectos colaterales
- acciones masivas donde aporten valor

3. Cerrar funcionalmente `Académico`.

Referencia: `docs/MEJORAS_RECOMENDADAS_SISTEMA.md:54-69`.

Validado hoy:

- ya existe ficha individual del alumno dentro de clase
- ya existen informes operativos en `/academico/*/informes`
- ya existe exportación CSV de asistencia
- ya están integrados criterios evaluados dentro de actividades y edición

Falta:

- cierre de evaluación
- exportes adicionales fuera de asistencia si realmente aportan valor operativo
- recuperaciones
- observaciones docentes

4. Madurar `Incidencias` como flujo operativo real.

Referencia: `docs/MEJORAS_RECOMENDADAS_SISTEMA.md:70-84`.

Falta:

- responsable asignado
- control de antigüedad/SLA
- filtros más útiles
- trazabilidad más visible
- detectar incidencias atascadas

## Pendientes De Uso Diario

1. Mejorar `Calendario`.

Referencia: `docs/MEJORAS_RECOMENDADAS_SISTEMA.md:87-97`.

Falta:

- recurrencia
- filtros avanzados
- vistas por profesor, grupo y aula
- detección de conflictos
- import/export `ICS`
- accesibilidad y rendimiento por rango

2. Llevar `Mensajería` a un nivel más operativo.

Referencia: `docs/MEJORAS_RECOMENDADAS_SISTEMA.md:98-108`.

Falta:

- mensajes fijados
- menciones
- adjuntos
- mejor búsqueda
- permisos/participantes más finos
- bandeja con estados más útiles

3. Crear un centro de notificaciones transversal.

Referencia: `docs/MEJORAS_RECOMENDADAS_SISTEMA.md:109-119`.

4. Incorporar búsqueda global.

Referencia: `docs/MEJORAS_RECOMENDADAS_SISTEMA.md:120-135`.

## UX/UI Pendiente

Referencia: `docs/AUDITORIA_UX_UI_BACKOFFICE.md:9-121`.

Importante: el propio documento dice que esta auditoría está guardada sin iniciar implementación.

Falta:

1. navegación móvil real de la shell con drawer o menú plegable
2. dejar de depender de tablas con scroll horizontal en móvil
3. unificar confirmaciones destructivas
4. reducir densidad en `Mensajería` y `Config. académica`
5. hacer menos efímero el feedback de guardado y errores
6. arreglar problemas del login

Notas del login:

- enlace de recuperación sin flujo real
- scroll bloqueado en desktop

## Solidez Técnica

Referencia: `docs/MEJORAS_RECOMENDADAS_SISTEMA.md:159-204`.

Falta:

1. más tests automatizados por módulo
2. consolidar la matriz de permisos por rol
3. trazabilidad transversal de acciones sensibles
4. seguir saneando y modularizando el frontend/CSS

## Producto A Medio Plazo

Referencia: `docs/ANALISIS_COMPETENCIA_FUNCIONAL.md:192-289`.

Lo grande que sigue pendiente es:

1. exportaciones e informes formales
2. justificación de faltas
3. notificaciones externas por email
4. portal para familias y alumnado
5. rúbricas y competencias
6. analítica directiva
7. importación/exportación masiva e integraciones concretas

## Infraestructura

Referencia: `docs/infraestructura/vps-plan.md:11-13`, `docs/infraestructura/vps-plan.md:212-231`.

Antes de un despliegue más serio faltaría:

1. ajustar `trust proxy`
2. crear script seguro para bootstrap del primer admin sin usar seed
3. añadir `healthcheck`
4. automatizar despliegue tipo `deploy.sh`

## Diseño y Frontend

Referencia: `docs/diseno/PLAN_MIGRACION_STYLES_CSS.md:529-658`.

Sigue pendiente:

1. ejecutar la migración estructural de `src/public/css/styles.css` a archivos especializados
2. repartir shared, páginas y responsive final según el orden definido
3. validar visualmente rutas clave como `/dashboard`, `/usuarios`, `/reg-alumnos`, `/admin/config-academica/*`, `/academico`, `/calendario`, `/mensajeria`, `/incidencias`, `/comunicados` y `/login`
4. dejar `styles.css` reducido a `@import` sin tocar `head.ejs` ni renombrar clases
5. abordar después la segunda fase recomendada: partir `night.overrides.css`, revisar tokens duplicados y extraer mejor componentes CRUD compartidos

## Deuda De Documentación

Según `docs/README.md:10-44`, faltan también documentos vivos en módulos importantes.

Ahora mismo están vacíos:

1. `docs/modulos/academico/`
2. `docs/modulos/calendario/`
3. `docs/config-academica/`
4. `docs/analisis/`

Eso significa que hay trabajo funcional, pero también falta rehacer documentación activa para varias áreas importantes.

## Orden De Ejecución Recomendado

1. `Reg. Alumnos` completo.
2. `Config. académica` como módulo de mantenimiento real.
3. Cierre avanzado de `Académico`.
4. `Calendario` con conflictos, recurrencia y filtros mejores.
5. Notificaciones y búsqueda global.
6. Tests, permisos y trazabilidad transversal.
7. Exportaciones, justificación de faltas y email transaccional.
8. Portal de familias y alumnado.
9. Rúbricas, competencias y analítica directiva.
10. Integraciones concretas e infraestructura de despliegue más robusta.

## Nota

Este plan consolida los pendientes tal cual estaban repartidos en la documentación viva. Los documentos de `docs/archivados/` se consideran referencia histórica y no se han usado como fuente principal de trabajo actual, salvo para contexto puntual.
