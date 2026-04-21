web application/stitch/projects/2278688915478393238/screens/12580388325121861581
# System Design

## Resumen

- La UI actual es un backoffice server-rendered con `EJS`, `Tailwind CSS 3`, `DaisyUI 5` y una capa amplia de clases CSS propias.
- El `body` usa `data-theme="nord"` en ambos layouts (`src/views/layouts/main.ejs`, `src/views/layouts/auth.ejs`).
- El sistema visual real sale de dos capas cargadas en este orden desde `src/views/partials/head.ejs`:
  1. `/css/styles.css`
  2. `/css/tailwind.css`
- Como `tailwind.css` se carga despues, sus reglas con la misma especificidad pisan parte de `styles.css`.
- El resultado actual no vive en un solo sitio: los tokens de color y varios acabados visuales estan en `tailwind.input.css`, mientras que buena parte de los layouts y grids siguen definidos en `styles.css`.

## Fuentes Del Sistema

| Archivo | Rol actual |
| --- | --- |
| `tailwind.config.js` | Configura `Tailwind`, desactiva `preflight`, define `fontFamily.sans`, registra `DaisyUI` y el tema `nord`. |
| `src/public/css/tailwind.input.css` | Fuente principal de la capa visual compilada. Define variables, colores efectivos, bordes, botones, estados, navegacion y varios acabados de componentes. |
| `src/public/css/styles.css` | Mantiene muchos layouts estructurales: grids, tablas, formularios, vistas de detalle, mensajeria, academico y responsive general. |
| `src/views/layouts/*.ejs` | Aplican el tema `nord` y montan el shell principal y el shell de autenticacion. |
| `src/views/partials/*.ejs` | Implementan los patrones compartidos de head, sidebar, topbar, alerts y stat cards. |

## Tokens Base Actuales

Los tokens base viven en `src/public/css/tailwind.input.css`.

| Token | Valor actual | Uso |
| --- | --- | --- |
| `--bg` | `#eceff4` | Fondo general de la aplicacion |
| `--panel` | `#f4f6fb` | Superficies suaves y paneles secundarios |
| `--panel-soft` | `#e9edf5` | Tarjetas internas, chips y fondos sutiles |
| `--text` | `#2e3440` | Texto principal |
| `--muted` | `#5e697f` | Texto secundario, eyebrow, metadatos |
| `--line` | `#d8dee9` | Bordes y separadores |
| `--primary` | `#5e81ac` | Accion primaria, links y tabs activos |
| `--primary-dark` | `#4c6f98` | Hover/variante oscura del primario |
| `--success-bg` | `#e8f3ed` | Fondo de exito |
| `--success-text` | `#4f8a68` | Texto de exito |
| `--error-bg` | `#f9ebeb` | Fondo de error |
| `--error-text` | `#a15353` | Texto de error |
| `--warning-bg` | `#f9f2df` | Fondo de warning |
| `--warning-text` | `#9a7945` | Texto de warning |
| `--sidebar` | `#e5eaf2` | Fondo superior del sidebar |
| `--sidebar-soft` | `#dde4ee` | Fondo inferior del sidebar |
| `--shadow` | `0 14px 30px rgba(46, 52, 64, 0.1)` | Sombra base |
| `--radius` | `16px` | Radio base |

## Tipografia

- La fuente efectiva actual es `Public Sans`.
- Se importa desde Google Fonts en `src/views/partials/head.ejs`.
- `tailwind.config.js` define `fontFamily.sans = ['Public Sans', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif']`.
- `styles.css` todavia declara `Inter` en `body`, pero queda sobreescrita por `tailwind.css`, por lo que debe tratarse como legado.
- Pesos visibles en la UI: `400`, `500`, `600`, `700`.
- Patron tipografico repetido:
  - `eyebrow`: uppercase, tracking amplio, tamano pequeno, color muted.
  - Titulos de seccion: peso `600`, tracking ligeramente negativo.
  - Metadatos y ayuda: `muted`, tamano mas pequeno.

## Paleta Efectiva

