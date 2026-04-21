# Backlog priorizado del proyecto

## Contexto

Revision funcional y tecnica del estado actual del proyecto realizada sobre codigo, rutas, controladores, vistas y documentacion existente.

Objetivo:

- ordenar lo pendiente por impacto real de producto
- diferenciar cierre funcional de mejoras futuras
- facilitar una siguiente fase de desarrollo con foco claro

## Resumen ejecutivo

El producto ya tiene una base funcional solida para uso interno del centro:

- autenticacion y sesiones
- dashboard operativo
- incidencias
- comunicados
- mensajeria interna con realtime
- calendario unificado
- workspace academico docente
- configuracion academica por modulos
- gestion de usuarios
- arranque de `Reg. Alumnos` como modulo independiente

Lo que mas falta no es abrir modulos nuevos, sino cerrar bien varios modulos ya existentes, reducir deuda funcional y reforzar calidad operativa.

## Prioridad 1: imprescindible

### 1. Cerrar `Reg. Alumnos` como modulo completo

Motivo:

Es la carencia funcional mas clara en un flujo que ya esta separado por rol y visible en la navegacion.

Falta:

- ficha individual del alumno
- edicion de alumno existente
- historico visible de matriculas, bajas y traslados
- separacion mas clara entre alta inicial y movimientos posteriores
- acciones de baja y traslado mejor resueltas desde UI

Impacto:

- convierte el modulo en una herramienta real para Secretaria
- evita depender de flujos heredados de matricula
- reduce ambiguedad entre entidad alumno y movimientos academicos

Referencias:

- `src/routes/student-registry.routes.js`
- `src/controllers/student-registry.controller.js`
- `docs/modulos/reg-alumnos/REG_ALUMNOS_PROGRESO_IMPLEMENTACION.md`

### 2. Completar CRUD real en `Config. academica`

Motivo:

Actualmente el modulo esta muy orientado a altas y acciones de configuracion, pero no tanto a correccion y mantenimiento diario.

Falta:

- editar y eliminar etapas
- editar y eliminar niveles
- editar y eliminar grupos
- editar y eliminar asignaturas y ofertas
- editar y eliminar relaciones de docencia
- editar y eliminar franjas, aulas y sesiones cuando proceda

Impacto:

- evita bloqueos al cargar datos incorrectos
- reduce necesidad de tocar base de datos manualmente
- mejora la viabilidad del modulo en un entorno real

Referencias:

- `src/routes/academic-config.routes.js`
- `src/views/academic-config/home-index.ejs`

### 3. Revisar permisos de negocio en incidencias

Motivo:

Las rutas actuales permiten editar y cambiar estado a cualquier usuario autenticado, lo que parece demasiado abierto para un flujo operativo interno.

Revisar:

- quien puede editar una incidencia
- quien puede cambiar estado
- si debe existir responsable o asignacion
- si debe quedar trazabilidad de cambios

Impacto:

- evita cambios no controlados
- mejora coherencia del modulo
- refuerza seguridad funcional

Referencias:

- `src/routes/incident.routes.js`
- `src/controllers/incident.controller.js`

### 4. Introducir una base minima de tests automatizados

Motivo:

El proyecto tiene muchos modulos activos y casi todo depende de flujos SSR y permisos. Sin tests, cada cambio aumenta el riesgo de regresion.

Minimo recomendado:

- smoke tests de login y rutas privadas
- pruebas de permisos por rol
- pruebas de flujos criticos: incidencias, comunicados, mensajeria, calendario, academico y `Reg. Alumnos`
- integracion de validaciones clave en formularios

Impacto:

- reduce regresiones
- acelera cambios en modulos maduros
- da mas solidez para TFG y demo

Referencias:

- `package.json`
- `scripts/validate-postgres-smoke.js`

## Prioridad 2: recomendable

### 5. Limpiar codigo y vistas heredadas sin ruta activa

Motivo:

Hay señales de migraciones funcionales a medias, especialmente entre `Config. academica` y `Reg. Alumnos`.

Pendiente:

