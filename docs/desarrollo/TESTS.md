# Tests

## Estado

La suite principal es de integración HTTP real sobre la base configurada en `.env`.

## Comandos

```bash
npm test
npm run test:integration
npm run smoke:postgres
npm run lint
```

## Reglas Importantes

- no ejecutar contra producción
- los tests pueden crear, editar y borrar datos
- cualquier test nuevo debe limpiar todo lo que cree
- usar helpers comunes de `tests/helpers/integration-helpers.js`
- los clientes de test reutilizan cookies y token CSRF para no saltarse la seguridad real

## Notas Prácticas

- algunos tests crean contexto mínimo temporal si la base no trae suficientes datos sembrados
- esto evita depender ciegamente del estado histórico del seed
