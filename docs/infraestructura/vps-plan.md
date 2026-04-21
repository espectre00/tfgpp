# Plan de despliegue en VPS

## Resumen

La aplicacion no se despliega como una build frontend estatica. Es una app SSR con Node.js + Express + EJS y la unica build necesaria es la compilacion de Tailwind CSS.

Puntos clave detectados en el proyecto actual:

- El runtime usa Postgres, no SQLite.
- Las sesiones tambien se guardan en Postgres.
- `npm run seed` no sirve como rutina de produccion porque borra todos los datos y reinicia tablas.
- Antes de poner la app detras de `Nginx + HTTPS`, conviene ajustar `trust proxy` para no romper la cookie segura de sesion en produccion.

## Arquitectura recomendada

- VPS Linux para ejecutar la app Node.js.
- Supabase Postgres como base de datos de produccion.
- `systemd` para mantener el proceso levantado.
- `Nginx` como reverse proxy.
- `Let's Encrypt` para HTTPS.
- Git como mecanismo principal para desplegar updates.

## Fase 1. Preparacion previa

1. Tener lista una VPS Ubuntu o Debian.
2. Tener un dominio o subdominio, por ejemplo `panel.tudominio.com`.
3. Tener el repo en un remoto privado.
4. Tener listas las credenciales de produccion de Supabase.
5. Generar una `SESSION_SECRET` larga y aleatoria.

## Fase 2. Preparar la base de datos de produccion

1. Confirmar la base de datos de produccion en Supabase.
2. Aplicar estas migraciones del repo:
   - `supabase/migrations/20260416133000_initial_schema.sql`
   - `supabase/migrations/20260416150000_session_store.sql`
3. Verificar que existe la tabla `public.user_sessions`.
4. No ejecutar `npm run seed` en produccion real.

## Fase 3. Crear el primer usuario administrador

Opciones:

1. Demo o preproduccion:
   - usar `npm run seed` una sola vez sobre una base vacia
   - cambiar credenciales despues
2. Produccion real:
   - aplicar migraciones
   - crear manualmente el primer admin sin usar seed

Nota: ahora mismo el repo no trae un script especifico para crear el primer admin sin sembrar datos demo.

## Fase 4. Preparar la VPS

1. Crear un usuario de despliegue. Mejor no usar `root` para la app.
2. Instalar:
   - `git`
   - `nodejs` 18 o superior
   - `npm`
   - `nginx`
3. Configurar firewall para permitir solo:
   - `22`
   - `80`
   - `443`
4. No exponer el puerto `3000` a Internet.

## Fase 5. Subir el codigo a la VPS

1. Entrar por Bitvise SSH.
2. Clonar el repo en una ruta fija, por ejemplo `/var/www/tfgpp`.
3. Usar SFTP de Bitvise solo para tareas puntuales.
4. Para despliegues normales, usar Git y no copiar archivos a mano.

## Fase 6. Configurar variables de entorno

Crear el `.env` de produccion con estas variables minimas:

```env
NODE_ENV=production
PORT=3000
APP_NAME=Panel Interno del Centro
SESSION_SECRET=pon_aqui_un_secreto_largo_y_aleatorio
DATABASE_URL=postgresql://...
DATABASE_SSL=true
```

Opcionales:

- `DATABASE_POOL_MAX`
- `SESSION_DATABASE_URL`
- `SESSION_DATABASE_POOL_MAX`
- `SESSION_TABLE=user_sessions`

## Fase 7. Instalar dependencias y compilar assets

En la VPS, dentro del proyecto:

```bash
npm ci
npm run css:build
```

Nota:

- No conviene usar `npm ci --omit=dev` mientras la build del CSS dependa de `tailwindcss` en `devDependencies`.

## Fase 8. Levantar la app con systemd

Recomendacion: usar `systemd` en vez de `pm2`.

Motivos:

- el repo no trae configuracion PM2
- `systemd` es estable y simple para una VPS
- arranca solo tras reinicio del servidor

El servicio debe:

- arrancar en boot
- ejecutarse en la carpeta del proyecto
- cargar el `.env`
- lanzar `npm start`

## Fase 9. Configurar Nginx

Configurar Nginx para:

1. Escuchar en `80` y `443`.
2. Redirigir HTTP a HTTPS.
3. Hacer proxy a `http://127.0.0.1:3000`.
4. Pasar cabeceras:
   - `Host`
   - `X-Forwarded-For`
   - `X-Forwarded-Proto`

## Fase 10. Activar HTTPS

1. Apuntar el dominio a la IP de la VPS.
2. Instalar `certbot`.
3. Emitir el certificado Let's Encrypt.
4. Verificar la renovacion automatica.

## Fase 11. Validacion del primer deploy

Checklist:

1. La web responde por dominio.
2. El login funciona.
3. Las sesiones persisten correctamente.
4. El CSS carga bien.
5. `/login` y `/dashboard` responden como toca.
6. No hay errores graves en logs de `systemd`.
7. No hay errores graves en logs de `nginx`.

## Flujo recomendado para updates

### Estrategia de ramas

- `main` para produccion.
- ramas de trabajo para cambios nuevos.
- merge a `main` solo cuando el cambio este probado.
- la VPS sigue siempre `main`.

### Update normal sin cambios de base de datos

Flujo:

1. Desarrollar en local.
2. Probar en local.
3. Hacer `git add`, `git commit` y `git push`.
4. Entrar por Bitvise a la VPS.
5. Ejecutar:

```bash
git pull
npm ci
npm run css:build
sudo systemctl restart tfgpp
```

6. Revisar logs y abrir la web.

### Update con cambios de base de datos

Orden correcto:

1. Crear la nueva migracion SQL.
2. Aplicar la migracion en produccion.
3. Desplegar el nuevo codigo.
4. Reiniciar el servicio.
5. Validar funcionalmente.

Nunca hacer esto en produccion:

- usar `npm run seed`
- cambiar tablas a mano sin trazabilidad
- desplegar codigo que espera columnas nuevas antes de aplicar la migracion

## Plan de rollback

Debes tener siempre preparado:

1. El ultimo commit estable en `main`.
2. El procedimiento para volver al commit anterior en la VPS.
3. Backup o capacidad de restauracion de la base de datos.

Importante:

- si una migracion es destructiva, volver solo el codigo no basta
- el rollback de datos debe estar pensado antes del despliegue

## Mejoras recomendadas despues del primer deploy

1. Anadir un script de despliegue, por ejemplo `deploy.sh`, que haga:
   - `git pull`
   - `npm ci`
   - `npm run css:build`
   - reinicio del servicio
2. Anadir un endpoint de `healthcheck`.
3. Separar en el futuro build y runtime para endurecer produccion.
4. Crear un script seguro para bootstrap del primer admin sin usar seed.

## Recomendacion operativa final

Para este proyecto, el camino mas simple y mantenible es:

1. Mantener Supabase como base de datos.
2. Ejecutar la app en la VPS con `Node + systemd + Nginx + Let's Encrypt`.
3. Hacer los despliegues por `git pull`.
4. Gestionar cambios de esquema con migraciones versionadas.
5. Corregir antes del despliegue el ajuste de `trust proxy` para evitar problemas de sesion en produccion.
