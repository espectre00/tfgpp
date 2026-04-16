# Plan super detallado - Rehacer `GET /calendario/horario`

## 0) Objetivo de producto (que se debe sentir al abrir la ruta)

Al entrar en `/calendario/horario`, el usuario debe ver un **horario semanal fijo** (no agenda), con aspecto de producto terminado:

- 5 columnas (Lunes a Viernes)
- escala vertical completa de 24h (`00:00` -> `23:59`)
- bloques de horario posicionados por hora
- linea horizontal de hora actual, exacta y viva
- scroll inicial cerca de la hora actual
- sin scroll de pagina global (el scroll debe vivir en el panel horario)

## 1) Alcance y no-alcance

### En alcance

1. Rehacer la vista `src/views/calendar/schedule/index.ejs`.
2. Mantener la ruta `GET /calendario/horario` y su integracion.
3. Reutilizar datos reales de `schedule_blocks`.
4. Implementar linea de hora actual en tiempo real.
5. Implementar autoscroll inicial cerca de la hora actual.
6. Integrar visualmente con el layout de la app (margen, tipografia, botones, navbar).

### Fuera de alcance (no tocar)

1. Logica de agenda (`/calendario/agenda`).
2. CRUD admin de bloques (`/calendario/horario/gestion`, `/nuevo`, `/:id/editar`).
3. Cambios de esquema de base de datos.
4. Incorporar FullCalendar en horario.

## 2) Estado actual del codigo (mapa rapido)

### Ruta

- `src/routes/calendar.routes.js`
  - `router.get('/calendario/horario', scheduleController.showOwnSchedule);`

### Controlador

- `src/controllers/schedule.controller.js`
  - `showOwnSchedule` ya obtiene `getOwnScheduleData(userId)`
  - render actual: `calendar/schedule/index`
  - locals actuales: `scheduleUser`, `groupedBlocks`, `weekDays`, `section`

### Servicio

- `src/services/calendar.service.js`
  - `WEEK_DAYS = [1,2,3,4,5]`
  - `getOwnScheduleData(userId)`
  - `groupScheduleBlocksByDay(blocks)`

### Modelo

- `src/models/schedule.model.js`
  - `listScheduleBlocksByUser(userId)`
  - orden: `day_of_week`, `start_time`

### Vista actual a reemplazar

- `src/views/calendar/schedule/index.ejs`
  - cabecera grande + tarjetas por dia
  - no cumple objetivo de planner visual

## 3) Requisitos funcionales exactos

1. Visualizar lunes-viernes en columnas.
2. Visualizar 24h completas en eje vertical (00:00..23:59).
3. Renderizar bloques en posicion exacta por hora.
4. Mostrar linea de hora actual en posicion exacta.
5. Actualizar linea automaticamente (sin refresh manual).
6. Hacer autoscroll inicial hacia la franja actual al entrar.
7. Mantener render estable si el usuario deja la vista abierta mucho tiempo.
8. No romper rutas de gestion admin existentes.

## 4) Decisiones tecnicas (cerradas)

1. **Vista propia SSR + JS ligero** (sin libreria externa de calendario).
2. **Calculo de posicion de bloques en servidor** para entregar DOM listo desde primer render.
3. **Linea actual y autoscroll en cliente** porque dependen de la hora local de ejecucion.
4. **Scroll interno** en panel horario, no scroll global de pagina.
5. **Solo lunes-viernes** visibles (aunque la linea actual se calcula con hora real del dia).

## 5) Contrato de datos propuesto

## 5.1 `scheduleViewConfig` (nuevo local para la vista)

```js
{
  days: [1, 2, 3, 4, 5],
  dayLabels: {
    1: 'Lunes',
    2: 'Martes',
    3: 'Miercoles',
    4: 'Jueves',
    5: 'Viernes'
  },
  startMinute: 0,
  endMinute: 1440,
  minutesPerHour: 60,
  slotHeightPx: 72,
  nowRefreshMs: 30000,
  initialScrollOffsetPx: 180,
  minBlockHeightPx: 44
}
```