La UI actual sigue una estetica tipo Nord/soft enterprise:

- Primario: `#5e81ac`
- Primario hover: `#4c6f98`
- Azul claro de apoyo: `#88c0d0`
- Exito: `#4f7b5a`
- Warning: `#8a7446`
- Danger: `#bf616a`
- Superficies principales: `#f7f9fc`, `#eef2f8`, `#edf2f8`
- Texto principal: `#2e3440`
- Texto secundario: `#5e697f`

Notas:

- `tailwind.config.js` tambien define una paleta custom `premium.*` (`ink`, `muted`, `line`, `panel`, `soft`, `brand`, `accent`), pero no aparece usada de forma directa en las vistas actuales.
- `DaisyUI` esta presente, pero su uso en la UI es limitado; el sistema depende mucho mas de clases propias que de componentes DaisyUI puros.

## Principios Visuales Detectados

- Superficies claras con contraste bajo y bordes finos.
- Radios consistentes entre `14px` y `16px`, con algunos bloques a `18px`.
- Sombras suaves y cortas; no hay elevaciones agresivas.
- Gradientes ligeros en sidebar, login, alerts, tabs activas y algunos paneles especiales.
- Estados hover discretos: lift de `1px` o `2px`, cambios de borde y fondos apenas mas oscuros.
- Foco accesible mediante halo azul suave de `2px`.

## Layout System

### Shell principal

- `.app-shell`: grid de `280px 1fr`.
- `.sidebar`: navegacion vertical fija visualmente, con logo, secciones e info inferior.
- `.app-main`: columna principal flexible.
- `.topbar`, `.dashboard-grid`, `.module-aligned-shell`: ancho maximo de `1200px` en varias vistas.
- `.app-content`: padding principal `24px 32px 32px` en desktop.

### Layouts secundarios

- `auth`: usa `.auth-wrapper` centrado verticalmente y `.login-card` en dos columnas.
- `detail`: usa `.detail-grid` con proporcion `1.2fr / 0.8fr`.
- `messaging`: usa `.messaging-layout` con `340px / 1fr`.
- `schedule`: usa `.schedule-grid` de 5 columnas semanales.
- `academic`: usa grids de 2 columnas para cursos/selectores y `0.9fr / 1.1fr` en configuracion.

### Grids recurrentes

- `.stats-grid`: 4 columnas.
- `.compact-stats-grid`: 4 columnas compactas.
- `.compact-stats-grid-three`: 3 columnas.
- `.dashboard-grid-balanced`: 2 columnas.
- `.filter-grid` y `.form-grid`: 2 columnas.
- `.quick-links-grid`: 3 columnas.

## Componentes Base

### Navegacion

- `brand` con logo cuadrado redondeado (`.brand-mark`).
- `sidebar-nav` con `nav-link` de icono + label.
- Estado activo: fondo azulado suave y barra inset lateral.
- `topbar` con `user-chip` y boton flotante de logout.

### Superficies

- `page-section`: contenedor base de secciones.
- `page-header-card`: cabecera de pagina, actualmente transparente y sin borde.
- `panel-card`: tarjeta principal del sistema.
- `stat-card`: tarjeta de metricas; mezcla clase propia con clases DaisyUI (`stats`, `badge-outline`, `shadow-sm`) en `src/views/partials/stat-card.ejs`.
- `message-card`: variante para estados 404/500.

### Acciones

- `button button-primary`: boton contorneado claro con hover relleno en azul.
- `button button-secondary`: boton neutro con borde suave.
- `button button-danger`: boton destructivo rosado/rojo.
- Variantes: `button-small`, `button-block`.

### Feedback y estados

- `alert-success`, `alert-warning`, `alert-error` con gradiente muy suave.
- `soft-badge`: contador o metadata secundaria.
- `badge`: estados compactos para prioridad, estado, rol, calendario y unread.
- Mapeos actuales:
  - Exito: `priority-baja`, `status-resuelta`, `badge-active`, `badge-unread`
  - Warning: `priority-media`, `status-en_proceso`
  - Danger: `priority-alta`, `badge-inactive`
  - Info/primary: `status-abierta`, `badge-role-admin`, `badge-role-profesor`, `badge-calendar`

