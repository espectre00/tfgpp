# Configuracion Academica - UX Implementacion Ejecutable

## Objetivo del documento

Traducir el rediseño UX de `config-academica` a un plan directamente implementable sobre la base actual del proyecto.

Este documento define:

1. wireframes funcionales por pantalla
2. componentes reutilizables a crear
3. backlog por archivo EJS actual
4. anchors concretos para el onboarding interactivo
5. orden de implementacion para reducir riesgo

Complementa, no sustituye, a:

- `docs/CONFIGURACION_ACADEMICA_UX_REDISENO_FLUJO.md`

---

## Alcance del primer refactor UX

El primer refactor no debe tocar reglas de negocio principales.

Se centra en:

- reorganizar layout y jerarquia visual
- introducir continuidad entre pasos
- reducir scroll y mezclar menos tareas por pantalla
- preparar el terreno para el onboarding

No se incluye en esta primera iteracion:

- nueva logica de base de datos
- cambio profundo de validadores
- cambio de modelo de permisos
- automatizaciones de horario nuevas

---

## Resultado UX esperado

Al terminar este refactor, un admin deberia poder:

1. crear un curso en borrador
2. seguir un paso a paso visible
3. entender rapidamente que falta en cada fase
4. continuar al siguiente modulo sin volver a la home para orientarse
5. iniciar un onboarding guiado sobre una interfaz ya ordenada

---

## Wireframes funcionales

Los wireframes de abajo son funcionales, no visuales. Definen orden y jerarquia de bloques.

## Shell comun de la seccion

Aplicable a todas las vistas de `config-academica`.

```text
+-----------------------------------------------------------------------------------+
| Configuracion academica                                                           |
| Curso activo: 2026/2027 | Estado: draft | 3/8 completados | [Reanudar guia]      |
| [1 Curso] [2 Estructura] [3 Asignaturas] [4 Docencia] [5 Matriculas] ...         |
+-----------------------------------------------------------------------------------+
| Hero / titulo de la vista                                                        |
| Mensaje de objetivo del paso                                                     |
+-----------------------------------------------------------------------------------+
| Contenido especifico de la vista                                                 |
+-----------------------------------------------------------------------------------+
| [Guardar y continuar] [Guardar y seguir aqui] [Volver al resumen]                |
+-----------------------------------------------------------------------------------+
```

Elementos obligatorios del shell:

- curso activo persistente
- stepper completo
- identificacion del paso actual
- CTA a onboarding
- CTA de continuidad

---

## 1. Wireframe `Curso`

```text
+-----------------------------------------------------------------------------------+
| Paso 1 de 8 · Curso                                                              |
| Crea el curso base sobre el que se configurara toda la estructura academica.     |
+------------------------------------+----------------------------------------------+
| Alta de curso                       | Que ocurrira despues                        |
| Nombre                              | 1. Crear estructura                         |
| Fecha inicio                        | 2. Ofertar asignaturas                      |
| Fecha fin                           | 3. Asignar docencia                         |
| Basado en curso anterior            | 4. Preparar horarios                        |
| [Crear curso y continuar]           |                                              |
+------------------------------------+----------------------------------------------+
| Cursos existentes                                                           [v] |
| Tabla compacta o cards resumidas                                               |
+-----------------------------------------------------------------------------------+
```

Orden visual obligatorio:

1. alta
2. explicacion de continuidad
3. listado de cursos existentes

No mostrar en primera linea:

- acciones destructivas
- estados finales de publicacion/cierre

---

## 2. Wireframe `Estructura`