## 5.2 `scheduleViewModel` (nuevo local para la vista)

```js
{
  1: [
    {
      id: 15,
      dayOfWeek: 1,
      startTime: '08:15',
      endTime: '09:10',
      startMinute: 495,
      endMinute: 550,
      durationMinutes: 55,
      topPx: 594,
      heightPx: 66,
      subjectName: 'Matematicas',
      groupName: '1A',
      classroom: 'Aula 3',
      teacherName: 'Ana Lopez'
    }
  ],
  2: [],
  3: [],
  4: [],
  5: []
}
```

## 5.3 `hourTicks` (nuevo local para eje)

Array de 24 items para pintar labels:

```js
[
  { minute: 0, label: '00:00' },
  { minute: 60, label: '01:00' },
  ...,
  { minute: 1380, label: '23:00' }
]
```

## 5.4 Dataset simulado obligatorio (perfil profesor)

Para este rediseño se pide que el horario quede relleno aunque no existan bloques reales para el usuario.

Regla de precedencia:

1. Si hay bloques reales en `schedule_blocks` para el usuario -> usar reales.
2. Si no hay bloques -> usar un dataset simulado fijo de profesor.

Ademas, se debe mostrar siempre una banda visual de comida de `14:00` a `15:00` para L-V.

### Dataset de simulacion recomendado (con huecos y clases distintas por dia)

```js
[
  // Lunes
  { dayOfWeek: 1, startTime: '08:00', endTime: '09:00', subjectName: 'Matematicas', groupName: '1A', classroom: 'Aula 3' },
  { dayOfWeek: 1, startTime: '09:00', endTime: '10:00', subjectName: 'Fisica', groupName: '2B', classroom: 'Lab 1' },
  { dayOfWeek: 1, startTime: '10:30', endTime: '11:30', subjectName: 'Tutoria', groupName: '3A', classroom: 'Aula 5' },
  { dayOfWeek: 1, startTime: '11:30', endTime: '12:30', subjectName: 'Matematicas', groupName: '1A', classroom: 'Aula 3' },
  { dayOfWeek: 1, startTime: '13:00', endTime: '14:00', subjectName: 'Tecnologia', groupName: '4B', classroom: 'Taller 2' },
  { dayOfWeek: 1, startTime: '15:00', endTime: '16:00', subjectName: 'Refuerzo', groupName: '2C', classroom: 'Aula 2' },

  // Martes
  { dayOfWeek: 2, startTime: '08:30', endTime: '09:30', subjectName: 'Quimica', groupName: '3B', classroom: 'Lab 2' },
  { dayOfWeek: 2, startTime: '09:30', endTime: '10:30', subjectName: 'Matematicas', groupName: '1B', classroom: 'Aula 4' },
  { dayOfWeek: 2, startTime: '11:00', endTime: '12:00', subjectName: 'Fisica', groupName: '2A', classroom: 'Lab 1' },
  { dayOfWeek: 2, startTime: '12:00', endTime: '13:00', subjectName: 'Laboratorio', groupName: '2A', classroom: 'Lab 1' },
  { dayOfWeek: 2, startTime: '15:30', endTime: '16:30', subjectName: 'TIC', groupName: '4A', classroom: 'Aula Info' },

  // Miercoles
  { dayOfWeek: 3, startTime: '08:00', endTime: '09:00', subjectName: 'Matematicas', groupName: '1C', classroom: 'Aula 1' },
  { dayOfWeek: 3, startTime: '10:00', endTime: '11:00', subjectName: 'Fisica', groupName: '3A', classroom: 'Lab 1' },
  { dayOfWeek: 3, startTime: '11:30', endTime: '12:30', subjectName: 'Robotica', groupName: '4C', classroom: 'Taller 1' },
  { dayOfWeek: 3, startTime: '13:00', endTime: '14:00', subjectName: 'Tutoria', groupName: '1A', classroom: 'Aula 3' },
  { dayOfWeek: 3, startTime: '15:00', endTime: '16:00', subjectName: 'Refuerzo', groupName: '2B', classroom: 'Aula 6' },

  // Jueves
  { dayOfWeek: 4, startTime: '08:00', endTime: '09:00', subjectName: 'Matematicas', groupName: '2C', classroom: 'Aula 2' },
  { dayOfWeek: 4, startTime: '09:00', endTime: '10:00', subjectName: 'Fisica', groupName: '3C', classroom: 'Lab 1' },
  { dayOfWeek: 4, startTime: '10:30', endTime: '11:30', subjectName: 'Matematicas', groupName: '1B', classroom: 'Aula 4' },
  { dayOfWeek: 4, startTime: '12:30', endTime: '13:30', subjectName: 'Proyecto', groupName: '4B', classroom: 'Aula Multi' },
  { dayOfWeek: 4, startTime: '16:00', endTime: '17:00', subjectName: 'Refuerzo', groupName: '1C', classroom: 'Aula 1' },

  // Viernes
  { dayOfWeek: 5, startTime: '08:00', endTime: '09:00', subjectName: 'Tecnologia', groupName: '4A', classroom: 'Taller 2' },
  { dayOfWeek: 5, startTime: '09:00', endTime: '10:00', subjectName: 'Fisica', groupName: '2A', classroom: 'Lab 1' },
  { dayOfWeek: 5, startTime: '10:30', endTime: '11:30', subjectName: 'Tutoria', groupName: '3B', classroom: 'Aula 5' },
  { dayOfWeek: 5, startTime: '12:00', endTime: '13:00', subjectName: 'Matematicas', groupName: '1A', classroom: 'Aula 3' },
  { dayOfWeek: 5, startTime: '15:00', endTime: '16:00', subjectName: 'Proyecto', groupName: '4C', classroom: 'Aula Multi' }
]
```