- decidir si se elimina del todo el flujo heredado de matriculas dentro de `Config. academica`
- eliminar o reubicar controladores, vistas y referencias huerfanas
- revisar restos de navegacion antigua de calendario si ya no se usan

Impacto:

- reduce complejidad mental
- evita mantenimiento duplicado
- facilita onboarding tecnico

Referencias:

- `src/controllers/academic-config.controller.js`
- `src/views/academic-config/enrollments-index.ejs`
- `docs/modulos/reg-alumnos/REG_ALUMNOS_PROGRESO_IMPLEMENTACION.md`

### 6. Completar gestion avanzada de mensajeria

Motivo:

La mensajeria ya sirve para crear grupos y conversar, pero todavia le faltan funciones normales de mantenimiento.

Falta:

- renombrar grupos
- anadir o quitar participantes
- archivar o cerrar conversaciones
- mejorar moderacion basica de grupos

Impacto:

- mejora uso real en equipos docentes
- reduce necesidad de crear grupos duplicados

Referencias:

- `src/routes/chat.routes.js`
- `src/controllers/chat.controller.js`

### 7. Alinear documentacion con el estado real

Motivo:

Hay documentacion valida pero dispersa y en algunos puntos desalineada con la implementacion actual.

Pendiente:

- revisar documentos de calendario con tareas ya cerradas
- corregir referencias antiguas a rutas o ubicaciones de archivos
- consolidar docs por modulo y por fase

Impacto:

- evita confusiones
- mejora presentacion del proyecto
- facilita defensa y mantenimiento

Referencias:

- `README.md`
- `docs/README.md`
- `docs/modulos/calendario/CALENDARIO_BACKLOG_MVP.md`

### 8. Revisar despliegue completo del rol `secretaria`

Motivo:

El rol ya existe en aplicacion y UI, pero el propio codigo indica que puede fallar si la migracion correspondiente no esta aplicada.

Pendiente:

- verificar migraciones en todos los entornos
- comprobar seed y altas manuales
- confirmar permisos efectivos en todos los modulos

Impacto:

- evita errores de integridad en usuarios
- cierra bien la separacion por roles

Referencias:

- `src/config/roles.js`
- `src/controllers/user.controller.js`
- `supabase/migrations/20260420120000_add_secretaria_role.sql`

## Prioridad 3: futuro

### 9. Completar cierres avanzados del modulo Academico

Futuro natural del modulo:

- boletin final PDF
- cierres de evaluacion
- recuperaciones
- observaciones docentes
- reporting mas exportable

Impacto:

- acerca el modulo a una solucion academica mas completa
- mejora valor de presentacion final del proyecto

Referencias:

- `docs/modulos/academico/ACADEMICO_REDISENO.md`

### 10. Mejoras finas de calendario

Futuro natural del modulo:

- persistencia de preferencias por usuario en BD
- filtros avanzados
- optimizacion de consultas por rango
- mejoras de accesibilidad y UX fina

Referencias:

- `docs/modulos/calendario/CALENDARIO_BACKLOG_MVP.md`

### 11. Ampliaciones de usuarios e incidencias

Posibles siguientes pasos:

- ficha de usuario
- borrado o archivado de usuario segun politica
- responsable y trazabilidad en incidencias
- historico de cambios y comentarios internos

## Orden recomendado de ejecucion

1. `Reg. Alumnos`: ficha, edicion e historico.
2. CRUD completo de `Config. academica`.
3. Permisos y trazabilidad de incidencias.
4. Base de tests automatizados.
5. Limpieza de legado y documentacion.
6. Mensajeria avanzada.
7. Mejoras futuras de Academico y Calendario.

## Criterio de cierre minimo

Se puede considerar el producto bien cerrado para una siguiente entrega fuerte cuando se cumpla esto:

- `Reg. Alumnos` funciona de extremo a extremo
- `Config. academica` permite corregir datos sin acudir a SQL
- permisos sensibles estan revisados
- existe una bateria minima de tests o smoke tests repetibles
- la documentacion refleja el estado real del proyecto
