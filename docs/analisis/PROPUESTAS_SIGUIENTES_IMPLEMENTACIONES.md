# Propuestas de siguientes implementaciones

Documento breve con las 10 lineas de trabajo mas naturales tras cerrar la gestion real de grupos en mensajeria.

## 1. Mensajes de sistema en mensajeria - Hecho

- Registrar eventos visibles dentro del historial del chat.
- Ejemplos: "Ana anadio a Luis", "Carlos salio del grupo", "Grupo cerrado por Marta", "Grupo reabierto".
- Aporta coherencia funcional y mejora mucho la demo.

## 2. Archivar conversacion por usuario - Hecho

- Permitir que cada usuario oculte una conversacion solo para si mismo.
- No debe afectar al resto de participantes.
- Es una mejora natural despues del cierre global de grupos.

## 3. Busqueda y filtros en mensajeria - Hecho

- Buscar por nombre de conversacion o participantes.
- Filtrar por no leidos, grupos y privados.
- Mejora el uso diario cuando crezca el numero de chats.

## 4. Moderacion mas fina en grupos - Hecho

- Soporte para administradores de grupo ademas de la persona creadora.
- Posibilidad de transferir la propiedad del grupo.
- Permite evolucionar el modulo hacia una gestion mas realista.

## 5. Confirmaciones y feedback mas ricos en mensajeria - Hecho

- Mejorar toasts, estados vacios y feedback de acciones.
- Valorar acciones reversibles o mensajes mas claros tras cambios sensibles.
- Redondea la UX del modulo.

## 6. Persistir preferencias del calendario en base de datos

- Guardar preferencias por usuario en BD en lugar de depender solo de sesion.
- Evita perder configuracion entre dispositivos o sesiones nuevas.
- Es el siguiente paso natural del calendario.

## 7. Filtros avanzados del calendario

- Filtrar por tipo de evento, categoria y ventanas rapidas como hoy, esta semana o proxima semana.
- Mejora la consulta operativa del calendario.
- Tiene valor funcional y tambien visual para demo.

## 8. Exportables academicos

- Exportacion a CSV y PDF.
- Posible boletin simple por alumno o por clase.
- Aporta mucho valor de presentacion para el TFG.

## 9. Trazabilidad y reglas mas finas en incidencias

- Historico de cambios.
- Responsable asignado.
- Permisos de negocio mas precisos para editar y cambiar estado.
- Refuerza coherencia operativa y control funcional.

## 10. Ampliar la cobertura de tests automatizados

- Extender pruebas a calendario, incidencias, academico y mas casos de mensajeria.
- Reducir riesgo de regresiones entre modulos ya maduros.
- Es una inversion clara en solidez del proyecto.
