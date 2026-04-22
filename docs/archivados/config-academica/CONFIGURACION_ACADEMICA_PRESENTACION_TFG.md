# Configuracion Academica - Version Presentacion TFG

## 1. Problema que resuelve

El centro necesita preparar cada curso escolar sin errores de estructura, docencia ni horario.
Sin un modulo de configuracion academica:

- se duplican tareas manuales
- aparecen solapes de profesores, grupos y aulas
- se publican cursos incompletos
- el resto de modulos (asistencia, calificaciones, calendario) heredan incoherencias

## 2. Objetivo del modulo

Disenar y ejecutar un flujo de configuracion de curso completo que permita:

1. Crear la estructura academica del curso.
2. Asignar materias y docentes a cada grupo.
3. Construir horarios operativos.
4. Detectar conflictos automaticamente.
5. Publicar el curso solo si esta coherente.

## 3. Enfoque de solucion

Se implementa un panel admin por fases con validacion de negocio:

- `draft`: configuracion en progreso
- `published`: curso activado y utilizable
- `closed`: curso bloqueado para cambios estructurales

Base tecnica compatible con el proyecto:

- Node.js + Express
- PostgreSQL
- Vistas EJS
- Sesiones y roles internos

## 4. Alcance funcional entregable

### Estructura academica

- curso escolar
- etapas y niveles
- grupos
- asignaturas y oferta por nivel

### Docencia y matricula base

- grupo-asignatura
- asignacion docente
- tutoria por grupo
- matricula base de alumnos

### Planificacion horaria

- franjas
- dias lectivos
- aulas
- sesiones de horario

### Calidad y publicacion

- validador de conflictos bloqueantes
- bandeja de conflictos
- checklist final
- publicacion controlada

## 5. Roadmap ejecutado por sprints

### Sprint 1 - Base estructural

- curso, etapas, niveles, grupos, asignaturas
- resultado: estructura completa persistida

### Sprint 2 - Asignaciones academicas

- grupo-asignatura, docente, tutoria, matricula base
- resultado: cobertura docente por grupo

### Sprint 3 - Horario + conflictos

- sesiones, vistas por grupo/profesor/aula, validacion de solapes
- resultado: horario operable y controlado

### Sprint 4 - Publicacion y cierre

- checklist, publicar, cerrar, auditoria basica
- resultado: flujo completo de inicio a activacion

## 6. Demo recomendada para defensa (6-8 minutos)

1. Crear curso en `draft`.
2. Mostrar estructura (etapa -> nivel -> grupos).
3. Mostrar asignacion docente de un grupo.
4. Crear/editar una sesion en horario.
5. Ejecutar validacion y ensenar conflictos.
6. Corregir conflicto bloqueante.
7. Publicar curso y verificar estado final.

## 7. Indicadores de valor que puedes ensenar

- porcentaje de materias con docente asignado
- grupos con tutor asignado
- numero de conflictos bloqueantes antes/despues
- estado de checklist por bloque

## 8. Decisiones de diseno defendibles ante tribunal

1. Priorizar coherencia de datos frente a automatizacion compleja.
2. Separar reglas bloqueantes de avisos para no frenar operativa.
3. Publicar solo con checklist en verde.
4. Mantener trazabilidad de acciones criticas.
5. Implementar por fases para minimizar riesgo tecnico.

## 9. Limites aceptados para TFG (conscientes)

- sin motor automatico de horarios
- sin optimizador pedagogico avanzado
- optativas avanzadas y restricciones complejas fuera de MVP

## 10. Evolucion futura

- clonacion avanzada de curso anterior
- importacion masiva con prevalidacion
- sugerencias automaticas de redistribucion horaria
- reportes exportables de calidad academica
