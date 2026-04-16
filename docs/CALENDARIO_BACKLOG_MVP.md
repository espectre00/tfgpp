# Backlog tecnico MVP - Calendario unificado

## Objetivo del MVP

Implementar una primera version funcional del nuevo calendario con:

- landing de calendario (`/calendario`)
- agenda semanal (`/calendario/agenda`)
- mezcla de eventos personales + globales de centro
- switch para mostrar/ocultar eventos globales
- preferencia guardada en sesion (sin migracion en esta fase)

---

## Entregables completados en esta iteracion

1. **Controlador nuevo de calendario unificado**
   - Archivo: `src/controllers/calendar.controller.js`
   - Incluye:
     - `showCalendarOverview`
     - `showCalendarAgenda`
     - `updateAgendaPreferences`
   - Maneja preferencia de visibilidad global en sesion.

2. **Servicio de agenda unificada**
   - Archivo: `src/services/calendar.service.js`
   - Nuevas capacidades:
     - normalizacion de eventos personales/globales
     - rango semanal por fechas
     - agrupacion por dia
     - contadores por fuente
     - resumen de calendario para la landing

3. **Rutas nuevas de calendario**
   - Archivo: `src/routes/calendar.routes.js`
   - Nuevas rutas:
     - `GET /calendario`
     - `GET /calendario/agenda`
     - `POST /calendario/preferencias`

4. **Vistas nuevas**
   - `src/views/calendar/index.ejs`
   - `src/views/calendar/agenda/index.ejs`
   - `src/views/calendar/partials/global-toggle.ejs`

5. **Navegacion actualizada**
   - `src/views/calendar/partials/nav.ejs` (Resumen + Agenda + Centro + Personal + Horario)
   - `src/views/partials/sidebar.ejs` (acceso calendario apunta a `/calendario`)

6. **Estilos del nuevo calendario**
   - Archivo: `src/public/css/styles.css`
   - Incluye hero, tarjetas, agenda semanal, badges por fuente y switch tipo perilla.

---

## Tareas pendientes recomendadas (siguiente sprint)

1. **Persistir preferencia por usuario en BD**
   - Crear tabla o columna de preferencias.
   - Leer/escribir preferencia desde servicio de usuario.
   - Dejar sesion como fallback.

2. **Filtrado avanzado de agenda**
   - Filtro por tipo de evento global.
   - Filtro por categoria personal.
   - Quick filters para "solo hoy", "esta semana", "proxima semana".

3. **Vista mensual**
   - Nueva vista `month` con celdas por dia.
   - Mantener switch de eventos globales en la toolbar.

4. **Mejoras de rendimiento**
   - Evitar traer todos los eventos para filtrar en memoria.
   - Agregar consultas por rango de fechas en modelos.

5. **Accesibilidad y UX fina**
   - Mejoras de foco visible y estados hover/active.
   - Mejoras de etiquetas para screen readers en switch.

6. **Pruebas**
   - Unit tests de normalizacion/agrupacion de agenda.
   - Integracion para rutas nuevas y toggle de preferencias.

---

## Nota de alcance

Este MVP convive con las pantallas existentes (`/calendario/general`, `/calendario/personal`, `/calendario/horario`) para una migracion progresiva sin romper flujos actuales.
