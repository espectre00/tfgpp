# Progreso de Implementacion de Reg. Alumnos

## Contexto

Se ha completado la separacion real de `Reg. Alumnos` como modulo propio para el trabajo diario de Secretaria y Admin.

La decision funcional cerrada es:

- `Admin` tiene acceso completo
- `Profesor` tiene acceso a `Academico`, pero no a `Config. academica`
- `Secretaria` tiene acceso a `Reg. Alumnos`, pero no a `Academico` ni a `Config. academica`

## Progreso completado

### 1. Nuevo rol `secretaria`

Se ha anadido soporte base para el rol `secretaria` en:

- configuracion de roles
- helpers de vista
- servicios de usuario
- estadisticas de usuarios
- seed de base de datos
- migracion de `users.role`

### 2. Permisos por roles

Estado actual:

- `Academico` queda limitado a `admin` y `profesor`
- `Config. academica` sigue siendo solo `admin`
- `Reg. Alumnos` queda visible para `admin` y `secretaria`

### 3. Separacion de `Reg. Alumnos` como modulo propio

Ruta principal:

- `/reg-alumnos`

El modulo ya no depende del flujo visible de `Config. academica` para el trabajo diario.

### 4. Alta real de alumno desde `Reg. Alumnos`

La tabla `students` se amplio con:

- `birth_date`
- `document_id`
- `contact_phone`
- `contact_email`
- `notes`

Estado actual:

- ya existe alta de alumno nuevo con asignacion inicial
- el alta inicial queda forzada como `activa`
- las bajas y los traslados se registran despues desde la ficha individual
- se valida documento duplicado
- se puede asignar directamente curso, grupo y fecha de inicio

### 5. Ficha individual, edicion e historico

Estado actual:

- existe ficha individual del alumno
- existe edicion de ficha
- existe historico academico visible
- el historico de la ficha se presenta en formato mas legible por movimientos
- existe registro de alta, baja y traslado desde la propia ficha

### 6. Archivado logico de ficha

La tabla `students` se amplio con:

- `is_archived`
- `archived_at`
- `archived_by`

Estado actual:

- el borrado visible ha sido sustituido por archivado logico
- no se puede archivar una ficha con matricula activa
- antes de archivar debe existir baja o traslado
- la ficha archivada queda en modo solo lectura
- la edicion queda bloqueada hasta reactivacion
- los movimientos academicos quedan bloqueados hasta reactivacion
- `admin` y `secretaria` pueden reactivar la ficha
- reactivar no crea matricula automaticamente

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

## Decisiones tecnicas ya tomadas

1. `Clase` en negocio equivale al `grupo` configurado previamente en `Config. academica`.
2. La UI visible de `Matriculas` deja de ser el punto principal de trabajo; la logica de matriculacion sigue viva por debajo.
3. `Reg. Alumnos` reutiliza la logica existente de matriculacion para no romper sincronizacion con `Academico`.
4. `Secretaria` trabaja sobre grupos ya creados; no crea estructura academica.
5. El archivado sustituye al borrado visible en `Reg. Alumnos`.
6. El alta inicial de ficha y los movimientos posteriores se separan en la UI y en validacion de servidor.

## Riesgos o puntos abiertos

1. Sigue existiendo codigo heredado de matriculas en `academic-config.controller.js` y en `academic-config/enrollments-index.ejs`, aunque ya no forme parte del flujo diario.
2. Queda limpieza semantica pendiente en documentacion y algunos textos tecnicos donde todavia aparece `matriculas` como etiqueta principal en vez de `ficha` o `movimiento academico`.
3. Conviene revisar el encaje final con `Academico` para confirmar que la visibilidad de fichas archivadas no induzca confusion funcional.

## Siguiente bloque recomendado

### Objetivo inmediato

Rematar coherencia funcional y documental de `Reg. Alumnos` tras el cierre del archivado.

### Siguiente fase propuesta

1. Limpiar textos visibles y documentacion para hablar de `ficha`, `movimiento`, `baja`, `traslado` y `archivado` donde proceda.
2. Revisar si el flujo heredado de `Matriculas` en `Config. academica` debe quedar oculto de forma definitiva o reducirse a soporte interno.
3. Verificar manualmente con datos reales el flujo completo de baja, traslado, archivado y reactivacion.
4. Documentar el comportamiento final esperado para demo, defensa y mantenimiento.

## Resumen corto

`Reg. Alumnos` ya esta cerrado como modulo operativo base:

- modulo propio por rol
- alta y asignacion inicial
- ficha individual
- edicion
- historico
- baja y traslado
- archivado logico
- reactivacion
- filtro de archivadas

Lo que queda ahora es pulido de lenguaje, limpieza de legado y verificacion manual fina.