Propiedades que se cumplen con este dataset:

- hay huecos distintos por dia
- no todos los dias tienen el mismo patron
- no siempre se repiten las mismas clases/grupos
- la franja `14:00-15:00` queda libre para comida

## 6) Cambios por archivo (paso a paso)

## 6.1 `src/services/calendar.service.js`

### A) Añadir helpers de tiempo

1. `timeStringToMinutes(value)`
   - input esperado: `HH:mm`
   - validar regex estricta `^\d{2}:\d{2}$`
   - validar rango horas/minutos
   - output minutos [0..1439]
   - si invalido: `null`

2. `buildHourTicks()`
   - devuelve 24 labels (`00:00` a `23:00`)

3. `clampMinute(value, min, max)`

### B) Añadir transformador principal

`buildWeeklyScheduleViewModel(groupedBlocks, config)`

Por cada bloque:

1. Parsear `start_time` y `end_time` a minutos.
2. Si invalidos -> descartar bloque (mejor log server-side si se quiere).
3. Si `end <= start`, forzar `end = start + 1` para evitar altura cero.
4. Calcular `durationMinutes`.
5. `topPx = (startMinute / 60) * slotHeightPx`.
6. `heightPx = max(minBlockHeightPx, (durationMinutes / 60) * slotHeightPx)`.

### C) Ajustar `getOwnScheduleData`

Mantener retorno actual, pero incluir:

- `viewConfig`
- `viewModel`
- `hourTicks`

Y añadir fallback:

- si `blocks.length === 0`, construir `blocks` desde dataset simulado (seccion 5.4) antes de agrupar/transformar

## 6.2 `src/controllers/schedule.controller.js`

### En `showOwnSchedule`

Mantener llamada principal y render, pero pasar nuevos locals:

- `scheduleViewConfig: data.viewConfig`
- `scheduleViewModel: data.viewModel`
- `hourTicks: data.hourTicks`

No tocar acciones de gestion/alta/edicion/borrado.

