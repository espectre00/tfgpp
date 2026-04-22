# Plan Maestro De Migracion De `styles.css`

## Objetivo

Este documento define la migracion estructural de `src/public/css/styles.css` a multiples archivos CSS especializados, dejando `styles.css` como indice unico con `@import`.

La prioridad de esta migracion es:

1. Mantener la UI visualmente estable.
2. Evitar regresiones de cascada, responsive y layout.
3. Dejar una estructura de CSS facil de consultar, extender y depurar.
4. Permitir reanudar el trabajo aunque se pierda el contexto conversacional.

## Alcance

La migracion cubre:

1. `src/public/css/styles.css`
2. La extraccion de estilos a archivos compartidos y por dominio.
3. La redistribucion de `@media` al archivo correcto.

La migracion no cubre en esta fase:

1. Cambios de nombres de clases.
2. Migracion completa a Tailwind.
3. Refactor de `night.overrides.css`.
4. Refactor de `tailwind.css` o `tailwind.input.css`.
5. Cambios en `src/views/partials/head.ejs`.

## Restricciones No Negociables

1. `styles.css` debe quedar solo como indice con `@import`.
2. No se deben renombrar clases existentes.
3. No se deben mover vistas ni tocar markup salvo que sea imprescindible por una regresion concreta.
4. No se toca `head.ejs` salvo que aparezca un bloqueo real.
5. El orden de imports debe preservar la cascada actual.
6. Cada archivo nuevo debe contener tambien sus `@media` y `@keyframes` relacionados.
7. La validacion principal es visual y funcional, no solo sintactica.

## Estado Actual Del Proyecto

### CSS cargado en la aplicacion

En `src/views/partials/head.ejs` se cargan:

1. `/css/styles.css`
2. `/css/tailwind.css`
3. `/css/night.overrides.css`

Esto implica que la migracion debe respetar la convivencia con Tailwind y con las overrides de tema nocturno.

### Hechos relevantes detectados

1. `styles.css` es el archivo legacy principal y concentra la mayor parte del CSS aplicado por vistas EJS.
2. La app no usa un enfoque utility-first real; predominan clases semanticas por dominio.
3. Los prefijos mas usados en `styles.css` son `academic-*`, `calendar-*`, `messaging-*`, `incidents-*`, `users-*`, `announcements-*` y `dashboard-*`.
4. Hay bloques del mismo dominio repartidos en varias zonas del archivo.
5. Hay media queries finales mezclando varios dominios en el mismo bloque.
6. `users-*` no es solo el modulo usuarios: sirve como base visual para `academic-config` y `student-registry`.
7. `dashboard-kicker` no pertenece solo al dashboard; se reutiliza por varias vistas del sistema.

## Estructura Objetivo

```text
src/public/css/
  styles.css
  base.css
  shell.css
  components.css
  forms.css
  tables.css
  pages/
    dashboard.css
    users.css
    student-registry.css
    academic-config.css
    academic.css
    calendar.css
    schedule.css
    messaging.css
    incidents.css
    announcements.css
    auth.css
```

## Orden Exacto De Imports En `styles.css`

`styles.css` debe quedar exactamente como archivo indice, manteniendo este orden:

```css
@import url('./base.css');
@import url('./shell.css');
@import url('./components.css');
@import url('./forms.css');
@import url('./tables.css');
@import url('./pages/dashboard.css');
@import url('./pages/users.css');
@import url('./pages/student-registry.css');
@import url('./pages/academic-config.css');
@import url('./pages/academic.css');
@import url('./pages/calendar.css');
@import url('./pages/schedule.css');
@import url('./pages/messaging.css');
@import url('./pages/incidents.css');
@import url('./pages/announcements.css');
@import url('./pages/auth.css');
```

## Responsabilidad De Cada Archivo

### `base.css`

Debe contener solo base minima global:

1. `:root`
2. `*`
3. `body`
4. `a`
5. `button`, `input`, `select`, `textarea`
6. resets globales minimos

### `shell.css`

Debe contener layout global y shell de app:

