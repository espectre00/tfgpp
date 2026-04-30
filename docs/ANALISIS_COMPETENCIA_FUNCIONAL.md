# Análisis de Competencia Funcional

## Objetivo

Este documento compara el backoffice actual con plataformas educativas similares y detecta qué funcionalidades podrían aportar más valor si se incorporan en próximas fases.

No es un roadmap técnico cerrado. Es una lectura de producto: qué ofrecen soluciones consolidadas, qué cubre ya esta aplicación y qué huecos tienen más sentido para evolucionarla sin intentar copiar suites enterprise completas.

## Punto de Partida de la Aplicación

La aplicación actual funciona como un backoffice interno para un centro educativo. Su fortaleza está en la gestión operativa del personal del centro: administración, profesorado y secretaría.

Módulos ya cubiertos:

- Autenticación, sesiones y roles internos: `admin`, `profesor`, `secretaria`.
- Gestión de usuarios, activación/desactivación y foto de perfil.
- Dashboard operativo con mensajes, comunicados, agenda e incidencias.
- Configuración académica avanzada: cursos, etapas, niveles, grupos, asignaturas, docencia, tutorías, aulas, franjas, sesiones, conflictos, checklist y auditoría.
- Registro de alumnos con altas, edición, ficha, impresión, exportación CSV, archivo/reactivación y movimientos académicos base.
- Workspace docente con clases, alumnado, actividades, calificaciones, asistencia, modelo de evaluación e informes internos.
- Calendario con eventos personales, eventos globales y horario.
- Comunicados, mensajería interna en tiempo real, grupos y notificaciones internas.
- Incidencias y partes disciplinarios.

La carencia principal no es que falten módulos internos básicos. La carencia es que la aplicación todavía no se comporta como una plataforma educativa conectada con familias, alumnado, sistemas externos e informes formales.

## Competidores Analizados

Se han revisado fuentes públicas de estas soluciones:

| Plataforma | Enfoque principal | Lectura útil para este proyecto |
|---|---|---|
| Additio App | Cuaderno docente, evaluación, comunicación y gestión escolar | Referencia fuerte para evaluación, rúbricas, informes, actividades y planificación docente. |
| iDoceo | Cuaderno del profesor, planner, asistencia y recursos | Referencia fuerte para productividad docente, flexibilidad de notas, recursos y exportación. |
| Educamos | Ecosistema integral de gestión, comunicación y aprendizaje | Referencia fuerte para portal familias/alumnos, analítica, EVA e integraciones. |
| Alexia | Suite educativa de gestión, comunicación, aprendizaje y datos | Referencia fuerte para entorno único, documentación oficial, integraciones y explotación de datos. |
| Esemtia | Gestión educativa para colegios, FP y escuelas infantiles | Referencia fuerte para FP, analítica, comunicación externa, facturación y apps. |
| Clickedu | ERP/SIS/LMS para centros educativos | Referencia fuerte para amplitud funcional, BI, gestión administrativa, comunicación y servicios escolares. |

## Comparación por Áreas

### Comunidad Educativa Externa

Las plataformas grandes no se quedan en el uso interno del centro. Educamos, Clickedu, Esemtia y Additio dan acceso a familias y alumnado para consultar notas, asistencia, comunicados, horarios, recibos, avisos o tareas.

En esta aplicación no existen todavía roles ni vistas para familias y alumnos. Todo gira alrededor de personal interno. Esto limita mucho el alcance del producto: los datos ya se generan, pero no se comparten con quienes más valor pueden obtener de ellos.

Oportunidad:

Crear un portal externo sencillo para familias y alumnos, empezando por lectura de información. No hace falta replicar una app completa. El primer paso útil sería permitir consultar comunicados, calendario, asistencia, partes relevantes y calificaciones publicadas.

Impacto esperado:

Reduce llamadas y consultas manuales a secretaría/profesorado, aumenta transparencia y convierte el sistema en una herramienta de comunicación real con la comunidad educativa.

### Informes, Boletines y Exportaciones

