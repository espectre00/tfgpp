# Progreso de Implementación de Reg. Alumnos

## Contexto

Se ha completado la separación real de `Reg. Alumnos` como módulo propio para el trabajo diario de Secretaría y Admin.

La decisión funcional cerrada es:

- `Admin` tiene acceso completo
- `Profesor` tiene acceso a `Académico`, pero no a `Config. académica`
- `Secretaría` tiene acceso a `Reg. Alumnos`, pero no a `Académico` ni a `Config. académica`

## Progreso completado

### 1. Nuevo rol `secretaria`

Se ha añadido soporte base para el rol `secretaria` en:

- configuración de roles
- helpers de vista
- servicios de usuario
- estadísticas de usuarios
- seed de base de datos
- migración de `users.role`

### 2. Permisos por roles

Estado actual:

- `Académico` queda limitado a `admin` y `profesor`
- `Config. académica` sigue siendo solo `admin`
- `Reg. Alumnos` queda visible para `admin` y `secretaria`

### 3. Separación de `Reg. Alumnos` como módulo propio

Ruta principal:

- `/reg-alumnos`

El módulo ya no depende del flujo visible de `Config. académica` para el trabajo diario.

### 4. Alta real de alumno desde `Reg. Alumnos`

La tabla `students` se amplió con:

- `birth_date`
- `document_id`
- `contact_phone`
- `contact_email`
- `notes`

Estado actual:

- ya existe alta de alumno nuevo con asignación inicial
- el alta inicial queda forzada como `activa`
- las bajas y los traslados se registran después desde la ficha individual
- se valida documento duplicado
- se puede asignar directamente curso, grupo y fecha de inicio

### 5. Ficha individual, edición e histórico

Estado actual:

- existe ficha individual del alumno
- existe edición de ficha
- existe histórico académico visible
- el histórico de la ficha se presenta en formato más legible por movimientos
- existe registro de alta, baja y traslado desde la propia ficha

### 6. Archivado lógico de ficha

La tabla `students` se amplió con:

- `is_archived`
- `archived_at`
- `archived_by`

Estado actual:

- el borrado visible ha sido sustituido por archivado lógico
- no se puede archivar una ficha con matricula activa
- antes de archivar debe existir baja o traslado
- la ficha archivada queda en modo solo lectura
- la edición queda bloqueada hasta reactivación
- los movimientos académicos quedan bloqueados hasta reactivación
- `admin` y `secretaria` pueden reactivar la ficha
- reactivar no crea matrícula automáticamente

## Estado funcional actual de Reg. Alumnos

El modulo ya permite:

- crear un alumno nuevo
- guardar su ficha basica
- asignarlo a un curso escolar
- asignarlo a una clase o grupo
- consultar su ficha individual
- editar la ficha cuando esta operativa
- registrar baja o traslado
- archivar la ficha
- reactivar la ficha
- filtrar entre fichas `operativas`, `archivadas` o `todas`
- distinguir mejor en listado las fichas operativas, archivadas y con movimientos recientes

## Decisiones técnicas ya tomadas

1. `Clase` en negocio equivale al `grupo` configurado previamente en `Config. académica`.
2. La UI visible de `Matrículas` deja de ser el punto principal de trabajo; la lógica de matriculación sigue viva por debajo.
3. `Reg. Alumnos` reutiliza la lógica existente de matriculación para no romper sincronización con `Académico`.
4. `Secretaría` trabaja sobre grupos ya creados; no crea estructura académica.
5. El archivado sustituye al borrado visible en `Reg. Alumnos`.
6. El alta inicial de ficha y los movimientos posteriores se separan en la UI y en validacion de servidor.

## Riesgos o puntos abiertos

1. Sigue existiendo código heredado de matrículas en `academic-config.controller.js` y en `academic-config/enrollments-index.ejs`, aunque ya no forme parte del flujo diario.
2. Queda limpieza semántica pendiente en documentación y algunos textos técnicos donde todavía aparece `matriculas` como etiqueta principal en vez de `ficha` o `movimiento académico`.
3. Conviene revisar el encaje final con `Académico` para confirmar que la visibilidad de fichas archivadas no induzca confusión funcional.

## Siguiente bloque recomendado

### Objetivo inmediato

Rematar coherencia funcional y documental de `Reg. Alumnos` tras el cierre del archivado.

### Siguiente fase propuesta

1. Limpiar textos visibles y documentación para hablar de `ficha`, `movimiento`, `baja`, `traslado` y `archivado` donde proceda.
2. Revisar si el flujo heredado de `Matrículas` en `Config. académica` debe quedar oculto de forma definitiva o reducirse a soporte interno.
3. Verificar manualmente con datos reales el flujo completo de baja, traslado, archivado y reactivación.
4. Documentar el comportamiento final esperado para demo, defensa y mantenimiento.

## Resumen corto

`Reg. Alumnos` ya está cerrado como módulo operativo base:

- módulo propio por rol
- alta y asignación inicial
- ficha individual
- edición
- histórico
- baja y traslado
- archivado lógico
- reactivación
- filtro de archivadas

Lo que queda ahora es pulido de lenguaje, limpieza de legado y verificación manual fina.
