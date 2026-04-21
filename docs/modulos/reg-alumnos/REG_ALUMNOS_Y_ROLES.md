# Plan de Reg. Alumnos y Roles

## Objetivo

Definir el nuevo reparto de permisos y mover el alta y asignacion de alumnado fuera de `Config. academica` hacia un modulo propio llamado `Reg. Alumnos`.

## Decisiones cerradas

1. Se crea un tercer rol de usuario: `secretaria`.
2. `Profesor` no tiene acceso a `Config. academica`.
3. `Secretaria` no tiene acceso a `Academico` ni a `Config. academica`.
4. `Admin` mantiene acceso completo.
5. La seccion `Matriculas` deja de formar parte del flujo visible de `Config. academica`.
6. El alta y asignacion del alumnado se hace desde `Reg. Alumnos`.
7. Cuando negocio habla de `clase`, en este proyecto equivale al `grupo` ya configurado, por ejemplo `1 ESO - A`.

## Matriz de permisos

| Seccion | Admin | Profesor | Secretaria |
|---|---|---|---|
| Dashboard | Si | Si | Si |
| Incidencias | Si | Si | Si |
| Comunicados | Si | Si | Si |
| Calendario | Si | Si | Si |
| Mensajes | Si | Si | Si |
| Academico | Si | Si | No |
| Config. academica | Si | No | No |
| Reg. Alumnos | Si | No | Si |
| Usuarios | Si | No | No |

## Responsabilidad de cada modulo

### Config. academica

Se queda como modulo de preparacion del curso.

Incluye:

- cursos escolares
- estructura academica
- niveles
- grupos
- asignaturas
- docencia
- tutorias
- horarios
- conflictos
- checklist
- auditoria

No incluye ya:

- alta de alumnos
- matriculacion manual desde el flujo de creacion del curso
- bajas o traslados de alumnado

### Reg. Alumnos

Se convierte en el modulo operativo para Secretaria y Admin.

Incluye:

- listado de alumnos
- alta de alumno
- edicion de ficha
- asignacion a curso escolar
- asignacion a clase o grupo
- cambio de grupo
- baja
- traslado
- archivado y reactivacion de ficha
- historico de movimientos

## Flujo funcional deseado

### Flujo de Admin

1. Crear el curso escolar.
2. Configurar etapas, niveles y grupos.
3. Configurar asignaturas, docencia y horarios.
4. Dejar preparados los grupos que usara Secretaria.

### Flujo de Secretaria

1. Entrar en `Reg. Alumnos`.
2. Crear un nuevo alumno o localizar uno existente.
3. Completar o editar su ficha.
4. Seleccionar el curso escolar.
5. Seleccionar la clase o grupo ya creado, por ejemplo `1 ESO - A`.
6. Guardar el alta.
7. Registrar despues, si hace falta, traslado o baja.

## Pantallas MVP de Reg. Alumnos

### 1. Listado de alumnos

Debe permitir:

- buscar por nombre, apellidos o documento
- filtrar por curso escolar
- filtrar por estado
- ver grupo actual
- entrar a la ficha

### 2. Nuevo alumno

Formulario para crear la ficha del alumno y su asignacion inicial.

### 3. Editar alumno

Permite actualizar la ficha personal sin tocar historico salvo acciones explicitas de cambio de estado.

### 4. Ficha de alumno

Debe mostrar:

- datos personales
- curso y grupo actual
- estado actual
- historico de movimientos

### 5. Cambio de grupo o traslado

Accion guiada para mover al alumno entre grupos o registrar salida del centro.

## Campos minimos recomendados para la ficha del alumno

- nombre
- apellidos
- fecha de nacimiento
- documento
- telefono de contacto
- email de contacto
- observaciones

Campos de asignacion academica:

- curso escolar
- clase o grupo
- fecha de alta
- estado de matricula

## Reglas de negocio

1. Un alumno solo puede tener una matricula activa por curso escolar.
2. El grupo asignado debe existir previamente en `Config. academica`.
3. Secretaria no crea grupos; solo selecciona grupos existentes.
4. Si un alumno cambia de grupo, el movimiento debe quedar registrado en historico.
5. Si un alumno causa baja o traslado, no se debe borrar su ficha.
6. `Reg. Alumnos` es el unico punto visible para gestionar altas y movimientos de alumnado.
7. No se puede archivar una ficha si el alumno mantiene matricula activa en ese curso.
8. La ficha archivada queda en modo solo lectura hasta reactivacion.

## Criterio tecnico importante

La UI de `Matriculas` debe desaparecer de `Config. academica`, pero la base de datos y la logica de matriculacion no deben desaparecer.

Motivo:

- la asignacion de alumnado ya se apoya en el modelo de matriculas
- el modulo `Academico` sincroniza alumnado docente a partir de matriculas activas

Por tanto, el cambio correcto es:

- mover la gestion funcional de matriculas a `Reg. Alumnos`
- no romper la logica existente de matriculas por debajo

## Impacto tecnico esperado

### 1. Roles y permisos

- ampliar `users.role` para aceptar `secretaria`
- actualizar seed y gestion de usuarios
- introducir middleware por roles, no solo `requireAdmin`

### 2. Navegacion

- mostrar `Config. academica` solo a `admin`
- mostrar `Academico` a `admin` y `profesor`
- mostrar `Reg. Alumnos` a `admin` y `secretaria`
- actualizar etiquetas visuales para soportar tres roles

### 3. Config. academica

- quitar tarjeta de `Matriculas` del home del modulo
- quitar el paso `Matriculas` del flujo visible y del onboarding
- eliminar acceso directo a `/admin/config-academica/matriculas` como parte del flujo normal

### 4. Reg. Alumnos

- crear rutas, controlador, servicio y vistas propias
- reutilizar la logica actual de matriculas en un servicio compartido o movido a un contexto mas neutro
- conectar selector de grupos con los grupos activos creados en configuracion academica

### 5. Modelo de alumnos

El modelo actual de `students` es demasiado corto para Secretaria, porque solo guarda nombre y apellidos.

Habra que ampliarlo para soportar la ficha real del alumno.

## Orden recomendado de implementacion

1. Añadir rol `secretaria` en base de datos, seed, servicios, validadores y vistas.
2. Crear middleware por roles y cerrar accesos por ruta.
3. Ajustar sidebar, topbar, dashboard y gestion de usuarios para tres roles.
4. Quitar `Matriculas` del home y del flujo visible de `Config. academica`.
5. Crear el modulo `Reg. Alumnos` con listado, alta y edicion.
6. Reutilizar la logica de matriculas para asignar curso y grupo desde `Reg. Alumnos`.
7. Añadir acciones de baja, traslado e historico.
8. Verificar que `Academico` sigue recibiendo correctamente el alumnado sincronizado.

## Resultado esperado

`Config. academica` prepara la estructura del curso.

`Reg. Alumnos` gestiona a las personas alumnas y su asignacion a grupos como `1 ESO - A`.

Con esto:

- Admin configura y supervisa todo
- Profesor trabaja solo en `Academico`
- Secretaria trabaja solo en `Reg. Alumnos`
