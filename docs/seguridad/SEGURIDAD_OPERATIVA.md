# Seguridad Operativa

## Medidas Actuales

- sesiones en Postgres
- `CSRF` en rutas mutantes autenticadas
- `Helmet` con `CSP` compatible
- cookies `httpOnly`
- control de acceso por sesión y rol

## CSP

La CSP actual es intencionalmente compatible.

Todavía permite temporalmente:

- `unsafe-inline` en scripts
- `unsafe-inline` en estilos
- conexiones necesarias para Pusher

## Mejoras Futuras

- mover scripts inline a JS externo
- quitar gradualmente `unsafe-inline`
- revisar validación de uploads más allá de `mimetype`
- rate limiting de login en producción
