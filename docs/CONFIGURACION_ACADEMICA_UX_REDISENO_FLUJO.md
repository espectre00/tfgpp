# Rediseño UX del Flujo de Configuracion Academica

## Objetivo

Redefinir `config-academica` como un flujo guiado de creacion de curso, no como un conjunto de modulos aislados.

El objetivo del rediseño es que un administrador pueda crear un curso escolar completo desde cero con menos carga cognitiva, menos scroll y menos dependencia de conocimiento previo del sistema.

Este documento no cambia logica de negocio. Reorganiza la experiencia de uso sobre la base funcional ya existente.

---

## Problemas UX detectados en el estado actual

1. La home funciona como panel de accesos, pero no como proceso guiado.
2. El usuario debe reconstruir mentalmente el orden correcto de configuracion.
3. El selector de curso se repite en casi todas las vistas, rompiendo continuidad.
4. `Docencia` y `Horarios` concentran demasiadas tareas en una sola pantalla.
5. Las tablas resumen aparecen demasiado pronto y ocupan mucho espacio visual.
6. Algunas dependencias se resuelven tarde, via error de validacion, en vez de quedar claras antes de actuar.
7. El flujo natural `crear -> configurar -> validar -> publicar` no esta suficientemente explicitado.

---

## Principios de rediseño

1. La unidad principal debe ser el `curso en construccion`.
2. Cada pantalla debe responder a una sola pregunta operativa.
3. Primero accion principal, despues resumen, despues detalle.
4. Las dependencias entre pasos deben verse antes de fallar.
5. Las tablas completas deben ser secundarias, no el foco inicial.
6. El usuario no debe re-seleccionar el curso en cada paso.
7. El sistema debe invitar a continuar con el siguiente paso recomendado.

---

## Flujo objetivo

Orden canonico propuesto:

1. Curso
2. Estructura
3. Asignaturas
4. Docencia
5. Matriculas
6. Horarios
7. Conflictos
8. Checklist

Estado visible por paso:

- `Pendiente`
- `En progreso`
- `Completo`
- `Bloqueado`

Elementos persistentes en toda la seccion:

- `Curso activo`
- `Stepper` de 8 pasos
- progreso global
- CTA `Reanudar guia` o `Continuar`

---

## Arquitectura UX propuesta

### Cabecera persistente de seccion

Bloques fijos arriba de todas las vistas de `config-academica`:

- nombre del curso activo
- estado del curso: `draft`, `in_review`, `published`, `closed`
- stepper de pasos
- progreso: `X de 8 completados`
- accion secundaria: `Volver al resumen`
- accion terciaria: `Iniciar/Reanudar onboarding`

Comportamiento esperado:

- el curso se selecciona una vez y se conserva en toda la experiencia
- cambiar de curso es una accion explicita desde cabecera, no desde cada vista

---

## Mapa de rutas propuesto

Nota: es una propuesta de arquitectura UX. No obliga a cambiar backend de inmediato. Puede implementarse primero sobre rutas existentes y dividir despues si conviene.

### Ruta raiz de proceso

- `/admin/config-academica`

Funcion:

- resumen del curso activo
- estado del flujo
- accesos a los 8 pasos

### Paso 1. Curso

- `/admin/config-academica/curso`

### Paso 2. Estructura

- `/admin/config-academica/estructura`
- `/admin/config-academica/estructura/etapas`
- `/admin/config-academica/estructura/niveles`
- `/admin/config-academica/estructura/grupos`

### Paso 3. Asignaturas

- `/admin/config-academica/asignaturas`
- `/admin/config-academica/asignaturas/catalogo`
- `/admin/config-academica/asignaturas/oferta`

### Paso 4. Docencia

- `/admin/config-academica/docencia`
- `/admin/config-academica/docencia/grupo-asignatura`
- `/admin/config-academica/docencia/asignaciones`
- `/admin/config-academica/docencia/tutorias`

### Paso 5. Matriculas

- `/admin/config-academica/matriculas`

### Paso 6. Horarios

- `/admin/config-academica/horarios`
- `/admin/config-academica/horarios/franjas`
- `/admin/config-academica/horarios/dias`
- `/admin/config-academica/horarios/aulas`
- `/admin/config-academica/horarios/sesiones`

