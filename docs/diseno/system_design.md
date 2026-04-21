# System Design - Paleta de color (modo claro)

## Alcance

- Incluye solo el tema claro activo (`data-theme="nord"`).
- Excluye completamente login (`.auth-body`, `.login-*`) y dark mode (`[data-theme='night']`).
- Fuentes usadas: `src/public/css/tailwind.input.css`, `src/public/css/styles.css`, `tailwind.config.js`.

## 1) Tokens base globales (:root)

| Token | Color exacto | Uso principal |
|---|---|---|
| `--bg` | `#eceff4` | Fondo base de app |
| `--panel` | `#f4f6fb` | Superficies panel |
| `--panel-soft` | `#e9edf5` | Superficies secundarias |
| `--text` | `#2e3440` | Texto principal |
| `--muted` | `#5e697f` | Texto secundario |
| `--line` | `#d8dee9` | Bordes y separadores |
| `--primary` | `#5e81ac` | Color de marca principal |
| `--primary-dark` | `#4c6f98` | Hover/estado fuerte de marca |
| `--success-bg` | `#e8f3ed` | Fondo de exito |
| `--success-text` | `#4f8a68` | Texto de exito |
| `--error-bg` | `#f9ebeb` | Fondo de error |
| `--error-text` | `#a15353` | Texto de error |
| `--warning-bg` | `#f9f2df` | Fondo de warning |
| `--warning-text` | `#9a7945` | Texto de warning |
| `--sidebar` | `#e5eaf2` | Sidebar (inicio gradiente) |
| `--sidebar-soft` | `#dde4ee` | Sidebar (fin gradiente) |

## 2) Fondo y layout principal

| Elemento | Color exacto |
|---|---|
| Fondo body (gradiente) | `linear-gradient(180deg, #f2f4f8 0%, #eceff4 44%, #e7ebf2 100%)` |
| Glow superior izq | `rgba(129, 161, 193, 0.14)` |
| Glow superior der | `rgba(136, 192, 208, 0.12)` |
| Sidebar gradiente | `linear-gradient(180deg, #e5eaf2 0%, #dde4ee 100%)` |
| Borde sidebar | `#c8d3e1` |

## 3) Jerarquia visual de navegacion

| Estado | Color exacto |
|---|---|
| Texto link nav | `#3b4252` |
| Subtexto nav | `#5e697f` |
| Hover nav fondo | `#dfe7f2` |
| Hover nav borde | `#c3d2e5` |
| Activo nav fondo | `#d4e0ee` |
| Activo nav borde | `#aac0db` |
| Activo nav acento lateral | `#5e81ac` |

## 4) Superficies, tarjetas y bordes

| Elemento | Color exacto |
|---|---|
| Cards principales fondo | `#f7f9fc` |
| Cards principales borde | `#d2dbe8` |
| Cards internas fondo soft | `#eef2f8` |
| Cards internas borde | `#d3ddea` |
| Quick links gradiente | `linear-gradient(180deg, #f9fbfe 0%, #f2f5fa 100%)` |
| Shadow principal | `rgba(76, 86, 106, 0.08)` |

## 5) Acciones y links

| Componente | Color exacto |
|---|---|
| Boton primario base fondo | `#f8fafd` |
| Boton primario base texto/borde | `#5e81ac` |
| Boton primario hover fondo | `#5e81ac` |
| Boton primario hover texto | `#eceff4` |
| Boton secundario fondo | `#f8fafd` |
| Boton secundario texto | `#4c566a` |
| Boton secundario borde | `#c6d2e2` |
| Boton secundario hover fondo | `#e9eef6` |
| Boton secundario hover borde | `#afc0d6` |
| Boton danger | `#bf616a` |
| Link principal | `#5e81ac` |
| Link hover | `#4c6f98` |

## 6) Estados semanticos

### Badges/chips

| Tipo | Fondo | Texto | Borde |
|---|---|---|---|
| Exito (`baja`, `resuelta`, `active`) | `#e8f1eb` | `#4f7b5a` | `#c0d6c4` |
| Warning (`media`, `en_proceso`) | `#f7f0dd` | `#8a7446` | `#e0cf9f` |
| Error (`alta`, `inactive`) | `#f4e8ea` | `#9a5a62` | `#dfc0c6` |
| Info (`abierta`, roles, calendar`) | `#e7edf5` | `#5e81ac` | `#bfd0e2` |

### Alertas

| Tipo | Fondo | Texto | Borde |
|---|---|---|---|
| Success | `linear-gradient(180deg, #edf6ef 0%, #e8f1ea 100%)` | `#4f7b5a` | `#c0d6c4` |
| Warning | `linear-gradient(180deg, #faf6ea 0%, #f6efd9 100%)` | `#8a7446` | `#e4d5ad` |
| Error | `linear-gradient(180deg, #f9eef0 0%, #f3e6e9 100%)` | `#9a5a62` | `#dfc4c9` |

## 7) Acentos funcionales de calendario (no login, modo claro)

Estas capas siguen activas en vistas de calendario y conviven con el sistema base:

| Uso | Color exacto |
|---|---|
| CTA calendario principal | `#0060ac` |
| CTA calendario principal hover | `#005397` |
| Texto/acento activo calendario | `#005396` |
| Fondo hover suave calendario | `#dbeafe` |
| Evento global fondo | `#e8f4ff` |
| Evento global texto | `#0b4d82` / `#005396` |
| Evento personal fondo | `#edf8ef` |
| Evento personal texto | `#205236` / `#226242` |
| Foco/seleccion calendario | `rgba(0, 96, 172, 0.12)` |
| Today/seleccion overlays | `rgba(0, 96, 172, 0.08)`, `rgba(0, 96, 172, 0.05)`, `rgba(0, 96, 172, 0.2)` |

## 8) Paleta Tailwind extendida (referencia de marca)

Definida en `tailwind.config.js` y alineada con el diseno:

- `premium.ink`: `#142235`
- `premium.muted`: `#637388`
- `premium.line`: `#d4deea`
- `premium.panel`: `#ffffff`
- `premium.soft`: `#f4f7fb`
- `premium.brand`: `#275d8f`
- `premium.brandDark`: `#1f4b72`
- `premium.accent`: `#168a66`
- `premium.accentDark`: `#12684f`

---

Si quieres, en el siguiente paso puedo sacar esta misma paleta en formato de design tokens JSON (`docs/diseno/system_design.tokens.json`) para usarla directamente en frontend o Figma Tokens.