### Formularios

- `form-group` con label arriba y control abajo.
- Inputs/selects/textareas con altura minima `46px`, radio `14px`, borde suave y fondo claro.
- Focus ring azul con `box-shadow` de `2px`.
- `form-group-full` permite ocupar ambas columnas del grid.
- `form-stack` se usa en formularios verticales como login.

### Tablas y listados

- `data-table` con hover de fila muy sutil.
- Cabeceras en uppercase, tracking amplio y color muted.
- `table-responsive` permite scroll horizontal.
- `table-actions` y `inline-actions` normalizan grupos de acciones.
- `table-main-cell` agrupa titulo + descripcion secundaria.

### Estados vacios y detalle

- `empty-panel` para vacios con copy + CTA.
- `detail-list` usa separadores inferiores y contraste bajo.
- `description-copy` preserva saltos de linea.
- `danger-zone` reutiliza una variante con tinte rosado.

## Componentes Por Modulo

### Dashboard

- Cabecera con `role-badge` por perfil.
- Bloques de resumen reutilizando `panel-card`.
- `dashboard-agenda-item` con bloque de hora a la izquierda y contenido a la derecha.

### Calendario

- Navegacion secundaria `calendar-nav` + `calendar-nav-link`.
- Estado activo como pill rellena.
- Resumen semanal con `schedule-day-column` y `schedule-block-card`.
- Eventos y listados usan `list-item` + `interactive-card`.

### Academico

- Navegacion secundaria `academic-tabs` + `academic-tab`.
- Tarjetas `academic-subject-card`, `academic-subject-selector`, `academic-category-card`.
- Tabla academica reutiliza el mismo lenguaje visual que incidencias y usuarios.

### Mensajeria

- Sidebar de conversaciones con `conversation-link`.
- Estado activo marcado con borde izquierdo y fondo diferenciado.
- Hilo con `messaging-thread-header`, `messaging-thread-body`, `messaging-composer`.
- Burbujas de mensaje con variante propia `is-own`.

### Auth

- `login-card` a dos columnas.
- Panel izquierdo visual (`login-copy`) con gradiente mas oscuro.
- Panel derecho funcional (`login-form-card`) con demo box y formulario.

## Responsive Actual

El responsive esta repartido entre ambos CSS, con breakpoints mezclados.

- `1100px`
  - Colapsan muchos grids complejos a una columna.
- `980px`
  - El shell principal pasa a una sola columna.
  - El topbar se apila.
  - El bloque de usuario y logout se reajusta.
- `900px`
  - Formularios, stats, tabs, acciones y layouts de mensajeria/academico/schedule se apilan.
  - `dashboard-agenda-item` pasa a una sola columna.
- `640px`
  - Se reducen paddings del contenido principal.
- `560px`
  - El layout de auth y las acciones del topbar se vuelven totalmente verticales.

## Convenciones De Uso En Las Vistas

Patron repetido en casi todos los modulos:

1. `page-section page-header-card`
2. bloque opcional de stats
3. `panel-card filters-card`
4. `panel-card table-card` o `panel-card form-card`
5. `empty-panel` cuando no hay datos

Eso hace que el producto tenga una estructura muy consistente entre `usuarios`, `incidencias`, `calendario`, `academico` y `mensajeria`.

## Observaciones Importantes

- El sistema de diseno actual esta duplicado parcialmente entre `styles.css` y `tailwind.input.css`.
- `tailwind.css` define el acabado final de color y varios estados, pero `styles.css` sigue siendo clave para el layout.
- Hay restos de una paleta anterior mas saturada en `styles.css` y una fuente legacy (`Inter`) que ya no representan el acabado visual final.
- `DaisyUI` esta instalado y activo por tema, pero la libreria de componentes efectiva es mayoritariamente propia.
- Si este documento va a servir como base futura, la mejor "source of truth" deberia unificarse en un solo archivo o una sola capa de tokens/componentes.
