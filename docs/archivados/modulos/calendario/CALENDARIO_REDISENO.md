# Plan Maestro de Rediseno de Calendario

## Objetivo

Llevar el modulo de calendario desde un estado mixto (listados + agenda parcial) a una experiencia de planificacion completa, con calendario literal, agenda unificada y control de eventos globales del centro, sin romper flujos legacy.

---

## Estado actual verificado (baseline)

### Ya implementado

1. Entrada principal en `/calendario` con resumen de hoy/proximos/globales/horario.
2. Agenda unificada semanal en `/calendario/agenda`.
3. Mezcla de eventos personales + globales con switch `Mostrar eventos del centro`.
4. Preferencia del switch guardada en sesion.
5. Compatibilidad mantenida con:
   - `/calendario/general`
   - `/calendario/personal`
   - `/calendario/horario`

### Brechas respecto a la vision

1. Aun no existe **calendario literal mensual** (cuadrante mes).
2. Falta selector de vista `Semana/Mes` real en una unica experiencia.
3. Faltan filtros avanzados (fuente/tipo/categoria) en UI.
4. Falta panel de detalle por dia seleccionado (en vista mensual/semanal unificada).
5. Falta persistencia de preferencias en base de datos (solo sesion actualmente).
6. Falta optimizacion por rango en modelos (ahora se filtra en capa de servicio).

---

## Principios rectores

1. El usuario debe ver tiempo, no tablas.
2. La pantalla principal responde "que tengo hoy" y "que viene".
3. Los eventos globales son visibles para todos, con control individual de visibilidad.
4. La experiencia debe ser coherente en desktop y mobile.
5. Se prioriza migracion progresiva, sin romper rutas legacy en fases tempranas.
6. Cada fase debe cerrar con criterios verificables y sin deuda silenciosa.

---

## Roadmap por fases (obligatorio)

> Regla de ejecucion: no saltar fases. Cada fase debe quedar cerrada con sus criterios de salida antes de iniciar la siguiente.

## Fase 0 - Alineacion y saneamiento (documentacion + UX base)

### Objetivo

Congelar alcance realista, limpiar inconsistencias visuales y dejar base estable para construir calendario literal.

### Alcance

1. Alinear `calendar nav` y hero con el lenguaje visual de la app.
2. Revisar consistencia de estilos nuevos/legacy para calendario.
3. Confirmar naming final de componentes (`calendar-tabbar`, `calendar-tab-pill`, etc.).
4. Dejar este documento como fuente unica de verdad.

### Entregables

1. Navegacion de calendario consistente y sin estilos residuales.
2. Documento actualizado con fases cerradas y pendientes.

### Criterios de salida

1. No quedan clases antiguas huérfanas para nav del calendario.
2. No hay estilos contradictorios en nav/hero entre vistas de calendario.

### Estado

- En progreso (parcialmente hecho en codigo, pendiente validacion visual final).

---

## Fase 1 - Agenda semanal robusta (cerrar MVP actual)

### Objetivo

Consolidar la agenda semanal para que sea funcionalmente completa y preparada para convivir con vista mensual.

### Alcance

1. Mantener mezcla personal/global con switch operativo.
2. Agregar filtros visibles (minimo fuente y tipo global).
3. Mejorar navegacion temporal semanal (anterior, hoy, siguiente).
4. Refuerzo de accesibilidad del switch y estados vacios.

### Backend

1. Extender `getUnifiedAgendaData` para devolver `filtersApplied`.
2. Aceptar filtros desde query:
   - `source` (`all|personal|global`)
   - `globalType` (opcional)
3. Mantener compatibilidad total con rutas existentes.

### Frontend

1. Barra de filtros en `/calendario/agenda`.
2. Chips activos y accion de limpiar filtros.
3. Etiquetado claro de eventos por fuente.

### Criterios de salida

1. Se puede alternar `all/personal/global` sin errores.
2. Los contadores reflejan filtros activos.
3. Mobile usable sin overflow horizontal forzado.

### Estado

- En progreso.

### Avance implementado

1. Filtro de fuente (`all|personal|global`) en `/calendario/agenda`.
2. Filtro por tipo de evento global (`globalType`) en `/calendario/agenda`.
3. Soporte de `filtersApplied` en servicio de agenda unificada.
4. Contadores dependientes del resultado filtrado (`total`, `personal`, `global`).

---

## Fase 2 - Calendario literal mensual (prioridad alta)

### Objetivo

Introducir la vista de calendario real de mes (cuadrante), que hoy no existe.

### Alcance funcional

1. Nueva vista mensual en `/calendario/agenda?view=month`.
2. Navegacion por mes (`mes anterior`, `hoy`, `mes siguiente`).
3. Celdas de calendario con:
   - numero de dia
   - indicador de eventos
   - resumen limitado de items
4. Dia seleccionado con panel lateral/area de detalle.

### Alcance tecnico

1. Extender servicio de agenda para soportar `view: month`.
2. Calcular:
   - inicio y fin de mes
   - dias de arrastre (inicio y cierre de cuadrante 6x7)
