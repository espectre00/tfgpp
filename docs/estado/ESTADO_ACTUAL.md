# Estado Actual

## Resumen

El proyecto es un backoffice escolar SSR en `Node.js + Express + EJS` con base principal en `Postgres` y soporte operativo de desarrollo entre varios PCs.

El estado actual prioriza estabilidad local, cierre de módulos ya existentes y seguridad compatible con localhost.

## Base Técnica Cerrada

- sesiones endurecidas para producción sin romper desarrollo
- `CSRF` activo en formularios y peticiones mutantes con sesión
- `CSP` inicial compatible con el frontend existente
- `healthcheck` disponible en `GET /health`
- `lint` básico con `ESLint`
- migración formal para `can_view_management_dashboard`

## Módulos Más Maduros

- autenticación y sesiones
- usuarios
- comunicados
- partes
- incidencias con historial y asignación
- calendario operativo básico con agenda y creación rápida
- mensajería operativa con búsqueda/filtros base y archivado
- configuración académica con wizard como flujo principal
- `Reg. Alumnos` con histórico administrativo trazable

## Novedades Funcionales Relevantes

### Registro de Alumnos

- histórico administrativo completo de:
  - alta inicial
  - baja
  - traslado
  - archivado
  - reactivación
- actor, fecha, curso/grupo anterior y nuevo, motivo y observaciones

### Configuración Académica

- wizard reforzado como flujo principal visible
- horarios, conflictos y checklist quedan fuera del wizard por diseño
- vista de cursos orientada a mantenimiento y edición, no a alta manual como camino principal

### Incidencias

- prioridad `urgente`
- SLA inicial por prioridad
- antigüedad
- última actualización
- detección visual de incidencias vencidas, atascadas y sin responsable
- filtros operativos ampliados

### Calendario

- agenda unificada personal/global
- persistencia de preferencias
- creación rápida con permisos por rol
- validación básica de conflictos en franjas incompatibles

### Académico

- estado actual útil para trabajo docente diario
- pendiente de cierre final del flujo avanzado de evaluación, reapertura, recuperaciones y observaciones si no está ya completado en la rama actual de trabajo

## Limitaciones Aceptadas Temporalmente

- el repo privado puede seguir incluyendo `.env` y datos locales por comodidad entre PCs
- no se ha limpiado historial Git
- `npm audit` mantiene 2 vulnerabilidades altas indirectas por `bcrypt -> @mapbox/node-pre-gyp -> tar`
- el `lint` actual es deliberadamente básico y tolera warnings heredados

## Validación Operativa Recomendada

```bash
npm test
npm run lint
npm run css:build
curl http://localhost:3000/health
```