```text
+-----------------------------------------------------------------------------------+
| Paso 2 de 8 · Estructura                                                        |
| Define etapas, niveles y grupos del curso.                                      |
+-----------------------------------------------------------------------------------+
| [Etapas] [Niveles] [Grupos]                                                     |
+------------------------------------+----------------------------------------------+
| Formulario del subpaso activo       | Resumen jerarquico                          |
| Campos                              | Etapa A                                     |
| [Guardar]                           |   Nivel 1                                   |
|                                     |     Grupo A                                 |
|                                     |     Grupo B                                 |
|                                     |   Nivel 2                                   |
|                                     | Etapa B                                     |
+------------------------------------+----------------------------------------------+
| Estado del paso: completado/parcial/bloqueado                                   |
+-----------------------------------------------------------------------------------+
| [Continuar con asignaturas]                                                     |
+-----------------------------------------------------------------------------------+
```

Comportamiento recomendado:

- `Niveles` bloqueado hasta tener al menos una etapa
- `Grupos` bloqueado hasta tener al menos un nivel
- el resumen debe ser siempre visible mientras se edita

---

## 3. Wireframe `Asignaturas`

```text
+-----------------------------------------------------------------------------------+
| Paso 3 de 8 · Asignaturas                                                       |
| Da de alta el catalogo y decide la oferta del curso por nivel.                  |
+-----------------------------------------------------------------------------------+
| [Catalogo] [Oferta por nivel]                                                   |
+------------------------------------+----------------------------------------------+
| Catalogo / selector de nivel        | Resumen contextual                          |
| Formulario o listado operativo      | 1 ESO: 8 ofertadas                          |
| [Guardar]                           | 2 ESO: 9 ofertadas                          |
|                                     | Optativas: 3                                |
+------------------------------------+----------------------------------------------+
| Tabla detalle bajo demanda                                                     |
+-----------------------------------------------------------------------------------+
| [Continuar con docencia]                                                        |
+-----------------------------------------------------------------------------------+
```

Comportamiento recomendado:

- si el usuario esta en `Oferta`, debe elegir primero un nivel
- el resumen debe agruparse por nivel, no mostrar una tabla global desde el inicio

---

## 4. Wireframe `Docencia`

```text
+-----------------------------------------------------------------------------------+
| Paso 4 de 8 · Docencia                                                          |
| Conecta grupos, asignaturas, profesorado y tutorias.                            |
+-----------------------------------------------------------------------------------+
| [Grupo-asignatura] [Asignaciones] [Tutorias]                                    |
+------------------------------------+----------------------------------------------+
| Panel operativo del subpaso         | Resumen del subpaso                         |
| Selectores + formulario             | Cobertura docente                           |
| [Guardar]                           | Grupos con tutor                            |
|                                     | Pendientes                                  |
+------------------------------------+----------------------------------------------+
| Detalle completo bajo acordeon                                                 |
+-----------------------------------------------------------------------------------+
| [Continuar con matriculas]                                                      |
+-----------------------------------------------------------------------------------+
```

Comportamiento recomendado:

- no mostrar las 3 tablas largas a la vez
- el resumen debe priorizar pendientes reales
- el detalle completo debe ir colapsado

---

## 5. Wireframe `Matriculas`

```text
+-----------------------------------------------------------------------------------+
| Paso 5 de 8 · Matriculas                                                        |
| Registra el alumnado base por grupo.                                            |
+-----------------------------------------------------------------------------------+
| Grupo: [1 ESO A v]   Buscar alumno: [...................]                       |
+------------------------------------+----------------------------------------------+
| Alta de matricula                   | Resumen del grupo                           |
| Alumno                              | Alumnos activos: 28                         |
| Estado                              | Bajas: 1                                    |
| Fecha inicio                        | Traslados: 0                                |
| [Registrar]                         |                                              |
+------------------------------------+----------------------------------------------+
| Tabla de matriculas del grupo                                                  |
+-----------------------------------------------------------------------------------+
| [Continuar con horarios]                                                        |
+-----------------------------------------------------------------------------------+
```

Comportamiento recomendado:

- sin grupo seleccionado, mostrar resumenes por grupo
- con grupo seleccionado, mostrar detalle operativo del grupo

---

## 6. Wireframe `Horarios`