1. `.app-*`
2. `.sidebar`
3. `.brand*`
4. `.nav-link*`
5. `.topbar*`
6. `body.app-body*`
7. `.material-symbols-outlined`
8. Shell moderno compartido:
   - `.dashboard-sidebar*`
   - `.dashboard-brand*`
   - `.dashboard-nav*`
   - `.dashboard-topbar*`

### `components.css`

Debe contener piezas reutilizables que no pertenecen a un dominio unico:

1. `.alert*`
2. `.button*`
3. `.page-section`
4. `.panel-card*`
5. `.stat-card*`
6. `.soft-badge*`
7. `.badge*` genericos
8. `.empty-*` genericos
9. `.text-link*`
10. `.danger-zone*`
11. helpers visuales compartidos:
    - `.top-gap`
    - `.top-gap-small`
    - `.no-top-margin`
    - `.admin-card`

### `forms.css`

Debe contener estructuras de formulario compartidas:

1. `.form-*`
2. `.filter-*`
3. `.field-error`
4. `.inline-actions`
5. `.wrap-actions`
6. reglas de focus genericas de inputs/selects/textarea

### `tables.css`

Debe contener estructuras tabulares y de detalle compartidas:

1. `.data-table*`
2. `.table-*`
3. `.detail-grid*`
4. `.detail-list*`
5. `.table-responsive`

### `pages/dashboard.css`

Debe contener solo estilos de la home dashboard, no del shell compartido.

Incluir:

1. `.dashboard-page`
2. `.dashboard-hero*`
3. `.dashboard-card-modern*`
4. filas, pills y tarjetas propias del dashboard

No incluir:

1. `.dashboard-sidebar*`
2. `.dashboard-topbar*`
3. `.dashboard-nav*`
4. `.dashboard-kicker`

### `pages/users.css`

Debe actuar como base visual del CRUD admin reutilizable.

Incluir:

1. `.users-page`
2. `.users-hero*`
3. `.users-stats-grid*`
4. `.users-stat-*`
5. `.users-directory-*`
6. `.users-filter-*`
7. `.users-table*`
8. `.users-form-*`
9. `.users-info-*`
10. `.users-account-summary-*`
11. `.users-role-badge*`
12. `.users-danger-action`
13. `.users-icon-action-danger`

### `pages/student-registry.css`

Debe contener todo lo scoped al modulo de registro de alumnos:

1. `.student-registry-*`
2. `.student-registry-page ...`

### `pages/academic-config.css`

Debe contener configuracion academica y sus overlays/modales/onboarding:

1. `.academic-config-*`
2. `.acfg-*`
3. `.is-academic-config-onboarding-target*`
4. overrides scoped como `.academic-config-page .users-*`

### `pages/academic.css`

Debe contener todo `academic-*` que no sea `academic-config-*`.

### `pages/calendar.css`

Debe contener todo `calendar-*`, incluyendo:

1. overview
2. agenda
3. live toolbar
4. tabbar calendario
5. popovers
6. toggles inline
7. `body.app-body.app-body-agenda*`

### `pages/schedule.css`

Debe contener todo `schedule-*`, incluyendo las dos generaciones de layout:

1. schedule legacy de columnas
2. visor semanal nuevo
3. `body.app-body.app-body-schedule*`

### `pages/messaging.css`

Debe contener:

1. `.messaging-*`
2. `.conversation-*`
3. `.message-*` ligados al modulo mensajeria
4. `body.app-body.app-body-messaging*`

### `pages/incidents.css`

Debe contener todo `incidents-*`.

### `pages/announcements.css`

Debe contener todo `announcements-*`.

### `pages/auth.css`

Debe contener:

1. `body.auth-body`
2. `.auth-*`
3. `.login-*`
4. `.campus-login-*`
5. `@keyframes` propios de login
6. media queries del login

## Selectores Que No Deben Ir A Un Archivo De Pagina

Estos selectores deben quedarse en shared porque se reutilizan o expresan una abstraccion transversal:

1. `.dashboard-kicker`
2. `.panel-card`
3. `.page-header-card`
4. `.form-grid`
5. `.filter-grid`
6. `.field-error`
7. `.detail-grid`
8. `.detail-list`
9. `.nav-link`
10. `.sidebar`
11. `.topbar`
12. `.alert*`
13. `.button*`
14. `.text-link*`