Additio e iDoceo destacan mucho por sus informes en PDF, CSV, XLS y boletines configurables. Clickedu y Educamos también insisten en documentación, listados oficiales, informes visuales y explotación de datos.

La aplicación ya tiene una primera capa útil de exportación operativa: ficha imprimible de alumno, listado CSV de `Reg. Alumnos` y exportación CSV de asistencia por clase. Aun así, sigue sin existir un módulo sólido de exportación formal. Faltan boletines, actas, exportes de calificaciones, partes, informes académicos más presentables y salidas administrativas más completas.

Oportunidad:

Construir una capa de exportaciones progresiva a partir de la base ya abierta. El siguiente salto lógico sería formalizar mejor ficha de alumno en PDF, listado de alumnado en CSV/Excel, asistencia por grupo, calificaciones por clase y partes disciplinarios.

Impacto esperado:

Es una mejora muy defendible porque ataca burocracia real. También mejora la percepción de madurez del sistema sin abrir un módulo completamente nuevo.

### Evaluación Avanzada

Additio, iDoceo, Educamos y Clickedu ofrecen evaluación por rúbricas, evaluación competencial, criterios, informes de progreso y modelos de calificación más flexibles.

La aplicación ya tiene actividades, categorías, ponderaciones y calificaciones. Es una base buena, pero todavía está por debajo de la competencia en evaluación cualitativa, rúbricas, competencias, evidencias y recuperación.

Oportunidad:

Evolucionar el módulo académico hacia rúbricas y competencias. El camino natural sería añadir criterios vinculados a actividades, rúbricas reutilizables y un resumen competencial por alumno o grupo.

Impacto esperado:

Acerca la aplicación a la realidad educativa actual y aumenta mucho el valor para profesorado, especialmente si el proyecto se presenta como gestión académica moderna.

### Asistencia y Justificación de Faltas

La competencia suele conectar asistencia con avisos, justificaciones, informes y familias. Clickedu, Educamos y Esemtia mencionan comunicación con familias, avisos de asistencia y consulta diaria.

La aplicación registra asistencia dentro del módulo académico, pero no parece tener un flujo completo de justificación. Tampoco hay aviso externo automático a familias ni validación documental.

Oportunidad:

Crear un circuito de ausencias: falta registrada, estado pendiente de justificar, justificación, validación y comunicación. Puede empezar como flujo interno y después conectarse al portal familias.

Impacto esperado:

Es una mejora pequeña en alcance comparada con un portal completo, pero muy práctica. Encaja con datos ya existentes y añade valor operativo claro.

### Comunicación Externa

La aplicación tiene comunicados y mensajería interna bastante avanzados. El salto pendiente es la comunicación externa: familias, alumnado, email, push, SMS o app/PWA.

Additio, Educamos, Esemtia y Clickedu venden comunicación como parte central: mensajes, noticias, avisos urgentes, entrevistas, envío de notas, comunicación bidireccional y apps.

Oportunidad:

Añadir email transaccional y preferencias de notificación. Después, usar el portal externo como bandeja persistente de comunicaciones.

Impacto esperado:

Permite que comunicados, partes y asistencia salgan del backoffice. Sin esto, la comunicación queda encerrada entre usuarios internos.

### Integraciones y API

Additio, iDoceo, Educamos, Alexia, Esemtia y Clickedu destacan integraciones con Google Classroom, Microsoft Teams, Moodle, Google Workspace, Microsoft 365, Power BI, Sage, Apple School Manager, LDAP, API REST o SSO.

La aplicación integra FullCalendar y Pusher, pero no tiene conectores académicos externos ni API pública. Tampoco hay SSO, LDAP, sincronización con calendarios externos o importación desde LMS.

Oportunidad:

No conviene empezar por una API enorme. Primero tendría sentido implementar importación/exportación CSV estable y después un conector concreto: calendario ICS, Google Calendar o Google Classroom.

Impacto esperado:

Reduce fricción de adopción. Las integraciones son especialmente valiosas cuando el centro ya usa herramientas externas.

### Analítica y Dirección