```text
+-----------------------------------------------------------------------------------+
| Paso 6 de 8 · Horarios                                                          |
| Configura franjas, dias, aulas y sesiones.                                      |
+-----------------------------------------------------------------------------------+
| [Franjas] [Dias lectivos] [Aulas] [Sesiones]                                    |
+------------------------------------+----------------------------------------------+
| Panel operativo del subpaso         | Resumen del subpaso                         |
| Formulario / selector semanal       | Franjas: 8                                  |
| / filtro por grupo                  | Dias lectivos: 5                            |
| [Guardar]                           | Sesiones: 142                               |
+------------------------------------+----------------------------------------------+
| Tabla o grilla del detalle                                                     |
+-----------------------------------------------------------------------------------+
| [Recalcular conflictos]                                                         |
+-----------------------------------------------------------------------------------+
```

Comportamiento recomendado:

- `Sesiones` debe ser el ultimo subpaso
- si faltan prerequisitos, mostrar mensaje explicito y CTA al subpaso faltante
- `Dias lectivos` debe usar una representacion semanal, no solo tabla

---

## 7. Wireframe `Conflictos`

```text
+-----------------------------------------------------------------------------------+
| Paso 7 de 8 · Conflictos                                                        |
| Resuelve bloqueos antes de publicar el curso.                                   |
+-----------------------------------------------------------------------------------+
| Total: 12 | Bloqueantes abiertos: 3 | Resueltos: 6                               |
| [Recalcular ahora]                                                             |
+-----------------------------------------------------------------------------------+
| Filtros                                                                       |
+-----------------------------------------------------------------------------------+
| Lista de conflictos                                                            |
| Tipo | Severidad | Estado | Contexto | Detalle | [Ir al origen] [Guardar]       |
+-----------------------------------------------------------------------------------+
| [Continuar a checklist]                                                         |
+-----------------------------------------------------------------------------------+
```

Comportamiento recomendado:

- cada conflicto debe tener salida contextual al lugar donde se corrige

---

## 8. Wireframe `Checklist`

```text
+-----------------------------------------------------------------------------------+
| Paso 8 de 8 · Checklist                                                         |
| Valida el curso antes de publicar o cerrar.                                     |
+-----------------------------------------------------------------------------------+
| Estado global: warning | Bloqueantes abiertos: 0 | Estado curso: draft           |
+-----------------------------------------------------------------------------------+
| Bloques del checklist                                                           |
| Estructura  [ok]       [Ir al paso]                                              |
| Docencia    [warning]  [Ir al paso]                                              |
| Horario     [ok]       [Ir al paso]                                              |
| Conflictos  [ok]       [Ir al paso]                                              |
+-----------------------------------------------------------------------------------+
| [Recalcular checklist] [Publicar curso] [Cerrar curso]                          |
+-----------------------------------------------------------------------------------+
| Historial de transiciones                                                       |
+-----------------------------------------------------------------------------------+
```

Comportamiento recomendado:

- cada checkpoint debe ser navegable
- el usuario debe ver por que no puede publicar

---

## Componentes reutilizables a crear

## 1. `academic-config-flow-header`

Responsabilidad:

- curso activo
- estado del curso
- progreso
- CTA de onboarding

Entradas esperadas:

- `selectedCourse`
- `currentStepKey`
- `stepStatuses`
- `completedStepsCount`
- `totalSteps`

Debe vivir como partial reutilizable.

---

## 2. `academic-config-stepper`

Responsabilidad:

- mostrar los 8 pasos del flujo
- marcar actual, completado y bloqueado

Entradas esperadas:

- array de pasos
- paso actual
- estado por paso

---

## 3. `academic-config-step-summary`

Responsabilidad:

- resumen corto del paso actual
- contadores principales
- pendientes visibles

Uso:

- estructura
- asignaturas
- docencia
- horarios

---

## 4. `academic-config-next-action`

Responsabilidad:

- CTA unica de continuidad
- fallback a paso previo o resumen

Entradas esperadas:

