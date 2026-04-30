# Mejoras Recomendadas del Sistema

## Objetivo

Este documento resume las mejoras más valiosas para seguir evolucionando el sistema desde su estado actual, priorizando impacto real de producto, calidad operativa y solidez técnica.

## Diagnóstico Rápido

La aplicación ya cubre bien los pilares principales del backoffice:

- autenticación y sesiones
- dashboard operativo
- usuarios
- incidencias
- comunicados
- mensajería interna con realtime
- calendario unificado
- workspace académico docente
- configuración académica
- `Reg. Alumnos`

La siguiente fase no debería centrarse tanto en abrir módulos nuevos, sino en cerrar mejor los existentes, pulir la UX diaria y reforzar la calidad general.

## Prioridad 1: Impacto Alto

### 1. Cerrar `Reg. Alumnos` como módulo realmente operativo

Foco:

- limpieza semántica final entre `ficha`, `movimiento`, `baja`, `traslado` y `archivado`
- validación manual fina del flujo completo `alta -> baja/traslado -> archivado -> reactivación`
- cierre del encaje final con `Académico`
- decidir el destino definitivo del flujo heredado de `Matrículas` en `Config. académica`

Valor:

- convierte el módulo en una herramienta real para Secretaría
- reduce ambigüedad entre alumno, matrícula y movimiento académico

### 2. Convertir `Config. académica` en mantenimiento real

Foco:

- CRUD completo y cómodo de etapas, niveles, grupos, asignaturas, docencia, franjas, aulas y sesiones
- mejores confirmaciones antes de borrar
- más visibilidad de dependencias y efectos colaterales
- acciones masivas donde tenga sentido

Valor:

- evita tener que corregir datos desde base de datos
- mejora mucho la viabilidad real del módulo

### 3. Completar el cierre funcional del módulo Académico

Foco:

- cierre de evaluación
- exportes adicionales fuera de asistencia si realmente aportan valor operativo
- recuperaciones
- observaciones docentes

Valor:

- acerca el módulo a una solución académica realmente utilizable
- sube mucho el valor del proyecto para demo y defensa

### 4. Evolucionar incidencias a flujo operativo maduro

Foco:

- responsable asignado
- SLA o control de antigüedad
- filtros más útiles por estado y responsable
- trazabilidad de cambios más visible
- detección de incidencias atascadas

Valor:

- mejora coordinación interna
- convierte incidencias en un módulo de trabajo, no solo de registro

## Prioridad 2: Valor Diario Muy Alto

### 5. Mejorar el calendario para uso intensivo

Foco:

- reglas de recurrencia
- filtros avanzados
- vistas por profesor, grupo y aula
- detección de conflictos
- import/export tipo `ICS`
- mejoras de accesibilidad y rendimiento por rango

### 6. Llevar mensajería a un nivel más de trabajo real

Foco:

- mensajes fijados
- menciones
- adjuntos
- mejor búsqueda dentro de conversación
- gestión más fina de participantes y permisos
- bandeja con estados más útiles

### 7. Crear un centro de notificaciones transversal

Foco:

- unificar avisos de incidencias, comunicados, agenda, académico y mensajería
- separar notificaciones pendientes, leídas e importantes

Valor:

- mejora mucho la sensación de producto integrado

### 8. Incorporar búsqueda global del sistema

Foco:

- usuarios
- alumnos
- grupos
- incidencias
- comunicados
- conversaciones
- eventos

Valor:

- mejora enorme en productividad dentro del backoffice

## Prioridad 3: Perfección De UX

### 9. Pulir patrones transversales de interfaz

Foco:

- feedback de guardado más claro
- confirmaciones homogéneas
- estados vacíos mejores
- filtros persistentes
- volver al contexto exacto tras editar
- acciones reversibles cuando proceda

### 10. Mejorar responsive y accesibilidad real

Foco:

- navegación completa por teclado
- focus states consistentes
- contraste y legibilidad
- tablas y formularios densos en ancho estrecho
- soporte más cuidado para lectores de pantalla

## Prioridad 4: Solidez Técnica

### 11. Ampliar la cobertura automatizada

Foco:

- más integración por módulo
- más pruebas de permisos
- tests de regresión sobre rutas críticas
- validación visual automatizada en el futuro

### 12. Consolidar la matriz de permisos por rol

Foco:

- definir mejor qué puede hacer `admin`, `profesor` y `secretaria` en cada módulo
- reducir lógica dispersa o ambigua

### 13. Trazabilidad transversal de acciones sensibles

Foco:

- quién creó
- quién editó
- quién archivó
- quién reactivó
- quién eliminó
- cuándo ocurrió

### 14. Seguir consolidando el frontend

Foco:

- reducir duplicidades visuales entre módulos CRUD
- reforzar la capa compartida de tablas, formularios, headers, badges y acciones
- seguir saneando CSS legacy y documentación visual

## Orden Recomendado de Ejecución

1. `Reg. Alumnos` completo.
2. `Config. académica` como módulo de mantenimiento real.
3. Cierre avanzado de Académico.
4. Calendario con conflictos, recurrencia y filtros mejores.
5. Notificaciones y búsqueda global.
6. Tests, permisos y trazabilidad transversal.

## Conclusión

La mejora más inteligente ahora no es abrir otro gran módulo, sino convertir lo ya construido en un sistema más completo, más fiable y más cómodo para uso diario real.