## 6.3 `src/views/calendar/schedule/index.ejs` (reescritura completa)

### Estructura final sugerida

```ejs
<div class="calendar-page calendar-page-schedule">
  <%- include('../partials/nav', { section }) %>

  <section class="schedule-stage" data-schedule-board>
    <div class="schedule-shell">
      <header class="schedule-header-row">
        <div class="schedule-header-corner" aria-hidden="true"></div>
        <div class="schedule-header-days">
          <!-- 5 heads -->
        </div>
      </header>

      <div class="schedule-scroll" data-schedule-scroll>
        <div class="schedule-grid-layout" style="--schedule-total-height: ...px; --schedule-slot-height: ...px;">
          <aside class="schedule-time-axis">
            <!-- hourTicks -->
          </aside>

          <div class="schedule-week-grid" data-schedule-grid>
            <div class="schedule-hour-lines"></div>
            <div class="schedule-day-columns"></div>

            <!-- bloques por dia con top/height inline -->
            <!-- linea ahora -->
            <div class="schedule-now-line" data-schedule-now-line hidden>
              <span class="schedule-now-dot" aria-hidden="true"></span>
              <span class="schedule-now-label" data-schedule-now-label></span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <script type="application/json" data-schedule-config>...</script>
  </section>
</div>
```

### Notas de template

1. Insertar `<script src="/js/calendar-schedule.js"></script>` en esta vista.
2. Escapar JSON como en agenda (`replace(/</g, '\\u003c')`).
3. Para este cambio, no usar estado vacio inicial: usar fallback simulado si no hay datos reales.
4. Pintar banda de comida `14:00-15:00` sobre toda la semana (L-V), por debajo de bloques.

## 6.4 `src/public/js/calendar-schedule.js` (nuevo)

### Responsabilidades del script

1. `DOMContentLoaded` guard clauses.
2. Añadir clase de body `app-body-schedule`.
3. Leer config JSON.
4. Calcular posicion exacta de "ahora".
5. Pintar y actualizar linea actual.
6. Hacer autoscroll inicial una sola vez.
7. Recalcular en `resize` y `visibilitychange`.

### Algoritmo de linea actual

```js
minutesNow = h*60 + m + s/60;
topPx = (minutesNow / 60) * slotHeightPx;
```

### Algoritmo de autoscroll inicial

```js
target = max(0, topPx - initialScrollOffsetPx);
target = min(target, scrollHeight - clientHeight);
scrollTop = target;
```

### Buenas practicas

1. No re-autoscrollear tras el primer scroll automatico.
2. Usar `setInterval(nowRefreshMs)` y limpiar en `beforeunload`.
3. Actualizar label textual `Ahora · HH:mm`.
4. `requestAnimationFrame` para primer posicionado.

## 6.5 `src/public/css/styles.css`

Crear bloque nuevo de estilos para horario (sin reciclar legacy en caliente).

### Variables sugeridas

```css
--schedule-axis-width: 92px;
--schedule-slot-height: 72px;
--schedule-total-height: 1728px;
```

### Reglas clave

1. `.calendar-page-schedule` ancho util como resto calendario.
2. `.schedule-stage` protagonista, limpio, sin hero grande.
3. `.schedule-scroll { overflow-y: auto; }`
4. `.schedule-grid-layout` con alto total fijo por variable.
5. `.schedule-header-days` y `.schedule-day-columns` con `repeat(5, minmax(0, 1fr))`.
6. `.schedule-now-line` absoluta, visible, con contraste moderado.
7. `.schedule-block` absoluto por `top/height`, con `min-height` legible.
8. `.schedule-lunch-band` absoluta, `top` en 14:00, `height` de 60 min, fondo neutro diferenciable.

### Scroll global

Aplicar solo en esta vista con `body.app-body-schedule`:

- bloquear overflow de pagina
- permitir scroll interno del horario

## 7) Accesibilidad minima obligatoria