- `nextUrl`
- `nextLabel`
- `secondaryUrl`
- `secondaryLabel`

---

## 5. `academic-config-empty-prerequisite`

Responsabilidad:

- explicar por que un subpaso esta bloqueado
- ofrecer CTA al modulo faltante

Casos claros:

- sin etapas
- sin niveles
- sin ofertas
- sin grupo-asignaturas
- sin asignaciones docentes
- sin franjas o dias lectivos

---

## 6. `academic-config-detail-toggle`

Responsabilidad:

- ocultar tablas largas bajo `Ver detalle`
- mantener foco inicial en accion y resumen

Uso:

- docencia
- horarios
- matriculas
- auditoria si se quisiera unificar criterio

---

## 7. `academic-config-onboarding-overlay`

Responsabilidad:

- spotlight
- card de explicacion
- navegacion `anterior / siguiente / salir`
- persistencia de progreso local

Se recomienda desacoplarlo del JS general en un archivo propio.

---

## Backlog por archivo actual

La idea es transformar primero las vistas existentes y solo despues decidir si se parten en mas templates.

## 1. `src/views/academic-config/home-index.ejs`

Objetivo del cambio:

- dejar de ser una simple matriz de accesos
- convertirse en dashboard del flujo

Cambios concretos:

1. añadir `flow-header`
2. reemplazar cards iguales por cards de pasos con estado
3. mostrar `siguiente paso recomendado`
4. mostrar progreso global del curso activo
5. añadir boton `Iniciar/Reanudar onboarding`

Prioridad:

- alta

---

## 2. `src/views/academic-config/years-index.ejs`

Objetivo del cambio:

- convertirla en paso 1 claro del proceso

Cambios concretos:

1. añadir `flow-header`
2. ocultar o mover el selector de `status` fuera del alta inicial
3. añadir bloque `Que ocurrira despues`
4. añadir CTA `Crear curso y continuar a estructura`
5. reducir protagonismo de la tabla completa de cursos

Prioridad:

- alta

---

## 3. `src/views/academic-config/structure-index.ejs`

Objetivo del cambio:

- separar mentalmente etapas, niveles y grupos

Cambios concretos:

1. añadir `flow-header`
2. introducir tabs o subnavegacion interna
3. sustituir tabla final por resumen jerarquico visible
4. mostrar bloqueos de subpaso si faltan dependencias
5. añadir CTA `Continuar con asignaturas`

Prioridad:

- alta

---

## 4. `src/views/academic-config/subjects-index.ejs`

Objetivo del cambio:

- separar `Catalogo` de `Oferta por nivel`

Cambios concretos:

1. añadir `flow-header`
2. introducir tabs internas
3. en `Oferta`, forzar contexto de nivel antes de operar
4. resumir oferta por nivel arriba
5. mover tabla completa debajo de `Ver detalle`
6. añadir CTA `Continuar con docencia`

Prioridad:

- media-alta

---

## 5. `src/views/academic-config/teaching-index.ejs`

Objetivo del cambio:

- romper la pantalla con mayor carga cognitiva

Cambios concretos:

1. añadir `flow-header`
2. dividir en `Grupo-asignatura`, `Asignaciones`, `Tutorias`
3. mostrar solo un panel operativo a la vez
4. transformar tablas de resumen en bloques colapsables
5. mostrar pendientes del paso arriba
6. añadir CTA `Continuar con matriculas`

Prioridad:

- muy alta

---

## 6. `src/views/academic-config/enrollments-index.ejs`

Objetivo del cambio:

- mantener pantalla simple pero mas orientada por grupo

Cambios concretos:

1. añadir `flow-header`
2. introducir selector de grupo como contexto principal
3. mostrar resumen por grupo si no hay grupo activo
4. mantener tabla de detalle cuando haya grupo seleccionado
5. añadir CTA `Continuar con horarios`

Prioridad:

- media

---

## 7. `src/views/academic-config/timetable-index.ejs`