3. Exponer estructura para render:
   - `monthGridDays[]`
   - `selectedDay`
   - `eventsByDay`

### Criterios de salida

1. Existe un cuadrante mensual navegable y estable.
2. Se puede seleccionar dia y ver su detalle.
3. El switch de eventos globales aplica tambien a la vista mensual.

### Estado

- En progreso.

### Avance implementado

1. Selector real de vista `Semana | Mes` en agenda.
2. Vista mensual literal con cuadrante de 6x7 dias.
3. Navegacion por mes (`Mes anterior`, `Hoy`, `Mes siguiente`).
4. Dia seleccionado con panel lateral de detalle.
5. Compatibilidad de filtros y switch global en vista mensual.

---

## Fase 3 - Unificacion de experiencia Semana/Mes

### Objetivo

Eliminar fragmentacion de interaccion y ofrecer una Agenda unica con selector de vista.

### Alcance

1. Selector de vista `Semana | Mes` persistente en la toolbar.
2. Filtros compartidos entre vistas.
3. Misma semantica de colores/badges/cards en ambas vistas.
4. Misma logica de detalle por dia.

### Criterios de salida

1. El cambio semana/mes no rompe estado de filtros.
2. La UI mantiene jerarquia y consistencia visual.

### Estado

- En progreso.

### Avance implementado

1. Selector de vista `Semana | Mes` persistente en toolbar.
2. Filtros compartidos entre vistas (`source`, `globalType`).
3. Seleccion de dia unificada en ambas vistas con panel de detalle.
4. Navegacion temporal mantiene estado de vista, filtros y dia seleccionado.

---

## Fase 4 - Persistencia en BD de preferencias

### Objetivo

Persistir preferencias del calendario por usuario mas alla de la sesion.

### Modelo recomendado

Tabla `user_calendar_preferences`:

- `user_id` (PK/unique)
- `show_global_events` boolean
- `default_view` (`week|month`)
- `updated_at`

### Alcance

1. Migracion SQL.
2. Modelo + servicio para leer/escribir preferencias.
3. Fallback a sesion cuando no exista registro.

### Criterios de salida

1. Preferencias sobreviven cierre de sesion.
2. Compatibilidad retroactiva con usuarios existentes.

### Estado

- Implementado.

---

## Fase 5 - Rendimiento y escalabilidad

### Objetivo

Evitar filtros en memoria sobre conjuntos completos y escalar consultas por rango.

### Alcance

1. Nuevos metodos de modelo por rango de fechas:
   - personal por usuario + rango
   - global por rango
2. Indices por `event_date`, `start_time`, `user_id` donde aplique.
3. Reducir payload en overview y agenda.

### Criterios de salida

1. No se cargan todos los eventos para pintar un rango corto.
2. Tiempos de respuesta estables en dataset grande.

### Estado

- Pendiente.

---

## Fase 6 - Consolidacion Horario/Admin

### Objetivo

Integrar mejor `Horario` dentro del nuevo flujo de calendario, manteniendo funciones admin.

### Alcance

1. Mejorar jerarquia visual de horario semanal.
2. Integrar acceso admin (selector de profesor) dentro de UX coherente.
3. Enlace cruzado claro entre Agenda y Horario.

### Criterios de salida

1. Flujo admin sin saltos de contexto bruscos.
2. Flujo profesor claro entre agenda y horario.

### Estado

- Pendiente.

---

## Fase 7 - QA, accesibilidad y cierre

### Objetivo

Cerrar la iniciativa con calidad funcional, visual y tecnica.

### Alcance

1. QA funcional por rutas y roles.
2. QA responsive (desktop/tablet/mobile).
3. Ajustes de accesibilidad (foco, etiquetas, contraste).
4. Checklist de regresion en rutas legacy.

### Criterios de salida

1. Sin regresiones criticas en calendario legacy.
2. Navegacion completa usable con teclado.
3. Documentacion final de comportamiento y limitaciones.

### Estado

- Pendiente.

---

## Matriz de trazabilidad (plan vs estado)

1. Landing `/calendario`: implementado.
2. Agenda semanal unificada: implementado (mejorable en filtros).
3. Switch global: implementado con persistencia en BD y fallback de sesion.
4. Calendario literal mensual: no implementado.
5. Persistencia BD preferencias: implementado.
6. Filtros avanzados y panel de detalle completo: parcial/no implementado.

---

## Orden de ejecucion obligatorio a partir de ahora

1. Cerrar Fase 0 (validacion visual final nav/hero).
2. Ejecutar Fase 1 (filtros semanales + robustez).
3. Ejecutar Fase 2 (calendario mensual literal).
4. Ejecutar Fase 3 (unificacion total semana/mes).
5. Ejecutar Fases 4-7 en orden.

No se consideran "terminadas" fases sin pasar sus criterios de salida.

---

## Nota operativa

Este documento sustituye la version anterior y fija un marco de implementacion estricto por fases para evitar desviaciones.