## Uso Real De Prefijos Por Dominio

### Dashboard

Vistas principales:

1. `src/views/dashboard/index.ejs`
2. `src/views/partials/sidebar.ejs`
3. `src/views/partials/topbar.ejs`

Advertencia:

1. `.dashboard-kicker` aparece tambien en modulos como academico, configuracion academica, calendario, incidencias, anuncios, usuarios y reg. alumnos.

### Users

Vistas principales:

1. `src/views/users/index.ejs`
2. `src/views/users/new.ejs`
3. `src/views/users/edit.ejs`

Reutilizacion:

1. `src/views/reg-alumnos/*.ejs`
2. `src/views/academic-config/*.ejs`
3. `src/views/partials/academic-config-flow-header.ejs`

### Student Registry

Vistas principales:

1. `src/views/reg-alumnos/index.ejs`
2. `src/views/reg-alumnos/show.ejs`
3. `src/views/reg-alumnos/edit.ejs`

### Academic Config

Vistas principales:

1. `src/views/academic-config/years-index.ejs`
2. `src/views/academic-config/home-index.ejs`
3. `src/views/academic-config/structure-index.ejs`
4. `src/views/academic-config/subjects-index.ejs`
5. `src/views/academic-config/teaching-index.ejs`
6. `src/views/academic-config/timetable-index.ejs`
7. `src/views/academic-config/enrollments-index.ejs`
8. `src/views/academic-config/conflicts-index.ejs`
9. `src/views/academic-config/checklist-index.ejs`
10. `src/views/academic-config/audit-index.ejs`
11. `src/views/partials/academic-config-flow-header.ejs`

### Academic

Vistas principales:

1. `src/views/academic/index.ejs`
2. `src/views/academic/summary.ejs`
3. `src/views/academic/students.ejs`
4. `src/views/academic/student-show.ejs`
5. `src/views/academic/course.ejs`
6. `src/views/academic/grades.ejs`
7. `src/views/academic/reports.ejs`
8. `src/views/academic/settings.ejs`
9. `src/views/academic/tasks.ejs`
10. `src/views/academic/task-new.ejs`
11. `src/views/academic/task-edit.ejs`
12. `src/views/academic/attendance.ejs`
13. `src/views/academic/attendance-new.ejs`
14. `src/views/academic/attendance-edit.ejs`

### Calendar

Vistas principales:

1. `src/views/calendar/index.ejs`
2. `src/views/calendar/agenda/index.ejs`
3. `src/views/calendar/general/index.ejs`
4. `src/views/calendar/general/show.ejs`
5. `src/views/calendar/personal/index.ejs`
6. `src/views/calendar/personal/show.ejs`
7. `src/views/calendar/schedule/index.ejs`
8. `src/views/calendar/partials/nav.ejs`
9. `src/views/calendar/partials/global-toggle.ejs`

### Schedule

Vistas principales:

1. `src/views/calendar/schedule/index.ejs`
2. `src/views/calendar/schedule/manage.ejs`

Nota:

1. `new.ejs`, `edit.ejs` y `form-fields.ejs` de horario usan mas CSS generico que `schedule-*`.

### Messaging

Vistas principales:

1. `src/views/messages/index.ejs`
2. `src/views/messages/new-group.ejs`
3. `src/views/messages/new-private.ejs`

### Incidents

Vistas principales:

1. `src/views/incidents/index.ejs`
2. `src/views/incidents/new.ejs`
3. `src/views/incidents/edit.ejs`
4. `src/views/incidents/show.ejs`

### Announcements

Vistas principales:

1. `src/views/announcements/index.ejs`
2. `src/views/announcements/new.ejs`
3. `src/views/announcements/edit.ejs`
4. `src/views/announcements/show.ejs`

### Auth

Vistas principales:

1. `src/views/layouts/auth.ejs`
2. `src/views/auth/login.ejs`

## Mapa Operativo Del `styles.css` Actual

Este mapa sirve para reanudar la migracion sin volver a descubrir la estructura del archivo.