Objetivo del cambio:

- dividir la pantalla mas extensa del modulo

Cambios concretos:

1. añadir `flow-header`
2. dividir en `Franjas`, `Dias lectivos`, `Aulas`, `Sesiones`
3. convertir `Dias lectivos` a selector semanal
4. hacer `Sesiones` dependiente de prerequisitos visibles
5. colapsar tablas largas de resumen
6. añadir CTA `Recalcular conflictos`

Prioridad:

- muy alta

---

## 8. `src/views/academic-config/conflicts-index.ejs`

Objetivo del cambio:

- hacer la resolucion mas operativa

Cambios concretos:

1. añadir `flow-header`
2. destacar el numero de bloqueantes abiertos
3. añadir accion `Ir al origen` por conflicto
4. mantener filtros, pero secundarios al resumen
5. añadir CTA `Continuar a checklist`

Prioridad:

- media

---

## 9. `src/views/academic-config/checklist-index.ejs`

Objetivo del cambio:

- convertirla en cierre accionable del proceso

Cambios concretos:

1. añadir `flow-header`
2. convertir cada checkpoint en bloque navegable
3. explicar claramente por que no se puede publicar
4. mantener acciones de publicar y cerrar como foco final
5. mantener historial debajo, no como bloque prioritario

Prioridad:

- media-alta

---

## 10. `src/views/academic-config/audit-index.ejs`

Objetivo del cambio:

- mantenerlo como soporte, no como parte del flujo principal

Cambios concretos:

1. añadir `flow-header`
2. marcar visualmente que es una vista de soporte
3. no meterla en el stepper principal como paso obligatorio

Prioridad:

- baja

---

## Backlog tecnico transversal

## A. Nuevos partials propuestos

- `src/views/partials/academic-config-flow-header.ejs`
- `src/views/partials/academic-config-stepper.ejs`
- `src/views/partials/academic-config-step-summary.ejs`
- `src/views/partials/academic-config-next-action.ejs`
- `src/views/partials/academic-config-empty-prerequisite.ejs`
- `src/views/partials/academic-config-detail-toggle.ejs`
- `src/views/partials/academic-config-onboarding.ejs`

## B. Nuevos datos de vista recomendados

En las vistas del modulo conviene inyectar:

- `flowSteps`
- `currentStepKey`
- `stepStatuses`
- `nextStep`
- `previousStep`
- `selectedCourse`
- `onboardingEnabled`

## C. JS recomendado

Separar de `src/public/js/app.js` la logica del onboarding y de toggles grandes del modulo.

Archivos recomendados:

- `src/public/js/academic-config-flow.js`
- `src/public/js/academic-config-onboarding.js`

## D. CSS recomendado

Mantener estilo global existente, pero encapsular clases del modulo.

Bloques recomendados:

- header de flujo
- stepper
- estados de paso
- summary cards del modulo
- overlay de onboarding

---

## Anchors propuestos para onboarding

Los anchors deben ser estables y no depender de clases visuales. Recomendacion: `data-onboarding="..."`.

## Paso 0. Home del flujo

- `data-onboarding="config-home-stepper"`
- `data-onboarding="config-home-course-status"`
- `data-onboarding="config-home-next-step"`
- `data-onboarding="config-home-start-tour"`

## Paso 1. Curso

- `data-onboarding="course-form"`
- `data-onboarding="course-name"`
- `data-onboarding="course-dates"`
- `data-onboarding="course-based-on"`
- `data-onboarding="course-submit-continue"`

## Paso 2. Estructura

- `data-onboarding="structure-tabs"`
- `data-onboarding="structure-stage-form"`
- `data-onboarding="structure-level-form"`
- `data-onboarding="structure-group-form"`
- `data-onboarding="structure-tree"`
- `data-onboarding="structure-next-step"`

## Paso 3. Asignaturas