Educamos, Alexia, Esemtia y Clickedu hablan de BI, explotación de datos, paneles e informes visuales para la toma de decisiones. Clickedu incluso comercializa Clickedu Analytics.

La aplicación tiene dashboard operativo y estadísticas por módulo, pero no un panel directivo transversal. No hay lectura agregada de absentismo, incidencias, rendimiento, partes, carga docente o evolución temporal.

Oportunidad:

Crear un panel de dirección con indicadores accionables. No hace falta Power BI al principio. Basta con tendencias y alertas: absentismo por grupo, alumnos con riesgo, incidencias abiertas, partes por periodo, evaluaciones incompletas, actividad de comunicación y estado del curso académico.

Impacto esperado:

Mejora la percepción de producto completo y ayuda a dirección a tomar decisiones sin entrar módulo por módulo.

### Planificación Docente y Recursos

Additio e iDoceo son especialmente fuertes en planner, diario de clase, recursos, adjuntos, fotos, vídeos, audios, anotaciones y materiales vinculados a tareas o alumnos.

La aplicación cubre actividades y calendario, pero no parece tener un planificador didáctico ni repositorio de recursos asociado a clases, tareas o alumnos.

Oportunidad:

Añadir observaciones y recursos adjuntos de forma acotada. Por ejemplo: notas privadas del profesor por alumno, adjuntos en actividades y planificación semanal simple por clase.

Impacto esperado:

Hace que el workspace docente sea más útil en el día a día, no solo para registrar notas.

### Formularios, Autorizaciones y Firma

Additio ofrece formularios y autorizaciones con respuestas y firma digital. Alexia menciona firma digital e integraciones relacionadas. Educamos y Clickedu también cubren procesos administrativos y comunicación formal.

La aplicación no tiene formularios externos ni autorizaciones. Para un centro, esto sirve para excursiones, permisos, autorizaciones de imagen, confirmaciones, encuestas o recogida de datos.

Oportunidad:

Implementar un módulo ligero de formularios vinculados a comunicados o eventos. Primero sin firma digital avanzada: preguntas básicas, destinatarios, respuestas y exportación.

Impacto esperado:

Buena relación valor/esfuerzo si ya existe portal familias. Sin portal externo, su alcance sería limitado.

### Matriculación y Secretaría Virtual

Additio, Educamos, Alexia, Esemtia y Clickedu mencionan matriculación online, preinscripción, secretaría virtual, expedientes y procesos administrativos.

La aplicación tiene registro de alumnos y matrícula interna, pero no un proceso externo de preinscripción o matrícula online con fases, documentos, revisión y aceptación.

Oportunidad:

No debería ser lo primero. Antes conviene consolidar `Reg. Alumnos`. Después se puede plantear un flujo de preinscripción: solicitud externa, revisión por secretaría, admisión y conversión a alumno.

Impacto esperado:

Alto para centros con captación activa, pero más grande y delicado que exportaciones o portal de consulta.

### Funcionalidades Enterprise que No Conviene Priorizar

La competencia incluye muchas áreas de suite completa: facturación, cobros online, TPV, comedor, transporte, extraescolares, nóminas, contabilidad, calidad ISO, medicaciones, biblioteca, rutas, e-commerce y gestión empresarial.

Para esta aplicación, esas funcionalidades no deberían ser prioridad salvo que haya un requisito explícito. Son módulos grandes, con dominio propio y mucha complejidad legal u operativa.

Recomendación:

Mantener el foco en el núcleo académico y de comunicación. Copiar todo el alcance de Educamos o Clickedu llevaría a una suite demasiado amplia y probablemente peor resuelta.

## Matriz de Brechas