1. `1-425`: calendario agenda/live inicial.
2. `439-1289`: base y componentes genericos legacy.
3. `1296-1447`: tabbar calendario y schedule legacy.
4. `1449-2177`: calendario overview.
5. `2178-2266`: bloque academic legacy.
6. `2279-2489`: bloque messaging legacy.
7. `2493-3185`: auth/login.
8. `3399-4131`: shell `app-body` y dashboard shell/home.
9. `4135-5889`: users + academic-config + student-registry.
10. `5894-6972`: incidents + announcements.
11. `6977-7887`: messaging moderno.
12. `7888-8857`: academic moderno.
13. `8864-fin`: responsive mixto + calendario/schedule finales.

## Riesgos Principales

### Riesgo 1: `users-*` esta acoplado a otros dominios

Impacto:

1. `academic-config` depende de `users-*` como base de cards, tablas, filtros y acciones.
2. `student-registry` depende de `users-*` y añade overrides scoped.

Regla:

1. Extraer `users.css` antes que `academic-config.css` y `student-registry.css`.

### Riesgo 2: `dashboard-*` mezcla shell y pagina

Impacto:

1. El sidebar y el topbar no pertenecen solo al dashboard.
2. Si se mueven al archivo equivocado, se rompe toda la app autenticada.

Regla:

1. Shell dashboard a `shell.css`.
2. Home dashboard a `pages/dashboard.css`.

### Riesgo 3: `dashboard-kicker` esta mal nombrado para su uso real

Impacto:

1. Parece un selector de pagina, pero se usa como elemento visual compartido en muchos modulos.

Regla:

1. Tratarlo como componente compartido.

### Riesgo 4: calendario y horario estan fragmentados

Impacto:

1. `calendar-*` aparece al inicio, en la zona media y al final del archivo.
2. `schedule-*` tiene una implementacion vieja y otra nueva.

Regla:

1. Extraer `calendar.css` y `schedule.css` en fases internas, no por grep ciego.

### Riesgo 5: messaging tiene bloque legacy y bloque moderno

Impacto:

1. Hay reglas repetidas y layout especial ligado a `body.app-body.app-body-messaging`.

Regla:

1. Unificar todo en `pages/messaging.css` pero manteniendo el orden interno.

### Riesgo 6: auth tiene dos generaciones de estilos

Impacto:

1. Conviven `.login-*` y `.campus-login-*`.

Regla:

1. No limpiar semantica en esta fase; solo mover sin reescribir.

### Riesgo 7: media queries mixtas al final

Impacto:

1. El responsive final mezcla `users`, `academic`, `messaging`, `calendar`, `incidents`, `announcements` y shell.

Regla:

1. Repartir cada regla al archivo que posea sus selectores.
2. No dejar un `responsive.css` comun.

## Estrategia De Ejecucion

### Fase 1: Preparacion

1. Crear todos los archivos destino.
2. Convertir `styles.css` a indice con imports en el orden definido.
3. No mover todavia `night.overrides.css`.

### Fase 2: Shared

Extraer primero:

1. `base.css`
2. `shell.css`
3. `components.css`
4. `forms.css`
5. `tables.css`

Objetivo:

1. Dejar fuera de `styles.css` todo lo que no depende de un modulo especifico.

### Fase 3: Dominios mas limpios

Extraer despues:

1. `pages/incidents.css`
2. `pages/announcements.css`
3. `pages/dashboard.css`
4. `pages/student-registry.css`

Objetivo:

1. Reducir volumen sin tocar las zonas mas acopladas primero.

### Fase 4: Dominios acoplados

Extraer despues:

1. `pages/users.css`
2. `pages/academic-config.css`
3. `pages/academic.css`

Objetivo:

1. Resolver la base visual compartida y sus overrides en orden seguro.

### Fase 5: Dominios fragmentados

Extraer despues:

1. `pages/calendar.css`
2. `pages/schedule.css`
3. `pages/messaging.css`
4. `pages/auth.css`

Objetivo:

1. Reunificar bloques dispersos sin cambiar comportamiento.

### Fase 6: Responsive

1. Repartir las media queries finales por archivo.
2. Repartir los `@keyframes` al archivo de su modulo.
3. Eliminar duplicidades obvias solo si no alteran la cascada.

## Reglas De Extraccion