- `data-onboarding="subjects-tabs"`
- `data-onboarding="subjects-catalog-form"`
- `data-onboarding="subjects-level-filter"`
- `data-onboarding="subjects-offering-panel"`
- `data-onboarding="subjects-summary"`
- `data-onboarding="subjects-next-step"`

## Paso 4. Docencia

- `data-onboarding="teaching-tabs"`
- `data-onboarding="teaching-group-subject-form"`
- `data-onboarding="teaching-assignment-form"`
- `data-onboarding="teaching-tutorship-form"`
- `data-onboarding="teaching-summary"`
- `data-onboarding="teaching-next-step"`

## Paso 5. Matriculas

- `data-onboarding="enrollments-group-filter"`
- `data-onboarding="enrollments-form"`
- `data-onboarding="enrollments-summary"`
- `data-onboarding="enrollments-next-step"`

## Paso 6. Horarios

- `data-onboarding="timetable-tabs"`
- `data-onboarding="timetable-slot-form"`
- `data-onboarding="timetable-school-week"`
- `data-onboarding="timetable-classroom-form"`
- `data-onboarding="timetable-session-form"`
- `data-onboarding="timetable-summary"`
- `data-onboarding="timetable-next-step"`

## Paso 7. Conflictos

- `data-onboarding="conflicts-stats"`
- `data-onboarding="conflicts-recalculate"`
- `data-onboarding="conflicts-table"`
- `data-onboarding="conflicts-next-step"`

## Paso 8. Checklist

- `data-onboarding="checklist-global-status"`
- `data-onboarding="checklist-blocks"`
- `data-onboarding="checklist-publish"`
- `data-onboarding="checklist-close"`

---

## Secuencia recomendada del onboarding

El onboarding no debe enseñar toda la pantalla. Debe enseñar la accion clave de cada paso.

Secuencia recomendada:

1. explicar el flujo completo desde home
2. explicar como crear el curso
3. explicar la logica jerarquica de estructura
4. explicar la diferencia entre catalogo y oferta
5. explicar como unir grupo, asignatura y docente
6. explicar matricula base
7. explicar prerequisitos del horario
8. explicar resolucion de conflictos
9. explicar checklist y publicacion

Reglas UX del onboarding:

- maximo 3 a 5 steps por pantalla
- siempre ofrecer `Salir`
- persistir `completado`, `omitido` o `en progreso`
- si el usuario cambia de curso, reiniciar el contexto del tour para ese curso

---

## Orden de implementacion recomendado

## Iteracion 1

Objetivo:

- continuidad visual basica

Entregables:

1. `flow-header`
2. `stepper`
3. CTA de siguiente paso
4. home convertida en dashboard de progreso

## Iteracion 2

Objetivo:

- reducir densidad del flujo medio

Entregables:

1. refactor de `teaching-index.ejs`
2. refactor de `timetable-index.ejs`
3. toggle de detalle para tablas largas

## Iteracion 3

Objetivo:

- mejorar comprension de datos maestros

Entregables:

1. refactor de `subjects-index.ejs`
2. refactor de `structure-index.ejs`
3. refinado de `years-index.ejs`

## Iteracion 4

Objetivo:

- montar onboarding interactivo sobre la nueva arquitectura

Entregables:

1. overlay del onboarding
2. anchors por vista
3. persistencia local
4. boton `Iniciar/Reanudar guia`

---

## Criterio de exito

Este refactor UX se considerara bien resuelto si:

1. el admin entiende en menos tiempo que paso viene despues
2. `Docencia` y `Horarios` dejan de sentirse como pantallas gigantes y ambiguas
3. el checklist final se percibe como cierre natural del flujo
4. el onboarding puede apoyarse en anchors y bloques claros, no en un layout caotico

---

## Siguiente paso recomendado tras este documento

La siguiente tarea practica recomendada es:

1. implementar primero `flow-header` y `stepper`
2. despues dividir `Docencia`
3. despues dividir `Horarios`

Ese orden da el mayor retorno UX con el menor riesgo tecnico inicial.