| Área | Estado actual | Brecha frente a competencia | Prioridad recomendada |
|---|---|---|---|
| Portal familias/alumnos | Ausente | Muy alta | Baja por ahora |
| Informes y exportaciones | Básico | Muy alta | Muy alta |
| Rúbricas y competencias | Parcial en base de notas | Alta | Alta |
| Justificación de faltas | Ausente o incompleta | Alta | Baja por ahora |
| Email/notificaciones externas | Ausente | Alta | Baja por ahora |
| Importación/exportación masiva | Ausente probable | Alta | Alta |
| Analítica directiva | Básica | Media-alta | Alta |
| Integraciones LMS/calendario | Ausente | Media-alta | Media-alta |
| Planificación docente | Ausente | Media | Media |
| Recursos y adjuntos | Ausente o muy limitado | Media | Media |
| Formularios/autorizaciones | Ausente | Media | Baja mientras no haya portal |
| Preinscripción online | Ausente | Media | Baja-media |
| Gestión económica/TPV | Ausente | Alta frente a suites, baja para este foco | Baja |
| Comedor/transporte/extraescolares | Ausente | Alta frente a suites, baja para este foco | Baja |

## Propuesta de Roadmap

### Fase 1: Cerrar Valor Operativo Interno

Esta fase debería reforzar lo que ya existe antes de abrir grandes frentes nuevos.

Objetivos:

- Exportar ficha de alumno, listados, asistencia y calificaciones.
- Mejorar informes internos de clase y alumno.
- Añadir importación/exportación masiva con CSV o Excel.
- Dejar una base sólida para cuadros de mando e informes transversales.

Resultado esperado:

La aplicación seguiría siendo interna, pero mucho más útil para tareas administrativas reales.

### Fase 2: Diferenciación Académica

Esta fase acerca el módulo docente a herramientas como Additio o iDoceo.

Objetivos:

- Rúbricas reutilizables.
- Criterios y competencias vinculados a actividades.
- Observaciones docentes por alumno.
- Adjuntos y recursos por actividad o clase.
- Informes académicos más ricos.

Resultado esperado:

El profesorado tendría más motivos para trabajar dentro del sistema cada día, no solo al cerrar notas.

### Fase 3: Datos, Integraciones y Escalabilidad

Esta fase mejora adopción y visión directiva.

Objetivos:

- Panel directivo transversal.
- Exportaciones programadas o avanzadas.
- Importaciones CSV guiadas.
- Integración ICS/Google Calendar.
- Evaluar integración con Google/Microsoft si el centro lo requiere.

Resultado esperado:

La aplicación se vuelve más fácil de integrar en un ecosistema real de centro.

### Fase 4: Flujos Operativos Pendientes

Esta fase cierra mejoras útiles pero menos urgentes en el contexto actual.

Objetivos:

- Crear flujo de justificación de ausencias.
- Revisar si más adelante tiene sentido activar notificaciones externas.
- Replantear la apertura a familias y alumnos solo cuando el núcleo interno esté más maduro.

Resultado esperado:

El producto cierra carencias operativas secundarias sin desviar el foco principal.

## Recomendación Principal

La mejor dirección no es copiar todo Educamos, Alexia o Clickedu. Es convertir esta aplicación en una plataforma escolar interna muy sólida, reforzando primero el núcleo académico, documental y analítico.

La secuencia más rentable sería:

1. Informes y exportaciones.
2. Rúbricas y competencias.
3. Analítica directiva.
4. Importación/exportación masiva.
5. Integraciones concretas.
6. Planificación docente y recursos.
7. Justificación de faltas.

Esta ruta aprovecha los datos y módulos ya construidos. Evita dispersarse en portal externo, notificaciones, facturación, comedor o transporte antes de que el núcleo académico esté realmente cerrado.

## Fuentes Consultadas

- Additio App: `https://additioapp.com/en/features/`
- Additio App Integrations: `https://additioapp.com/en/api-integrations/`
- iDoceo: `https://www.idoceo.net/index.php/en/`
- Educamos: `https://educamos.com/es/`
- Alexia Suite Educativa: `https://www.alexiaeducaria.com/`
- Alexia Integración: `https://www.alexiaeducaria.com/integracion-2/`
- Esemtia: `https://esemtia.com/`
- Clickedu: `https://clickedu.net/` y `https://clickedu.net/plataforma/`

## Nota de Alcance

La comparativa se basa en información pública de producto y en revisión estática del repositorio. No implica que todas las funcionalidades anunciadas por la competencia estén implementadas con la misma profundidad ni que todas sean convenientes para este proyecto.