1. Mover primero, limpiar despues.
2. Si un selector depende visualmente de otro bloque del mismo dominio, deben viajar juntos.
3. Si un selector se usa en varias paginas y no expresa un dominio unico, va a shared.
4. No deduplicar agresivamente en la primera pasada.
5. Si hay duda entre shared y pagina, priorizar shared solo cuando el uso real este confirmado.
6. No reordenar arbitrariamente selectores dentro del mismo dominio si eso puede alterar la especificidad por cascada.

## Checklist De Validacion Visual

Tras la migracion, revisar como minimo estas rutas:

1. `/dashboard`
2. `/usuarios`
3. `/usuarios/nuevo`
4. `/usuarios/<id>/editar` si existe flujo accesible
5. `/reg-alumnos`
6. `/reg-alumnos/alumnos/<id>` si existe flujo accesible
7. `/admin/config-academica/cursos`
8. `/admin/config-academica/horarios`
9. `/academico`
10. `/calendario`
11. `/calendario/agenda`
12. `/calendario/horario`
13. `/mensajeria`
14. `/incidencias`
15. `/comunicados`
16. `/login`

### En cada vista comprobar

1. Layout general.
2. Sidebar y topbar.
3. Cards y contenedores.
4. Botones y estados hover.
5. Tablas y alineaciones.
6. Formularios y focus.
7. Badges y chips.
8. Responsive basico en ancho estrecho.
9. Que no falten paddings o radios.
10. Que no aparezcan solapamientos ni desbordes.

## Criterios De Exito

La migracion se considera correcta si se cumplen todos estos puntos:

1. `styles.css` queda reducido a imports.
2. `head.ejs` no necesita cambios.
3. No se renombra ninguna clase existente.
4. La UI se ve igual o equivalente en las vistas clave.
5. No hay paginas rotas por orden de cascada.
6. El CSS queda repartido por responsabilidad clara.
7. El proyecto queda listo para limpiezas posteriores mas finas.

## Tareas Posteriores Recomendadas

Estas tareas no forman parte de esta migracion, pero quedan recomendadas para una segunda fase:

1. Partir `night.overrides.css` con la misma estructura compartidos/paginas.
2. Revisar tokens duplicados entre `styles.css` legacy y `tailwind.input.css`.
3. Extraer componentes CRUD repetidos (`hero`, `actions`, `stats`, `directory`, `table`, `form`) a una capa compartida mejor definida.
4. Revisar si `dashboard-kicker` y otras piezas mal nombradas deben renombrarse en una fase posterior.
5. Valorar migraciones graduales a Tailwind solo en componentes o pantallas nuevas.

## Brief De Reanudacion Rapida

Si se pierde el contexto, seguir exactamente este brief:

```text
Objetivo: partir src/public/css/styles.css en multiples archivos CSS, dejando styles.css como indice con @import, sin tocar head.ejs ni renombrar clases.

No tocar en esta fase:
- src/views/partials/head.ejs
- src/public/css/night.overrides.css
- src/public/css/tailwind.css
- src/public/css/tailwind.input.css

Crear:
- src/public/css/base.css
- src/public/css/shell.css
- src/public/css/components.css
- src/public/css/forms.css
- src/public/css/tables.css
- src/public/css/pages/dashboard.css
- src/public/css/pages/users.css
- src/public/css/pages/student-registry.css
- src/public/css/pages/academic-config.css
- src/public/css/pages/academic.css
- src/public/css/pages/calendar.css
- src/public/css/pages/schedule.css
- src/public/css/pages/messaging.css
- src/public/css/pages/incidents.css
- src/public/css/pages/announcements.css
- src/public/css/pages/auth.css

Orden obligatorio:
1. shared
2. dashboard shell/home
3. users
4. student-registry
5. academic-config
6. academic
7. calendar
8. schedule
9. messaging
10. incidents
11. announcements
12. auth
13. responsive final repartido por propietario

Reglas:
- mover primero, limpiar despues
- styles.css solo con imports
- dashboard-kicker es compartido
- users-* es base reutilizada
- academic-config depende de users-*
- messaging/calendar/schedule/auth estan fragmentados
- no hacer migracion a Tailwind en esta fase
```
