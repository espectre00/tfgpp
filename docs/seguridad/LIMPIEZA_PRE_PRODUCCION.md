# Limpieza Preproducción

Antes de producción o entrega final hay que hacer esto:

1. rotar secretos reales
2. dejar de versionar `.env`
3. dejar de versionar `data/` y sesiones locales
4. completar `.gitignore`
5. revisar si hace falta limpiar historial Git
6. revisar credenciales históricas del repositorio

## Contexto

Actualmente el repo privado puede seguir incluyendo `.env` y datos locales por comodidad entre varios PCs.

Eso está aceptado solo como medida temporal de desarrollo.