### Paso 7. Conflictos

- `/admin/config-academica/conflictos`

### Paso 8. Checklist

- `/admin/config-academica/checklist`

### Soporte

- `/admin/config-academica/auditoria`

---

## Bloques exactos por vista

## 1. Vista `Curso`

Ruta:

- `/admin/config-academica/curso`

Objetivo:

- crear o seleccionar el curso base de trabajo

Bloques recomendados:

1. Hero corto
2. tarjeta `Paso 1 de 8`
3. formulario minimo de alta:
   - nombre
   - fecha inicio
   - fecha fin
   - basado en curso anterior
4. bloque `Que ocurrira despues`
5. listado compacto de cursos existentes

Decisiones UX:

- no mostrar `published` ni `closed` en el alta
- el curso nuevo debe nacer en `draft`
- el cambio de estado vive solo en `Checklist`

CTA principal:

- `Crear curso y continuar a estructura`

Resumen recomendado:

- tabla reducida o cards compactas
- no priorizar acciones destructivas en primera vista

---

## 2. Vista `Estructura`

Ruta principal:

- `/admin/config-academica/estructura`

Subpasos internos:

1. `Etapas`
2. `Niveles`
3. `Grupos`

Objetivo:

- construir la base organizativa del curso

Layout recomendado:

- columna izquierda: formulario del subpaso activo
- columna derecha: resumen jerarquico del resultado

### 2.1 Etapas

Bloques:

1. explicacion corta del subpaso
2. formulario crear etapa
3. lista compacta de etapas creadas

### 2.2 Niveles

Bloques:

1. selector de etapa o contexto visible
2. formulario crear nivel
3. lista compacta de niveles agrupados por etapa

Regla UX:

- no abrir este subpaso si no existen etapas

### 2.3 Grupos

Bloques:

1. selector de nivel
2. formulario crear grupo
3. resumen agrupado por etapa > nivel > grupos

Regla UX:

- no abrir este subpaso si no existen niveles

Resumen recomendado:

- arbol jerarquico en lugar de tabla plana grande

CTA principal:

- `Continuar con asignaturas`

---

## 3. Vista `Asignaturas`

Ruta principal:

- `/admin/config-academica/asignaturas`

Subpasos internos:

1. `Catalogo`
2. `Oferta por nivel`

Objetivo:

- dar de alta materias maestras y decidir cuales se imparten en cada nivel

### 3.1 Catalogo

Bloques:

1. formulario crear asignatura
2. buscador
3. listado de catalogo

### 3.2 Oferta por nivel

Bloques:

1. selector de nivel
2. listado de asignaturas ofertables
3. accion `Ofertar`
4. panel lateral o bloque de configuracion:
   - horas objetivo
   - obligatoria / optativa
5. resumen por nivel

Regla UX principal (opcion recomendada):

- `Oferta por nivel` actua como plantilla
- al registrar oferta, el sistema crea automaticamente las combinaciones `grupo-asignatura` para todos los grupos del nivel que aun no la tengan
- `Docencia > Grupo-asignatura` queda para excepciones, no como carga manual repetitiva

Mejora UX recomendada:

- primero elegir nivel
- despues trabajar sobre asignaturas de ese nivel
- evitar formulario largo generico desde el primer render

CTA principal:

- `Continuar con docencia`

---

## 4. Vista `Docencia`

Ruta principal:

- `/admin/config-academica/docencia`

Subpasos internos:

1. `Grupo-asignatura`
2. `Asignaciones docentes`
3. `Tutorias`

Objetivo:

- conectar la estructura academica con la operativa docente real

### 4.1 Grupo-asignatura

Bloques:

1. resumen de combinaciones heredadas desde `Oferta por nivel`
2. filtros por grupo y nivel
3. formulario o accion rapida solo para excepciones
4. resumen de cobertura del grupo

Mejora UX:

- mostrar solo asignaturas ofertadas para el nivel del grupo
- evitar registro manual masivo: primero heredar, luego ajustar excepciones

### 4.2 Asignaciones docentes

Bloques:

1. selector de combinacion grupo-asignatura
2. selector de docente
3. selector de rol
4. resumen de cobertura docente

### 4.3 Tutorias

Bloques:

1. selector de grupo
2. selector de tutor
3. fechas de vigencia
4. resumen de tutorias por grupo

Reglas UX:

- no abrir `Asignaciones docentes` sin grupo-asignaturas
- no abrir `Tutorias` sin grupos

CTA principal:

- `Continuar con matriculas`

Resumen recomendado:

- cards o tablas reducidas por subpaso
- tabla completa solo bajo `Ver detalle`

---

## 5. Vista `Matriculas`

Ruta:

- `/admin/config-academica/matriculas`

Objetivo:

- registrar el alumnado base por grupo

Bloques:

1. contador global de matriculas y alumnos
2. selector rapido de grupo
3. buscador de alumno
4. formulario de alta de matricula
5. resumen del grupo seleccionado

Mejora UX:

- si no hay grupo seleccionado, mostrar tarjetas resumen por grupo
- si hay grupo seleccionado, mostrar detalle de alumnos matriculados

CTA principal:

- `Continuar con horarios`

Nota de producto:

- este paso puede marcarse como obligatorio o recomendado segun el alcance final del TFG

---

## 6. Vista `Horarios`

Ruta principal:

- `/admin/config-academica/horarios`

Subpasos internos:

1. `Franjas`
2. `Dias lectivos`
3. `Aulas`
4. `Sesiones`

Objetivo:

- pasar de la estructura academica a la planificacion horaria operativa

### 6.1 Franjas

Bloques:

1. formulario crear franja
2. listado de franjas

### 6.2 Dias lectivos

Bloques:

1. selector semanal visual L-M-X-J-V-S-D
2. estado lectivo / no lectivo
3. resumen de dias activos

Mejora UX:

- mejor visual semanal que tabla larga con formularios simples

### 6.3 Aulas

Bloques:

1. formulario crear aula
2. filtros de busqueda
3. listado de aulas

### 6.4 Sesiones

Bloques:

1. filtros previos:
   - grupo
   - dia
   - franja
2. formulario crear sesion
3. vista resumen por grupo o por dia

Reglas UX:

- no abrir `Sesiones` si faltan franjas
- no abrir `Sesiones` si faltan dias lectivos
- no abrir `Sesiones` si faltan grupo-asignaturas
- explicar claramente si falta asignacion docente para sesiones lectivas

CTA principal:

- `Recalcular conflictos`

---

## 7. Vista `Conflictos`

Ruta:

- `/admin/config-academica/conflictos`

Objetivo:

- resolver bloqueos antes de publicar

Bloques:

1. resumen superior:
   - total
   - bloqueantes abiertos
   - resueltos
2. filtros
3. CTA `Recalcular ahora`
4. listado de conflictos
5. acciones contextuales para correccion

Mejora UX:

- cada conflicto debe enlazar al lugar donde se arregla
- evitar que el usuario quede encerrado solo en la tabla de conflictos

CTA principal:

- `Continuar a checklist`

---

## 8. Vista `Checklist`

Ruta:

- `/admin/config-academica/checklist`

Objetivo:

- validar cierre del proceso y ejecutar publicacion o cierre del curso

Bloques:

1. estado global del curso
2. bloqueantes abiertos
3. pasos completados / pendientes
4. acciones finales:
   - recalcular checklist
   - publicar curso
   - cerrar curso
5. historial de transiciones

Mejora UX:

- cada item del checklist debe ser clicable y llevar al modulo correspondiente
- explicar por que no se puede publicar, no solo deshabilitar el boton

CTA principal:

- `Publicar curso`

---

## Tabla de reutilizacion de vistas actuales

## Vistas que pueden mantenerse como base

- `src/views/academic-config/home-index.ejs`
  - reutilizable como dashboard del flujo
- `src/views/academic-config/years-index.ejs`
  - reutilizable como base de `Curso`
- `src/views/academic-config/structure-index.ejs`
  - reutilizable como base de `Estructura`
- `src/views/academic-config/subjects-index.ejs`
  - reutilizable como base de `Asignaturas`
- `src/views/academic-config/teaching-index.ejs`
  - reutilizable como base de `Docencia`
- `src/views/academic-config/enrollments-index.ejs`
  - reutilizable como base de `Matriculas`
- `src/views/academic-config/timetable-index.ejs`
  - reutilizable como base de `Horarios`
