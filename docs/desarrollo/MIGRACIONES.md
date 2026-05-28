# Migraciones

## Fuente

Las migraciones SQL viven en `supabase/migrations/`.

## Regla

- cambios estructurales nuevos van a migraciones
- no se debe depender de DDL runtime en producción

## Excepciones Defensivas

Algunas piezas nuevas pueden tener compatibilidad defensiva en desarrollo local si falta una tabla recién introducida.

Eso solo existe para no romper bases locales antiguas mientras no haya una rutina automatizada de migraciones al arrancar.

En producción la expectativa es siempre: migraciones aplicadas antes del despliegue funcional.