1. Contenedor del horario con `aria-label` claro.
2. Linea actual con `aria-hidden="true"` para decorativos y label legible.
3. Contraste suficiente en:
   - lineas de fondo
   - texto de horas
   - bloques
   - linea actual
4. Focus visible si en el futuro se hacen bloques clicables.

## 8) Precision temporal y zona horaria

1. Usar `new Date()` local del navegador para linea actual.
2. No convertir con UTC para esta vista (evita desfase visual del reloj local).
3. Si el backend usa otra TZ para datos, no afecta: los bloques son fijos por `HH:mm`.

## 9) Casos borde que deben quedar cubiertos

1. Usuario sin bloques.
2. Bloques en solo 1 dia.
3. Bloques pegados entre si (fin == inicio siguiente).
4. Bloque con datos inconsistentes (`end <= start`).
5. Hora actual en madrugada (`00:xx`).
6. Hora actual muy tarde (`23:xx`).
7. Pantalla abierta mas de 2h (linea sigue avanzando).
8. Resize de ventana (linea y scroll siguen coherentes).
9. Usuario sin bloques reales (debe verse horario simulado completo).

## 10) Checklist de implementacion (para otro modelo)

1. [ ] Añadir helpers de tiempo en `calendar.service.js`.
2. [ ] Añadir `viewConfig`, `viewModel`, `hourTicks` en `getOwnScheduleData`.
3. [ ] Pasar nuevos locals desde `showOwnSchedule`.
4. [ ] Reescribir `calendar/schedule/index.ejs` con estructura planner.
5. [ ] Crear `src/public/js/calendar-schedule.js`.
6. [ ] Añadir estilos nuevos del planner en `styles.css`.
7. [ ] Añadir banda de comida 14:00-15:00 en la reticula.
8. [ ] Bloquear scroll global solo en `app-body-schedule`.
9. [ ] Verificar que `/gestion`, `/nuevo`, `/editar` siguen intactas.
10. [ ] QA manual de casos borde.

## 11) QA manual super especifico

## 11.1 Visual base

1. Abrir `/calendario/horario`.
2. Confirmar 5 columnas (L-V).
3. Confirmar eje de horas completo 00:00..23:00.
4. Confirmar bloques colocados en hora correcta.
5. Confirmar banda de comida visible de 14:00 a 15:00.
6. Confirmar huecos distintos segun dia.

## 11.2 Linea de ahora

1. Anotar hora real exacta (ej. 10:37).
2. Confirmar linea en posicion correspondiente.
3. Esperar 2-3 minutos.
4. Confirmar desplazamiento de linea.

## 11.3 Scroll inicial

1. Recargar ruta a distintas horas del dia.
2. Confirmar que aterriza cerca de hora actual.
3. Confirmar que no vuelve a forzar scroll despues.

## 11.4 No scroll global

1. Intentar scroll en body/pagina.
2. Confirmar que el scroll util es el interno del horario.

## 11.5 Responsive

1. 1440px, 1200px, 1024px, 768px, 390px.
2. Confirmar legibilidad y que no colapsa a lista.
3. Confirmar que la banda de comida no tapa bloques.

## 12) Criterios de aceptacion (Definition of Done)

Se considera terminado cuando:

1. La vista es claramente un horario semanal fijo, no agenda/lista.
2. Muestra 24h completas y L-V en columnas.
3. La linea actual aparece en sitio correcto al cargar.
4. La linea se actualiza sola en tiempo real.
5. El scroll inicial cae cerca de la hora actual.
6. El layout no rompe navegacion ni rutas admin de horario.
7. La banda de comida 14:00-15:00 se muestra correctamente.
8. Si no hay datos reales, se muestra horario simulado coherente.
9. No hay errores de consola ni errores 500 asociados al cambio.

## 13) Nota de estilo final

Evitar sobrecargar arriba con textos o heroes.

La pantalla debe verse como:

- navbar calendario
- panel horario protagonista
- grid claro y profesional

Nada mas.