- `src/views/academic-config/conflicts-index.ejs`
  - reutilizable como base de `Conflictos`
- `src/views/academic-config/checklist-index.ejs`
  - reutilizable como base de `Checklist`
- `src/views/academic-config/audit-index.ejs`
  - reutilizable como soporte

## Vistas que requieren mayor particion UX

- `teaching-index.ejs`
  - dividir en 3 subpasos o tabs
- `timetable-index.ejs`
  - dividir en 4 subpasos o tabs
- `subjects-index.ejs`
  - separar mentalmente catalogo y oferta
- `structure-index.ejs`
  - reemplazar tabla final por resumen jerarquico

## Vistas que requieren menor intervencion inicial

- `enrollments-index.ejs`
- `conflicts-index.ejs`
- `checklist-index.ejs`
- `audit-index.ejs`

---

## Orden recomendado de division para minimizar trabajo

## Fase 1. Reorganizacion visible sin romper rutas actuales

Objetivo:

- mejorar claridad sin partir backend ni controladores

Cambios UX:

1. cabecera persistente de curso activo + stepper
2. CTA de siguiente paso en todas las vistas
3. ocultar o colapsar tablas resumen grandes
4. cambiar `home-index` a dashboard de progreso

Trabajo tecnico esperado:

- bajo a medio

## Fase 2. Partir `Docencia`

Objetivo:

- reducir la pantalla con mayor densidad funcional

Cambios UX:

1. tabs o subrutas para `grupo-asignatura`, `asignaciones`, `tutorias`
2. resumen por bloque
3. mensajes de prerequisito

Trabajo tecnico esperado:

- medio

## Fase 3. Partir `Horarios`

Objetivo:

- reducir scroll y separar preparacion del horario de alta de sesiones

Cambios UX:

1. tabs o subrutas para `franjas`, `dias`, `aulas`, `sesiones`
2. selector semanal visual para dias lectivos
3. vista de sesiones filtrable por grupo

Trabajo tecnico esperado:

- medio-alto

## Fase 4. Separar `Asignaturas`

Objetivo:

- clarificar diferencia entre alta de catalogo y oferta anual

Cambios UX:

1. tab `Catalogo`
2. tab `Oferta por nivel`
3. resumen por nivel

Trabajo tecnico esperado:

- medio

## Fase 5. Refinar `Estructura`

Objetivo:

- mejorar la comprension del arbol academico

Cambios UX:

1. resumen jerarquico
2. validacion visual de dependencias
3. detalle por etapa y nivel

Trabajo tecnico esperado:

- medio

---

## Reutilizacion de logica ya implementada

La logica actual ya aporta base suficiente para el rediseño UX:

- validaciones por dependencias y pertenencia al curso
- checklist final por bloques
- deteccion de conflictos
- estados de curso
- auditoria

Y debe aprovechar una regla operativa adicional para reducir carga:

- propagacion automatica `Oferta por nivel` -> `Grupo-asignatura` para grupos del mismo nivel

Por tanto, el rediseño debe apoyarse primero en:

1. reordenar interfaz
2. explicitar dependencias
3. simplificar el orden de acciones

Antes de cambiar modelos o reglas de negocio.

---

## Decision recomendada para implementacion

Si hay que priorizar impacto UX con el menor coste posible, el orden recomendado es:

1. Stepper global + curso activo persistente
2. Division de `Docencia`
3. Division de `Horarios`
4. Separacion de `Asignaturas`
5. Onboarding interactivo encima del nuevo flujo

Razon:

- `Docencia` y `Horarios` son hoy las pantallas con mas densidad, mas scroll y mas mezcla de tareas.
- Un onboarding sobre esas pantallas tal como estan ayudaria, pero seguiria apoyandose en una arquitectura poco clara.
- El mayor retorno de intuicion viene de partir primero la interfaz y guiar despues.

---

## Siguiente entregable recomendado

El siguiente documento o paso de trabajo deberia concretar:

1. wireframe funcional por cada una de las 8 vistas
2. componentes reutilizables de UI para stepper, resumen y CTA de continuidad
3. plan de implementacion incremental sobre archivos EJS actuales
4. puntos exactos donde anclar el onboarding interactivo
