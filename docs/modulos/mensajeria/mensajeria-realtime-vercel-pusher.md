# Mensajeria realtime en Vercel (Pusher)

## Objetivo

Convertir el modulo de mensajeria en una experiencia en tiempo real sin recargar pagina, compatible con despliegue en Vercel (entorno serverless y multi-instancia).

## Cambios implementados

- Realtime con Pusher para notificaciones `message:new`.
- Popup interno global en toda la web cuando llega un mensaje nuevo.
- Actualizacion del hilo de la conversacion en tiempo real.
- Envio propio de mensajes por AJAX/fetch sin recargar pagina.
- Compatibilidad con comportamiento previo como fallback.

## Flujo tecnico

1. El usuario envia un mensaje desde `/mensajeria/:id`.
2. Frontend intercepta submit y hace `fetch` con `Accept: application/json`.
3. Backend valida, guarda el mensaje y responde JSON.
4. Backend publica evento realtime a los destinatarios por Pusher.
5. Destinatarios conectados reciben evento:
   - ven popup interno en cualquier pagina,
   - si tienen abierta esa conversacion, el mensaje se inserta en el hilo al instante.

## Archivos tocados

- Backend
  - `src/services/realtime.service.js`
  - `src/controllers/realtime.controller.js`
  - `src/routes/realtime.routes.js`
  - `src/routes/index.routes.js`
  - `src/middleware/auth.middleware.js`
  - `src/middleware/locals.middleware.js`
  - `src/models/chat.model.js`
  - `src/services/chat.service.js`
  - `src/controllers/chat.controller.js`
- Frontend
  - `src/views/layouts/main.ejs`
  - `src/views/messages/index.ejs`
  - `src/public/js/app.js`
  - `src/public/css/styles.css`
- Config
  - `.env.example`
  - `package.json`

## Variables de entorno (Vercel)

Configurar en Project Settings -> Environment Variables:

- `PUSHER_APP_ID`
- `PUSHER_KEY`
- `PUSHER_SECRET`
- `PUSHER_CLUSTER`

Sin estas variables, la app sigue funcionando, pero sin realtime.

## Endpoint de autenticacion realtime

- `POST /realtime/auth`
- Protegido por `requireAuthApi` (retorna JSON `401` si no hay sesion)
- Autoriza solo el canal privado del propio usuario: `private-user-<userId>`

## Eventos realtime

- Nombre de evento: `message:new`
- Payload:

```json
{
  "message": {
    "id": 123,
    "conversationId": 45,
    "content": "Texto del mensaje",
    "createdAt": "2026-04-17T10:34:00.000Z",
    "senderId": 7,
    "senderName": "Maria Lopez",
    "senderProfilePhotoUrl": "/perfil/foto/7/v/1713340000000"
  }
}
```

## UX implementada

- **Popup interno global**
  - aparece en cualquier seccion autenticada,
  - muestra remitente y preview,
  - incluye enlace directo al chat.
- **Chat sin recarga**
  - enter envia mensaje (shift+enter mantiene salto de linea),
  - se inserta la burbuja propia al confirmar respuesta JSON,
  - se mantiene el autogrow del textarea,
  - si falla AJAX se hace fallback a submit tradicional.

## Pruebas manuales recomendadas

1. Abrir dos usuarios en navegadores distintos.
2. Usuario A envia mensaje a B en chat privado.
3. Verificar en B:
   - popup instantaneo en `/dashboard` o cualquier otra ruta,
   - al abrir chat, mensaje presente,
   - en chat abierto, insercion en vivo sin recarga.
4. Verificar en A:
   - el mensaje aparece al instante sin refrescar,
   - validaciones de mensaje vacio muestran error inline.

## Notas operativas

- La implementacion evita estado en memoria del servidor, por eso es compatible con Vercel.
- Se evita romper flujos existentes: HTML sigue soportado ademas de JSON en envio de mensajes.
