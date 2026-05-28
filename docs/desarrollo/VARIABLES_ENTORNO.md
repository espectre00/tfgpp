# Variables De Entorno

## Núcleo

- `PORT`
- `NODE_ENV`
- `APP_NAME`
- `SESSION_SECRET`
- `DATABASE_URL`
- `DATABASE_DIRECT_URL`

## Sesiones Y Proxy

- `TRUST_PROXY`
  - `true` o `1` cuando la app va detrás de proxy HTTPS
- `SESSION_COOKIE_SECURE`
  - `auto`, `true`, `false`
- `SESSION_ROLLING`
- `SESSION_DATABASE_URL`
- `SESSION_DATABASE_POOL_MAX`
- `SESSION_TABLE`

## Base de datos

- `DATABASE_POOL_MAX`
- `DATABASE_SSL`

## Realtime

- `PUSHER_APP_ID`
- `PUSHER_KEY`
- `PUSHER_SECRET`
- `PUSHER_CLUSTER`

## Notas Operativas

- en `production`, `SESSION_SECRET` es obligatorio
- en `development`, si falta `SESSION_SECRET`, la app usa fallback inseguro y muestra warning
- si no hay variables de Pusher, la mensajería funciona sin realtime
