const {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  Table, TableRow, TableCell, AlignmentType,
  PageBreak, SectionType, Footer, PageNumber,
  NumberFormat, Header, BorderStyle, WidthType,
  TableOfContents, TabStopPosition, TabStopType,
  FootnoteReferenceRun, convertInchesToTwip,
  ShadingType, LevelFormat,
} = require('docx');
const fs = require('fs');
const path = require('path');

const OUTPUT = path.resolve(__dirname, '..', 'memoria-tfg.docx');

const CM_TO_TWIP = (cm) => Math.round(cm / 2.54 * 1440);

const MARGIN_TOP = CM_TO_TWIP(2.5);
const MARGIN_BOTTOM = CM_TO_TWIP(2.5);
const MARGIN_LEFT = CM_TO_TWIP(3);
const MARGIN_RIGHT = CM_TO_TWIP(3);

const FONT = 'Times New Roman';
const SIZE_TITLE = 28;
const SIZE_BODY = 24;
const SIZE_FOOTNOTE = 18;
const SIZE_HEADING1 = 28;
const SIZE_HEADING2 = 26;
const SIZE_HEADING3 = 24;
const SIZE_SMALL = 22;

const PAGE_WIDTH = CM_TO_TWIP(21);
const PAGE_HEIGHT = CM_TO_TWIP(29.7);

function bodyRun(text, opts = {}) {
  return new TextRun({ font: FONT, size: SIZE_BODY, ...opts, text });
}

function boldRun(text, opts = {}) {
  return bodyRun(text, { bold: true, ...opts });
}

function italicRun(text, opts = {}) {
  return bodyRun(text, { italics: true, ...opts });
}

function smallRun(text, opts = {}) {
  return new TextRun({ font: FONT, size: SIZE_SMALL, ...opts, text });
}

function titleRun(text) {
  return new TextRun({ font: FONT, size: SIZE_TITLE, bold: true, text });
}

function heading1Run(text) {
  return new TextRun({ font: FONT, size: SIZE_HEADING1, bold: true, text });
}

function heading2Run(text) {
  return new TextRun({ font: FONT, size: SIZE_HEADING2, bold: true, text });
}

function p(texts, opts = {}) {
  const runs = texts.map((t) => {
    if (typeof t === 'string') return bodyRun(t);
    if (t instanceof TextRun) return t;
    return bodyRun(String(t));
  });
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 240, after: 360 },
    ...opts,
    children: runs,
  });
}

function pc(texts, opts = {}) {
  return p(texts, { alignment: AlignmentType.CENTER, ...opts });
}

function pr(texts, opts = {}) {
  return p(texts, { alignment: AlignmentType.RIGHT, ...opts });
}

function heading1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 480, after: 360 },
    children: [heading1Run(text)],
  });
}

function heading2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 360, after: 240 },
    children: [heading2Run(text)],
  });
}

function heading3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 240, after: 200 },
    children: [bodyRun(text, { bold: true, size: SIZE_HEADING3 })],
  });
}

function blockQuote(texts) {
  const runs = texts.map((t) => (typeof t === 'string' ? smallRun(t) : t));
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: CM_TO_TWIP(1.5) },
    spacing: { line: 240, after: 240 },
    children: runs,
  });
}

function columnWidthDxa(columnCount, weights = null) {
  const pageContentWidth = PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT;

  if (!Array.isArray(weights) || weights.length !== columnCount) {
    const colWidth = Math.floor(pageContentWidth / columnCount);
    const remainder = pageContentWidth - colWidth * columnCount;
    return Array.from({ length: columnCount }, (_, i) => colWidth + (i < remainder ? 1 : 0));
  }

  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let assigned = 0;

  return weights.map((weight, index) => {
    if (index === columnCount - 1) {
      return pageContentWidth - assigned;
    }

    const width = Math.floor(pageContentWidth * (weight / totalWeight));
    assigned += width;
    return width;
  });
}

function tableCell(text, colDxa, opts = {}) {
  const fontSize = opts.fontSize || SIZE_SMALL;
  return new TableCell({
    width: { size: colDxa, type: WidthType.DXA },
    children: [new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { line: 240, before: 40, after: 40 },
      children: [new TextRun({ font: FONT, size: fontSize, text })],
    })],
    ...opts,
  });
}

function tableHeaderCell(text, colDxa, fontSize = SIZE_SMALL) {
  return new TableCell({
    width: { size: colDxa, type: WidthType.DXA },
    children: [new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { line: 240, before: 40, after: 40 },
      children: [new TextRun({ font: FONT, size: fontSize, bold: true, text })],
    })],
    shading: { fill: 'D9E2F0', type: ShadingType.CLEAR },
  });
}

function simpleTable(headers, rows, options = {}) {
  const widths = columnWidthDxa(headers.length, options.weights);
  const fontSize = options.fontSize || SIZE_SMALL;
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, i) => tableHeaderCell(h, widths[i], fontSize)),
  });
  const dataRows = rows.map((row) =>
    new TableRow({
      children: row.map((c, i) => tableCell(String(c), widths[i], { fontSize }))
    })
  );
  return new Table({
    rows: [headerRow, ...dataRows],
    width: { size: PAGE_WIDTH - MARGIN_LEFT - MARGIN_RIGHT, type: WidthType.DXA },
    columnWidths: widths,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 1, color: '999999' },
      bottom: { style: BorderStyle.SINGLE, size: 1, color: '999999' },
      left: { style: BorderStyle.SINGLE, size: 1, color: '999999' },
      right: { style: BorderStyle.SINGLE, size: 1, color: '999999' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
      insideVertical: { style: BorderStyle.SINGLE, size: 1, color: 'CCCCCC' },
    },
  });
}

function emptyLine() {
  return new Paragraph({ spacing: { line: 240 }, children: [] });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

function sectionBreak(type = SectionType.NEXT_PAGE) {
  return { properties: { type } };
}

// ============= PORTA DA =============
function buildCover() {
  return [
    emptyLine(),
    emptyLine(),
    emptyLine(),
    pc([titleRun('Panel Interno del Centro')]),
    pc([boldRun('Aplicación web de gestión integral para centros educativos', { size: SIZE_HEADING2 })]),
    emptyLine(),
    emptyLine(),
    pc([bodyRun('[INSERTAR LOGO / ILUSTRACIÓN]', { italics: true, color: '888888' })]),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    pc([bodyRun('Trabajo de Fin de Grado')]),
    emptyLine(),
    pc([boldRun('Autores')]),
    pc([bodyRun('José Hidalgo Martínez')]),
    pc([bodyRun('Héctor Herrera Martínez')]),
    emptyLine(),
    pc([boldRun('Curso')]),
    pc([bodyRun('2º SMR — Sistemas Microinformáticos y Redes')]),
    emptyLine(),
    pc([boldRun('Centro')]),
    pc([bodyRun('Formación Profesional Santa Gema')]),
    emptyLine(),
    pc([bodyRun('10 de junio de 2026')]),
    emptyLine(),
    emptyLine(),
    emptyLine(),
    pc([bodyRun('___________________________', { bold: true })]),
    pc([smallRun('Firma de los autores')]),
  ];
}

// ============= INTRODUCCI ÓN =============
function buildIntroduccion() {
  return [
    heading1('1. Introducción'),

    heading2('1.1. Motivación'),
    p([
      'La gestión diaria de un centro educativo implica la coordinación de múltiples áreas: administración de usuarios, ',
      'registro de alumnado, configuración académica, comunicación interna, seguimiento de incidencias, ',
      'organización del calendario escolar y control de partes disciplinarios, entre otras. ',
      'Muchos centros educativos aún dependen de procesos manuales, hojas de cálculo compartidas o herramientas ',
      'genéricas que no están diseñadas específicamente para el entorno escolar.',
    ]),
    p([
      'El presente Trabajo de Fin de Grado surge de la necesidad de construir una herramienta unificada, ',
      'accesible desde el navegador y adaptada a la realidad operativa de un centro de Formación Profesional. ',
      'Se buscó desarrollar un backoffice interno que centralizara todas las funciones de gestión del personal ',
      'docente, administrativo y directivo, eliminando la dispersión de datos y facilitando el trabajo colaborativo.',
    ]),
    p([
      'El proyecto, denominado «Panel Interno del Centro», se concibió como una aplicación web de tipo server-side rendering ',
      'que permite a los tres perfiles del centro —administración, profesorado y secretaría— acceder a las herramientas ',
      'que necesitan según su rol, con una interfaz clara y un diseño visual cuidado.',
    ]),

    heading2('1.2. Objetivos'),
    p([
      'El objetivo principal de este trabajo ha sido el diseño, desarrollo e implantación de una aplicación web ',
      'completa para la gestión interna de un centro educativo que cumpla con los siguientes objetivos específicos:',
    ]),
    p([boldRun('Autenticación y control de acceso.'), ' Implementar un sistema de inicio de sesión con sesiones ' +
      'persistentes y control de acceso basado en tres roles diferenciados (admin, profesor y secretaria).']),
    p([boldRun('Gestión académica integral.'), ' Permitir la configuración completa de cursos escolares, etapas, ' +
      'niveles, grupos, asignaturas, docencia y horarios a través de un wizard guiado.']),
    p([boldRun('Workspace docente.'), ' Proporcionar al profesorado un espacio de trabajo para gestionar alumnado, ' +
      'actividades evaluables, calificaciones ponderadas, asistencia y modelos de evaluación.']),
    p([boldRun('Registro de alumnado.'), ' Ofrecer a Secretaría un módulo propio para altas, edición, bajas, traslados, ' +
      'archivado, reactivación y exportación de fichas de alumnos con histórico administrativo completo.']),
    p([boldRun('Comunicación interna en tiempo real.'), ' Implementar mensajería privada y grupal con notificaciones ' +
      'instantáneas mediante Pusher, incluyendo archivado, administración de grupos y búsqueda.']),
    p([boldRun('Calendario unificado.'), ' Integrar eventos personales y globales del centro con persistencia de ' +
      'preferencias y creación rápida, así como un horario docente semanal.']),
    p([boldRun('Gestión de incidencias y partes.'), ' Facilitar el registro, seguimiento, asignación y cierre de ' +
      'incidencias con niveles SLA y partes disciplinarios del alumnado.']),
    p([boldRun('Seguridad.'), ' Aplicar medidas de protección como hash de contraseñas, protección CSRF, cabeceras ' +
      'de seguridad Helmet/CSP y sesiones almacenadas en base de datos.']),
    p([boldRun('Despliegue profesional.'), ' Preparar la aplicación para un entorno de producción real sobre VPS ' +
      'Linux con Nginx, HTTPS y systemd, utilizando Supabase como base de datos PostgreSQL gestionada.']),

    heading2('1.3. Estructura del documento'),
    p([
      'El presente documento se organiza en diez capítulos. Tras esta introducción, el capítulo 2 analiza ',
      'el contexto educativo y la competencia funcional del sector. El capítulo 3 detalla los requisitos ',
      'funcionales y no funcionales del sistema. El capítulo 4 describe el diseño arquitectónico, la base de ',
      'datos y la interfaz de usuario. El capítulo 5 enumera las tecnologías empleadas. El capítulo 6 aborda ',
      'la implementación detallada de cada módulo. Los capítulos 7, 8 y 9 tratan la seguridad, las pruebas y ',
      'el plan de despliegue respectivamente. Finalmente, el capítulo 10 expone las conclusiones y las líneas ',
      'futuras de evolución del sistema.',
    ]),
  ];
}

// ============= AN ÁLISIS DEL CONTEXTO =============
function buildContexto() {
  return [
    heading1('2. Análisis del contexto'),

    heading2('2.1. Contexto educativo'),
    p([
      'El sistema educativo español, y en particular la Formación Profesional, se apoya cada vez más en herramientas ',
      'digitales para la gestión diaria. Los centros educativos manejan un volumen considerable de datos: expedientes ',
      'de alumnos, calificaciones, asistencia, comunicación con familias, incidencias, horarios y planificación docente. ',
      'Sin una herramienta centralizada, esta información tiende a dispersarse entre aplicaciones inconexas, documentos ',
      'compartidos y procesos manuales que consumen tiempo del personal y aumentan el riesgo de errores.',
    ]),
    p([
      'El proyecto se enmarca en la necesidad real de un centro de Formación Profesional que requiere una solución ',
      'interna para su personal. La aplicación está orientada exclusivamente a los trabajadores del centro ',
      '(administración, profesorado y secretaría), sin exposición a familias o alumnos en esta primera fase.',
    ]),

    heading2('2.2. Análisis de competencia'),
    p([
      'Como parte del análisis previo al desarrollo, se realizó un estudio comparativo de las principales ',
      'plataformas de gestión educativa disponibles en el mercado español. Se analizaron tanto suites integrales ',
      'como herramientas especializadas para identificar fortalezas, carencias y oportunidades de diferenciación.',
    ]),
    emptyLine(),
    simpleTable(
      ['Plataforma', 'Enfoque principal', 'Relevancia para el proyecto'],
      [
        ['Additio App', 'Cuaderno docente, evaluación, comunicación y gestión escolar', 'Referente en evaluación, rúbricas, informes y planificación docente'],
        ['iDoceo', 'Cuaderno del profesor, planner, asistencia y recursos', 'Referente en productividad docente y flexibilidad de notas'],
        ['Educamos', 'Ecosistema integral de gestión, comunicación y aprendizaje', 'Referente en portal familias/alumnos, analítica y EVA'],
        ['Alexia', 'Suite educativa de gestión, comunicación y datos', 'Referente en documentación oficial e integraciones'],
        ['Esemtia', 'Gestión educativa para colegios, FP y escuelas infantiles', 'Referente en FP, analítica y comunicación externa'],
        ['Clickedu', 'ERP/SIS/LMS para centros educativos', 'Referente en amplitud funcional, BI y gestión administrativa'],
      ],
      { weights: [20, 35, 45] }
    ),
    emptyLine(),
    p([
      'La principal conclusión del análisis es que las suites comerciales como Educamos, Alexia o Clickedu ofrecen ',
      'un alcance muy amplio que incluye portales para familias, facturación, gestión de comedor y transporte, ',
      'módulos que quedan fuera del alcance de este proyecto. Sin embargo, en el núcleo de gestión interna ',
      '(usuarios, académico, incidencias, mensajería, calendario), la aplicación desarrollada cubre un espectro ',
      'funcional comparable, con la ventaja de estar totalmente adaptada a las necesidades específicas del centro.',
    ]),
    p([
      'La carencia principal detectada no es la falta de módulos internos, sino la ausencia de conexión con familias, ',
      'alumnado y sistemas externos. No obstante, estas funcionalidades se han aplazado deliberadamente para ',
      'consolidar primero un núcleo interno sólido antes de abrir nuevos frentes.',
    ]),
  ];
}

// ============= AN ÁLISIS DE REQUISITOS =============
function buildRequisitos() {
  return [
    heading1('3. Análisis de requisitos'),

    heading2('3.1. Roles de usuario'),
    p([
      'El sistema define tres roles de usuario con permisos diferenciados, reflejando la estructura organizativa ',
      'real de un centro educativo:',
    ]),
    emptyLine(),
    simpleTable(
      ['Rol', 'Descripción', 'Acceso principal'],
      [
        ['Administrador (admin)', 'Dirección del centro', 'Acceso completo a todos los módulos'],
        ['Profesor (profesor)', 'Personal docente', 'Dashboard, incidencias, comunicados, calendario, mensajería y workspace académico'],
        ['Secretaría (secretaria)', 'Personal administrativo', 'Dashboard, incidencias, comunicados, calendario, mensajería y registro de alumnos'],
      ],
      { weights: [22, 24, 54] }
    ),
    emptyLine(),

    heading2('3.2. Requisitos funcionales'),

    heading3('3.2.1. Autenticación y sesiones'),
    p(['Inicio de sesión mediante nombre de usuario o correo electrónico y contraseña. ', 'Sesiones persistentes almacenadas en PostgreSQL con caducidad configurable. ', 'Cierre de sesión con destrucción de sesión y limpieza de cookie. ', 'Protección de rutas privadas mediante middleware de autenticación.']),

    heading3('3.2.2. Dashboard'),
    p(['Panel de bienvenida con resumen operativo: mensajes pendientes, últimos comunicados, ', 'agenda del día con eventos personales, globales y tramos horarios docentes, ', 'e incidencias relevantes para el usuario. Notificaciones de cabecera con contadores ', 'de actividad pendiente.']),

    heading3('3.2.3. Gestión de usuarios'),
    p(['Listado de usuarios con filtros por texto, rol y estado. Estadísticas por categoría. ', 'Alta, edición, activación/desactivación y restablecimiento de contraseña. ', 'Foto de perfil personal. Control de permisos: un usuario no puede desactivarse a sí mismo ', 'ni cambiar su propio rol de administrador.']),

    heading3('3.2.4. Configuración académica'),
    p(['Wizard guiado para la creación de cursos escolares. Gestión de etapas, niveles, grupos, ', 'asignaturas del catálogo, ofertas formativas, docencia, tutorías, franjas horarias, aulas, ', 'sesiones de horario y resolución de conflictos de planificación. ', 'Checklist de auditoría y estados del curso (borrador, en revisión, publicado, cerrado).']),

    heading3('3.2.5. Workspace académico docente'),
    p(['Selector de curso y asignatura para el profesor. Resumen de clase, listado de alumnado, ', 'gestión de actividades evaluables (exámenes, proyectos, prácticas, tareas, orales), ', 'calificaciones con modelo de evaluación ponderada por categorías, ', 'registro de asistencia por sesión con estados (presente, ausente, retraso, justificado), ', 'y configuración de categorías de evaluación con sus pesos.']),

    heading3('3.2.6. Registro de alumnos'),
    p(['Módulo propio para Secretaría y Administración. Alta de alumno con ficha ampliada ', '(nombre, apellidos, fecha de nacimiento, documento, teléfono, email, observaciones). ', 'Asignación a curso escolar y grupo. Edición de ficha. Ficha imprimible y exportación CSV. ', 'Registro de movimientos administrativos: alta, baja, traslado, con actor, fecha y motivo. ', 'Archivado lógico de ficha (solo lectura) y reactivación. Filtro entre fichas operativas y archivadas.']),

    heading3('3.2.7. Calendario'),
    p(['Agenda unificada con vista mensual y semanal usando FullCalendar. ', 'Eventos personales (solo visibles por el creador) y eventos globales del centro. ', 'Persistencia de preferencias de visualización. Creación rápida de eventos con permisos por rol. ', 'Horario docente semanal con bloques de grupo, asignatura y aula.']),

    heading3('3.2.8. Comunicados'),
    p(['Publicación de anuncios internos con título y contenido. ', 'Marcado automático como leído. Indicador visual de novedad o actualización. ', 'Búsqueda y filtrado. Edición restringida al autor. Eliminación reservada a administración.']),

    heading3('3.2.9. Mensajería en tiempo real'),
    p(['Conversaciones privadas entre dos usuarios y grupos con múltiples participantes. ', 'Envío y recepción de mensajes en tiempo real mediante Pusher sin recarga de página. ', 'Popup interno global de notificación en cualquier sección. ', 'Gestión de grupos: creación, renombrado, añadir/eliminar participantes, ', 'promoción/revocación de administradores, transferencia de propiedad, cierre y reapertura. ', 'Archivado por usuario. Búsqueda por texto y filtros por tipo y no leídos.']),

    heading3('3.2.10. Incidencias'),
    p(['Registro de incidencias del centro con título, descripción, ubicación, prioridad y estado. ', 'Niveles SLA por prioridad: urgente (24h), alta (48h), media (5 días), baja (10 días). ', 'Señalización visual de incidencias vencidas, atascadas y sin responsable. ', 'Historial de cambios y asignación a responsable. Filtros avanzados por texto, prioridad, estado y antigüedad.']),

    heading3('3.2.11. Partes disciplinarios'),
    p(['Registro de partes por alumno con tipo (conducta, convivencia, retraso, tareas, otro), ', 'título, descripción, medidas adoptadas y estado (pendiente, revisado, cerrado). ', 'Historial de cambios con registro de actor y transiciones de estado.']),

    heading3('3.2.12. Panel de dirección'),
    p(['Panel de indicadores para el equipo directivo con métricas agregadas, ', 'gráficos de rendimiento (Chart.js), estado de cursos, distribución de alumnado ', 'y resumen operativo del centro. Acceso exclusivo para usuarios con el flag habilitado.']),

    heading3('3.2.13. Configuración del centro'),
    p(['Personalización de la identidad visual del panel: nombre del centro, subtítulo de la barra lateral, ', 'marca de la pantalla de inicio de sesión, logotipo, favicon y paleta de colores ', 'completa para los temas claro y oscuro.']),

    heading2('3.3. Requisitos no funcionales'),
    emptyLine(),
    simpleTable(
      ['Requisito', 'Descripción'],
      [
        ['Seguridad', 'Contraseñas hasheadas con bcrypt, protección CSRF en formularios, cabeceras Helmet, CSP configurada, cookies httpOnly y SameSite Lax'],
        ['Rendimiento', 'Conexión a PostgreSQL mediante pool reutilizable, respuesta en menos de 500ms para operaciones CRUD típicas'],
        ['Disponibilidad', 'Arquitectura preparada para ejecución continua con systemd, healthcheck en GET /health'],
        ['Mantenibilidad', 'Arquitectura MVC con separación clara en capas (rutas → controladores → servicios → modelos → validadores)'],
        ['Compatibilidad', 'Funcionamiento correcto en navegadores modernos, diseño responsive con Tailwind CSS y daisyUI'],
        ['Portabilidad', 'Configuración externalizada en variables de entorno, migraciones SQL versionadas para la base de datos'],
        ['Trazabilidad', '25 migraciones documentadas, historial de cambios en incidencias, partes y registro de alumnos'],
      ],
      { weights: [26, 74] }
    ),
    emptyLine(),
  ];
}

// ============= DISE ÑO DEL SISTEMA =============
function buildDiseno() {
  return [
    heading1('4. Diseño del sistema'),

    heading2('4.1. Arquitectura del software'),
    p([
      'La aplicación sigue una arquitectura monolítica organizada en capas siguiendo el patrón MVC ',
      '(Modelo-Vista-Controlador) con una capa adicional de servicios para la lógica de negocio. ',
      'Esta decisión se tomó buscando claridad estructural, facilidad de aprendizaje y separación ',
      'de responsabilidades, priorizando la mantenibilidad sobre la escalabilidad horizontal.',
    ]),
    p([boldRun('Capa de rutas: '), 'Define los endpoints de la aplicación y los asigna a los controladores correspondientes. ' +
      'Se organiza en 15 archivos de rutas agrupados por dominio funcional.']),
    p([boldRun('Capa de controladores: '), 'Recibe las peticiones HTTP, invoca a los servicios y renderiza las vistas EJS. ' +
      'Se compone de 19 controladores, uno por cada dominio de negocio.']),
    p([boldRun('Capa de servicios: '), 'Contiene la lógica de negocio. Los controladores no acceden directamente a ' +
      'los modelos, sino que delegan en los servicios, que orquestan las operaciones necesarias. ' +
      'Se compone de 16 servicios.']),
    p([boldRun('Capa de modelos: '), 'Encapsula el acceso a datos mediante consultas SQL parametrizadas contra PostgreSQL. ' +
      'Cada modelo expone funciones asíncronas que devuelven promesas. Se compone de 13 modelos.']),
    p([boldRun('Capa de validadores: '), 'Define reglas de validación de entrada usando express-validator. ' +
      'Se compone de 10 conjuntos de validadores, uno por dominio.']),
    p([boldRun('Capa de vistas: '), 'Plantillas EJS con layouts y partials reutilizables, organizadas por módulo. ' +
      'Utilizan el sistema de diseño Nord integrado con Tailwind CSS y daisyUI.']),
    p([boldRun('Middleware transversal: '), 'Autenticación, control de acceso por roles, protección CSRF, ' +
      'mensajes flash, variables locales para las vistas y manejo global de errores.']),
    emptyLine(),
    p([
      'El flujo típico de una petición es: el cliente envía una solicitud HTTP → el middleware de sesión ',
      'verifica la autenticación → el middleware de roles comprueba los permisos → el validador verifica ',
      'los datos de entrada → el controlador recibe la petición → invoca al servicio correspondiente → ',
      'el servicio aplica la lógica de negocio y consulta al modelo → el modelo ejecuta la consulta SQL → ',
      'el controlador recibe los datos y renderiza la vista EJS → el HTML se envía al cliente.',
    ]),

    heading2('4.2. Diseño de la base de datos'),
    p([
      'La base de datos se ha diseñado sobre PostgreSQL y se gestiona mediante un historial de 25 migraciones ',
      'SQL versionadas, almacenadas en el directorio supabase/migrations/. Cada migración es una transacción ',
      'atómica que puede aplicarse de forma reproducible en cualquier entorno.',
    ]),
    p([boldRun('Tablas principales:')]),
    emptyLine(),
    simpleTable(
      ['Tabla', 'Descripción', 'Columnas clave'],
      [
        ['users', 'Usuarios del sistema', 'id, full_name, username, email, password_hash, role, is_active'],
        ['incidents', 'Incidencias del centro', 'id, title, description, location, priority, status, created_by'],
        ['announcements', 'Comunicados internos', 'id, title, content, author_id, notification_version'],
        ['conversations', 'Conversaciones de mensajería', 'id, type, name, private_key, created_by, is_closed'],
        ['conversation_participants', 'Participantes en conversaciones', 'conversation_id, user_id, is_admin, archived_at'],
        ['messages', 'Mensajes', 'id, conversation_id, sender_id, content, message_type'],
        ['general_events', 'Eventos globales del centro', 'id, title, event_date, start_time, end_time, event_type'],
        ['personal_events', 'Eventos personales', 'id, user_id, title, event_date, start_time, end_time'],
        ['schedule_blocks', 'Bloques de horario docente', 'id, user_id, day_of_week, start_time, end_time, group_name'],
        ['academic_years', 'Cursos escolares', 'id, name, start_date, end_date, status'],
        ['academic_stages', 'Etapas educativas', 'id, academic_year_id, code, name'],
        ['academic_levels', 'Niveles educativos', 'id, academic_year_id, stage_id, code, name'],
        ['academic_config_groups', 'Grupos/clases', 'id, academic_year_id, level_id, name, capacity, shift'],
        ['academic_catalog_subjects', 'Catálogo de asignaturas', 'id, code, name, kind, weekly_hours_ref'],
        ['academic_subject_offerings', 'Ofertas de asignaturas', 'id, academic_year_id, level_id, subject_id'],
        ['teaching_assignments', 'Asignaciones docentes', 'id, teacher_id, group_id, subject_id'],
        ['students', 'Alumnos', 'id, first_name, last_name, birth_date, document_id'],
        ['evaluation_categories', 'Categorías de evaluación', 'id, assignment_id, name, weight'],
        ['evaluation_tasks', 'Actividades evaluables', 'id, assignment_id, task_type, title, max_score'],
        ['student_grades', 'Calificaciones', 'id, task_id, student_id, score'],
        ['attendance_sessions', 'Sesiones de asistencia', 'id, assignment_id, session_date'],
        ['attendance_records', 'Registros de asistencia', 'id, session_id, student_id, status'],
        ['parts', 'Partes disciplinarios', 'id, student_id, part_type, title, status'],
        ['center_settings', 'Configuración del centro', 'id, center_name, colores modo claro y oscuro'],
      ],
      { weights: [22, 23, 55] }
    ),
    emptyLine(),
    p([
      'Se han creado índices sobre las columnas más consultadas (roles de usuario, estados de incidencia, ',
      'fechas de eventos, claves foráneas) para optimizar el rendimiento de las consultas más frecuentes. ',
      'Las relaciones entre tablas se implementan mediante claves foráneas con políticas de eliminación ',
      'en cascada o restricción según la semántica de cada relación.',
    ]),

    heading2('4.3. Diseño de la interfaz de usuario'),
    p([
      'La interfaz se ha construido con un enfoque de backoffice profesional, priorizando la claridad, la ',
      'consistencia visual y la usabilidad diaria. Se utiliza el tema Nord de daisyUI como base, extendido ',
      'con una paleta de colores personalizada que garantiza una identidad visual propia.',
    ]),
    p([boldRun('Sistema de diseño Nord: '), 'Define tokens de color para fondos, superficies, texto, bordes, ' +
      'acentos y estados semánticos (éxito, advertencia, error, información). Incluye soporte para modo oscuro ' +
      '(tema Night) con toggle en la cabecera.']),
    p([boldRun('Paleta premium personalizada: '), 'Colores de marca (ink #142235, brand #275d8f, accent #168a66) ' +
      'que se aplican consistentemente en toda la interfaz.']),
    p([boldRun('Componentes reutilizables: '), 'Tarjetas de estadísticas, badges de estado, tablas de datos, ' +
      'formularios, modales de confirmación, mensajes flash y barras de navegación.']),
    p([boldRun('Layout: '), 'Barra lateral de navegación con gradiente, barra superior con notificaciones y ' +
      'perfil de usuario, área de contenido principal con espaciado generoso. Adaptación responsive con ' +
      'Tailwind CSS.']),
  ];
}

// ============= TECNOLOG ÍAS =============
function buildTecnologias() {
  return [
    heading1('5. Tecnologías utilizadas'),

    heading2('5.1. Backend'),
    emptyLine(),
    simpleTable(
      ['Tecnología', 'Versión', 'Propósito'],
      [
        ['Node.js', '≥ 18', 'Entorno de ejecución JavaScript del lado del servidor'],
        ['Express.js', '^4.21.2', 'Framework web para enrutamiento, middleware y gestión de peticiones HTTP'],
        ['EJS', '^3.1.10', 'Motor de plantillas para generar vistas HTML dinámicas en el servidor'],
        ['express-ejs-layouts', '^2.5.1', 'Soporte de layouts reutilizables para las vistas EJS'],
        ['express-session', '^1.18.1', 'Gestión de sesiones de usuario'],
        ['connect-pg-simple', '^10.0.0', 'Almacenamiento de sesiones en PostgreSQL'],
        ['express-validator', '^7.2.1', 'Validación de datos de entrada en el lado del servidor'],
        ['multer', '^2.1.1', 'Manejo de subida de archivos (fotos de perfil)'],
      ],
      { weights: [24, 14, 62] }
    ),
    emptyLine(),

    heading2('5.2. Base de datos'),
    emptyLine(),
    simpleTable(
      ['Tecnología', 'Versión', 'Propósito'],
      [
        ['PostgreSQL', '—', 'Sistema de gestión de base de datos relacional (a través de Supabase)'],
        ['pg', '^8.20.0', 'Cliente PostgreSQL nativo para Node.js con soporte de pool de conexiones'],
      ],
      { weights: [24, 14, 62] }
    ),
    emptyLine(),

    heading2('5.3. Frontend'),
    emptyLine(),
    simpleTable(
      ['Tecnología', 'Versión', 'Propósito'],
      [
        ['Tailwind CSS', '^3.4.17', 'Framework CSS de utilidades para diseño rápido y consistente'],
        ['daisyUI', '^5.5.19', 'Biblioteca de componentes para Tailwind CSS (temas Nord y Night)'],
        ['FullCalendar', '^6.1.20', 'Calendario interactivo para la vista de agenda mensual y semanal'],
        ['Chart.js', '^4.5.1', 'Generación de gráficos para el panel de dirección'],
      ],
      { weights: [24, 14, 62] }
    ),
    emptyLine(),

    heading2('5.4. Seguridad'),
    emptyLine(),
    simpleTable(
      ['Tecnología', 'Versión', 'Propósito'],
      [
        ['bcrypt', '^5.1.1', 'Hash de contraseñas con sal integrada'],
        ['helmet', '^8.0.0', 'Cabeceras HTTP de seguridad (CSP, XSS, clickjacking, etc.)'],
      ],
      { weights: [24, 14, 62] }
    ),
    emptyLine(),

    heading2('5.5. Tiempo real'),
    emptyLine(),
    simpleTable(
      ['Tecnología', 'Versión', 'Propósito'],
      [
        ['Pusher', '^5.3.3', 'Servicio de mensajería en tiempo real para notificaciones de chat'],
      ],
      { weights: [24, 14, 62] }
    ),
    emptyLine(),

    heading2('5.6. Herramientas de desarrollo'),
    emptyLine(),
    simpleTable(
      ['Tecnología', 'Versión', 'Propósito'],
      [
        ['nodemon', '^3.1.9', 'Reinicio automático del servidor en desarrollo'],
        ['livereload', '^0.10.3', 'Recarga automática del navegador ante cambios'],
        ['ESLint', '^9.39.4', 'Análisis estático de código JavaScript'],
        ['dotenv', '^16.4.7', 'Carga de variables de entorno desde archivo .env'],
        ['node:test', '—', 'Framework de testing nativo de Node.js para tests de integración'],
      ],
      { weights: [24, 14, 62] }
    ),
    emptyLine(),
  ];
}

// ============= IMPLEMENTACI ÓN =============
function buildImplementacion() {
  return [
    heading1('6. Implementación'),

    heading2('6.1. Estructura del proyecto'),
    p([
      'El proyecto se organiza en una estructura de directorios que refleja la arquitectura en capas descrita. ',
      'El punto de entrada es server.js, que levanta el servidor Express. La configuración principal reside en ',
      'src/app.js, donde se registran los middlewares globales, se configuran las sesiones, se activa CSRF ',
      'y se montan las rutas. A continuación se expone un resumen de la estructura:',
    ]),
    emptyLine(),
    simpleTable(
      ['Directorio', 'Contenido'],
      [
        ['src/config/', 'Configuración de entorno, roles, sesiones y helpers para las vistas'],
        ['src/controllers/', '19 controladores HTTP organizados por dominio funcional'],
        ['src/services/', '16 servicios con la lógica de negocio'],
        ['src/models/', '13 modelos de acceso a datos con consultas SQL parametrizadas'],
        ['src/routes/', '15 archivos de definición de rutas Express'],
        ['src/validators/', '10 conjuntos de reglas de validación con express-validator'],
        ['src/middleware/', 'Middleware de autenticación, roles, CSRF, flash, locals y errores'],
        ['src/views/', 'Vistas EJS organizadas por módulo con layouts y partials'],
        ['src/public/', 'Recursos estáticos: CSS (Tailwind + estilos propios), JS del cliente e imágenes'],
        ['supabase/migrations/', '25 migraciones SQL versionadas para la base de datos'],
        ['tests/', 'Suite de 21 tests de integración con node:test'],
        ['docs/', 'Documentación viva del proyecto por módulos y áreas'],
        ['scripts/', 'Scripts auxiliares como el generador del presente documento'],
      ],
      { weights: [24, 76] }
    ),
    emptyLine(),

    heading2('6.2. Autenticación y control de acceso'),
    p([
      'El sistema de autenticación se implementa mediante sesiones del lado del servidor almacenadas en PostgreSQL ',
      'a través de connect-pg-simple. En el inicio de sesión, el controlador auth.controller.js recibe las credenciales, ',
      'las valida contra la base de datos usando bcrypt.compare() y, si son correctas, regenera la sesión ',
      'y almacena los datos del usuario. Las contraseñas nunca se almacenan en texto plano; se utiliza bcrypt ',
      'con un coste de 10 rondas de sal.',
    ]),
    p([
      'El middleware auth.middleware.js protege todas las rutas privadas verificando la existencia de ',
      'req.session.user. El middleware role.middleware.js añade una capa adicional que comprueba el rol ',
      'del usuario (admin, profesor, secretaria) antes de permitir el acceso a rutas restringidas. ',
      'Adicionalmente, existe un mecanismo de rehidratación de la sesión contra la base de datos para ',
      'evitar que sesiones obsoletas tras un reseed sigan siendo válidas.',
    ]),
    p([
      'El control de acceso a nivel de funcionalidad es más fino que a nivel de ruta: dentro de cada ',
      'servicio se comprueba si el usuario tiene permiso para realizar la operación concreta. Por ejemplo, ',
      'solo el autor de un comunicado puede editarlo, y solo un administrador puede eliminarlo.',
    ]),

    heading2('6.3. Dashboard'),
    p([
      'El dashboard (dashboard.controller.js + dashboard.model.js) agrega información de cuatro fuentes ',
      'distintas mediante Promise.all para cargar en paralelo: últimos 6 comunicados, 6 incidencias relevantes ',
      '(abiertas, en proceso o propias recientes), la agenda del día actual (eventos personales, globales y ',
      'bloques de horario docente en una ventana de 4 horas) y las 5 conversaciones pendientes de respuesta. ',
      'Los eventos de la agenda se ordenan cronológicamente y se filtran los ya finalizados.',
    ]),

    heading2('6.4. Gestión de usuarios'),
    p([
      'El módulo de usuarios (user.controller.js + user.service.js + user.model.js) implementa un CRUD ',
      'completo con filtrado, búsqueda y estadísticas. El modelo consulta dinámicamente las columnas disponibles ',
      'en la tabla users para adaptarse a migraciones que añadan nuevas columnas (como can_view_management_dashboard). ',
      'La edición incluye reglas de negocio como la imposibilidad de que un usuario se desactive a sí mismo ',
      'o se cambie su propio rol de administrador.',
    ]),
    p([
      'Las fotos de perfil se gestionan mediante multer para la subida del archivo, image-size para validar ',
      'las dimensiones, y se almacenan como datos binarios (base64) en la tabla users. Se sirven a través ',
      'de una ruta dedicada con caché de un año (Cache-Control: immutable).',
    ]),

    heading2('6.5. Configuración académica'),
    p([
      'Este es el módulo más complejo del sistema. La configuración académica se gestiona mediante un wizard ',
      'que guía al administrador paso a paso en la creación de un nuevo curso escolar. El flujo incluye:',
    ]),
    p(['1. Definición del curso (nombre, fechas de inicio y fin, curso base del que copiar).']),
    p(['2. Configuración de etapas educativas (ESO, Bachillerato, FP Básica, etc.).']),
    p(['3. Definición de niveles dentro de cada etapa (1º ESO, 2º ESO, etc.).']),
    p(['4. Creación de grupos/clases con capacidad y turno (mañana/tarde/mixto).']),
    p(['5. Selección de asignaturas del catálogo y configuración de horas semanales.']),
    p(['6. Asignación de profesorado a grupos y asignaturas.']),
    p(['7. Configuración de horarios con franjas, aulas y detección de conflictos.']),
    p(['8. Checklist de auditoría y cambio de estado del curso.']),
    p([
      'El controlador y el servicio de configuración académica son los archivos más extensos del proyecto. ',
      'Gestionan la lógica de clonación de cursos (herencia de estructura de un año a otro), la validación ',
      'de restricciones de integridad (no se puede eliminar una etapa si tiene niveles asociados, etc.) ',
      'y la detección de conflictos horarios (solapamiento de franjas para un mismo grupo o profesor).',
    ]),

    heading2('6.6. Workspace académico docente'),
    p([
      'El workspace docente (academic.controller.js + academic.service.js + academic.model.js) constituye ',
      'el espacio de trabajo diario del profesorado. Se accede a través de un selector de curso y asignatura ',
      'que persiste la selección sin recargar la página completa. Una vez seleccionada la clase, el profesor ',
      'dispone de varias secciones:',
    ]),
    p([boldRun('Resumen: '), 'Vista general de la clase con estadísticas de alumnado, actividades y asistencia.']),
    p([boldRun('Alumnado: '), 'Listado de alumnos del grupo con posibilidad de acceder a su ficha.']),
    p([boldRun('Actividades evaluables: '), 'Creación y gestión de tareas, exámenes, proyectos, prácticas y pruebas orales, ' +
      'con fechas, puntuaciones máximas y vinculación a categorías de evaluación.']),
    p([boldRun('Calificaciones: '), 'Matriz alumno-actividad para introducir y visualizar notas, con cálculo ' +
      'automático de medias ponderadas según el modelo de evaluación configurado.']),
    p([boldRun('Asistencia: '), 'Registro de sesiones de clase con toma de asistencia individual ' +
      '(presente, ausente, retraso, justificado) y notas asociadas.']),
    p([boldRun('Configuración: '), 'Definición del modelo de evaluación: categorías (ej. exámenes 60%, prácticas 40%) ' +
      'con sus pesos respectivos.']),
    p([
      'El módulo mantiene compatibilidad con rutas legacy (basadas en assignments) mediante redirección ',
      'interna, garantizando que los enlaces antiguos sigan funcionando durante la transición al nuevo ' +
      'modelo basado en clases (classId).',
    ]),

    heading2('6.7. Registro de alumnos'),
    p([
      'El módulo de Registro de Alumnos (student-registry.controller.js + student-registry.service.js) ',
      'se diseñó como un módulo independiente para el trabajo diario de Secretaría, separándolo del ',
      'flujo de configuración académica. Implementa un flujo completo de gestión del ciclo de vida del alumno:',
    ]),
    p([boldRun('Alta inicial: '), 'Creación de la ficha del alumno con datos personales ampliados (fecha de nacimiento, ' +
      'documento identificativo, teléfono, email, observaciones) y asignación a un curso y grupo existentes.']),
    p([boldRun('Ficha individual: '), 'Vista detallada con todos los datos, estado actual, e histórico de movimientos ' +
      'administrativos (altas, bajas, traslados) con actor, fecha, curso y motivo.']),
    p([boldRun('Movimientos: '), 'Registro de baja (salida del centro) y traslado (cambio de grupo) desde la propia ficha, ' +
      'con validación de que no existan movimientos activos conflictivos.']),
    p([boldRun('Archivado lógico: '), 'Sustituye al borrado físico. La ficha archivada queda en modo solo lectura. ' +
      'No se puede archivar mientras haya un movimiento activo en el curso. La reactivación devuelve la ficha ' +
      'al estado operativo sin crear un movimiento automáticamente.']),
    p([boldRun('Exportación: '), 'Ficha imprimible en formato de trabajo y exportación del listado filtrado a CSV.']),
    p([boldRun('Validación: '), 'Control de duplicados por documento, asignación solo a grupos existentes, ' +
      'y bloqueo de operaciones sobre fichas archivadas.']),

    heading2('6.8. Calendario'),
    p([
      'El módulo de calendario (calendar.controller.js + calendar.service.js) integra FullCalendar para ',
      'proporcionar una experiencia de agenda completa. Se compone de varios subcomponentes:',
    ]),
    p([boldRun('Agenda unificada: '), 'Combina en una misma vista los eventos personales del usuario, los eventos ' +
      'globales del centro y los bloques de horario docente. Los eventos globales se muestran en azul y los ' +
      'personales en verde.']),
    p([boldRun('Preferencias persistentes: '), 'Las preferencias de visualización (mostrar/ocultar eventos globales, ' +
      'vista por defecto mensual o semanal) se almacenan tanto en la sesión como en la base de datos ' +
      '(tabla user_calendar_preferences) mediante upsert.']),
    p([boldRun('Creación rápida: '), 'Formulario integrado en el calendario para crear eventos sin salir de la vista. ' +
      'Los permisos determinan qué tipos de evento puede crear cada rol.']),
    p([boldRun('Horario docente: '), 'Vista semanal con los bloques de clase del profesor, mostrando grupo, ' +
      'asignatura y aula para cada franja horaria.']),

    heading2('6.9. Comunicados'),
    p([
      'Los comunicados (announcement.controller.js + announcement.service.js) implementan un sistema de ',
      'publicación de anuncios con seguimiento de lectura. Cada comunicado tiene un notification_version ',
      'que se incrementa al editar si se solicita notificar el cambio. La tabla announcement_reads registra ',
      'la última versión vista por cada usuario, permitiendo mostrar indicadores de «Nuevo» o «Actualizado» ',
      'en el listado. La edición está restringida al autor y la eliminación solo al rol administrador.',
    ]),

    heading2('6.10. Mensajería en tiempo real'),
    p([
      'La mensajería (chat.controller.js + chat.service.js + chat.model.js) es uno de los módulos más ',
      'elaborados del sistema. Soporta dos tipos de conversación: privadas (entre dos usuarios) y grupales. ',
      'Las conversaciones privadas se identifican mediante una clave única (private_key) compuesta por los ',
      'IDs de los dos participantes ordenados, garantizando que solo pueda existir una conversación privada ',
      'entre dos usuarios.',
    ]),
    p([
      'La integración con Pusher permite el envío y recepción de mensajes en tiempo real sin recarga de página. ',
      'Cuando un usuario envía un mensaje, el frontend intercepta el formulario y realiza una petición fetch ',
      'con cabecera Accept: application/json. El backend guarda el mensaje, responde con JSON y publica ',
      'un evento message:new en los canales privados de los destinatarios. Un popup interno global aparece ',
      'en cualquier página cuando se recibe un mensaje nuevo.',
    ]),
    p([
      'Los grupos incluyen funcionalidades avanzadas de moderación: los administradores pueden añadir ',
      'o eliminar participantes, promover o revocar a otros administradores, transferir la propiedad, ',
      'cerrar el grupo (solo lectura) y reabrirlo. Cada usuario puede archivar conversaciones de forma ',
      'independiente (el archivado es por usuario, no global).',
    ]),

    heading2('6.11. Incidencias'),
    p([
      'El módulo de incidencias (incident.controller.js + incident.service.js) implementa un flujo de trabajo ',
      'con tres estados (abierta, en proceso, resuelta) y cuatro niveles de prioridad con SLA asociados. ',
      'La interfaz proporciona señales visuales codificadas por colores para identificar rápidamente ',
      'incidencias urgentes, vencidas (fuera de SLA), atascadas (sin cambios recientes) y sin responsable ',
      'asignado. El historial de cambios y asignaciones queda registrado en la tabla incident_assignment_history.',
    ]),

    heading2('6.12. Partes disciplinarios'),
    p([
      'Los partes (part.controller.js + part.service.js) permiten al profesorado registrar incidencias ',
      'disciplinarias del alumnado, clasificadas por tipo (conducta, convivencia, retraso, tareas, otro). ',
      'Cada parte incluye título, descripción detallada y medidas adoptadas. El flujo de estados (pendiente, ',
      'revisado, cerrado) se audita en la tabla part_history, que registra cada transición con el actor, ',
      'las marcas de tiempo y los estados de origen y destino.',
    ]),

    heading2('6.13. Panel de dirección'),
    p([
      'El panel de dirección (management-dashboard.controller.js + management-dashboard.service.js) proporciona ',
      'una vista agregada para el equipo directivo. Incluye métricas numéricas de los principales indicadores ',
      'del centro, un gráfico de araña (Chart.js) con el rendimiento académico por asignatura, distribución ',
      'del alumnado por curso y grupo, y un resumen del estado operativo. El acceso está controlado por ',
      'el flag can_view_management_dashboard en la tabla users.',
    ]),

    heading2('6.14. Configuración del centro'),
    p([
      'El módulo de configuración del centro (center-settings.controller.js + center-settings.service.js) ',
      'permite personalizar la identidad visual de toda la aplicación. Los administradores pueden modificar ',
      'el nombre del centro, el subtítulo de la barra lateral, la etiqueta de la pantalla de inicio de sesión, ',
      'el logotipo y el favicon. Además, se expone un editor completo de la paleta de colores para los temas ',
      'claro y oscuro, con 18 variables de color por tema que se aplican como propiedades CSS personalizadas.',
    ]),

    heading2('6.15. Adaptador de base de datos'),
    p([
      'Un aspecto técnico destacable es el adaptador de base de datos implementado en src/database/connection.js. ',
      'Proporciona una interfaz uniforme con métodos get(), all(), run() y exec() que envuelven el pool de pg. ',
      'Incluye un mecanismo de conversión de placeholders de signo de interrogación (?) al formato $1, $2... ',
      'de PostgreSQL. También implementa transacciones mediante un callback que recibe un cliente dedicado, ',
      'ejecutando BEGIN, COMMIT y ROLLBACK automáticamente. La configuración de tipos (types.setTypeParser) ',
      'garantiza que los enteros grandes se devuelvan como Number en lugar de string.',
    ]),
  ];
}

// ============= SEGURIDAD =============
function buildSeguridad() {
  return [
    heading1('7. Seguridad'),

    heading2('7.1. Protección de credenciales'),
    p([
      'Todas las contraseñas se almacenan hasheadas con bcrypt utilizando un coste de 10 rondas. ',
      'En ningún momento se almacenan o transmiten contraseñas en texto plano. La verificación se realiza ',
      'mediante bcrypt.compare() en el servicio de autenticación.',
    ]),

    heading2('7.2. Gestión de sesiones'),
    p([
      'Las sesiones se almacenan en PostgreSQL a través de connect-pg-simple, lo que garantiza su persistencia ',
      'incluso tras reinicios del servidor. Las cookies de sesión se configuran con los flags httpOnly ',
      '(inaccesible desde JavaScript), SameSite=Lax (protección contra CSRF básico) y secure en producción ',
      '(solo transmitidas por HTTPS). La regeneración de sesión tras el login previene ataques de fijación ',
      'de sesión.',
    ]),

    heading2('7.3. Protección CSRF'),
    p([
      'Todas las rutas que realizan operaciones de modificación (POST, PUT, PATCH, DELETE) están protegidas ',
      'contra Cross-Site Request Forgery. El middleware csrf.middleware.js genera un token único por sesión ',
      'que debe incluirse en cada formulario (campo oculto _csrf) y en cada petición fetch (cabecera X-CSRF-Token). ',
      'Los tests de integración verifican que las peticiones sin token son rechazadas.',
    ]),

    heading2('7.4. Cabeceras de seguridad'),
    p([
      'Helmet configura automáticamente múltiples cabeceras HTTP de seguridad: Content-Security-Policy ',
      '(restringe fuentes de scripts, estilos e imágenes), X-Content-Type-Options (previene MIME sniffing), ',
      'X-Frame-Options (previene clickjacking), Strict-Transport-Security (fuerza HTTPS) y X-XSS-Protection. ',
      'La CSP se ha configurado para permitir las conexiones necesarias con Pusher y los recursos inline ',
      'que aún utiliza la aplicación.',
    ]),

    heading2('7.5. Control de acceso'),
    p([
      'El acceso a cada ruta está protegido por dos capas: el middleware de autenticación (requireAuth) ',
      'que verifica que el usuario ha iniciado sesión, y el middleware de roles (requireRole) que comprueba ',
      'que el rol del usuario está entre los permitidos para esa ruta. Adicionalmente, muchos servicios ',
      'realizan comprobaciones de propiedad (por ejemplo, solo el creador de un evento personal puede ',
      'modificarlo o eliminarlo).',
    ]),

    heading2('7.6. Otras medidas'),
    p([boldRun('Variables de entorno: '), 'Toda la configuración sensible (URL de base datos, secreto de sesión, ' +
      'claves de Pusher) se externaliza en variables de entorno, nunca en el código.']),
    p([boldRun('Validación de entrada: '), 'express-validator sanitiza y valida todos los datos recibidos del cliente ' +
      'antes de que lleguen a la capa de negocio.']),
    p([boldRun('Manejo de errores: '), 'El middleware global de errores captura las excepciones no controladas ' +
      'y devuelve páginas de error genéricas sin exponer detalles internos en producción.']),
  ];
}

// ============= PRUEBAS =============
function buildPruebas() {
  return [
    heading1('8. Pruebas'),

    heading2('8.1. Estrategia de testing'),
    p([
      'La estrategia de calidad se basa en tests de integración HTTP reales que levantan la aplicación ',
      'completa contra una base de datos PostgreSQL de pruebas. Esto garantiza que los tests validen ',
      'el sistema en condiciones muy cercanas a la realidad, incluyendo la seguridad (sesiones, CSRF) ',
      'y la interacción entre capas.',
    ]),

    heading2('8.2. Suite de tests'),
    p([
      'La suite se compone de 21 archivos de test ejecutados con el runner nativo de Node.js (node:test) ',
      'en modo secuencial (--test-concurrency=1) y sin aislamiento entre tests (--test-isolation=none) ',
      'para reutilizar la misma instancia del servidor y las mismas sesiones.',
    ]),
    emptyLine(),
    simpleTable(
      ['Archivo de test', 'Área cubierta'],
      [
        ['auth-permissions.test.js', 'Inicio de sesión, cierre de sesión y protección de rutas privadas'],
        ['user-management-direction-flag.test.js', 'Gestión del flag de panel de dirección en usuarios'],
        ['management-dashboard-permissions.test.js', 'Permisos de acceso al panel de dirección'],
        ['form-validations.test.js', 'Validaciones 422 en formularios sensibles'],
        ['incidents-permissions-history.test.js', 'Flujo de incidencias, permisos e historial'],
        ['announcements.test.js', 'Happy path completo de comunicados'],
        ['dashboard-notifications-endpoint.test.js', 'Endpoint de notificaciones del dashboard'],
        ['parts-workflow.test.js', 'Flujo completo de partes disciplinarios'],
        ['chat-groups-management.test.js', 'Gestión de grupos en mensajería'],
        ['chat-archive-per-user.test.js', 'Archivado de conversaciones por usuario'],
        ['chat-search-filters.test.js', 'Búsqueda y filtros en mensajería'],
        ['calendar-preferences-persistence.test.js', 'Persistencia de preferencias de calendario'],
        ['calendar-quick-create-permissions.test.js', 'Permisos de creación rápida en calendario'],
        ['academic-workspace-flows.test.js', 'Flujos del workspace académico docente'],
        ['student-registry-happy-path.test.js', 'Happy path completo de registro de alumnos'],
        ['center-settings-admin.test.js', 'Configuración del centro por administrador'],
        ['academic-config-permissions.test.js', 'Permisos de acceso a configuración académica'],
        ['academic-config-courses-crud.test.js', 'CRUD de cursos en configuración académica'],
        ['academic-config-deletion-guards.test.js', 'Guardas de borrado en configuración académica'],
        ['academic-config-structure-deletion-guards.test.js', 'Guardas de borrado en estructura académica'],
        ['academic-config-wizard-flow.test.js', 'Flujo completo del wizard de configuración'],
      ],
      { weights: [42, 58] }
    ),
    emptyLine(),

    heading2('8.3. Helpers de integración'),
    p([
      'El archivo tests/helpers/integration-helpers.js proporciona utilidades compartidas para los tests: ',
      'la clase SessionClient encapsula las cookies de sesión y el token CSRF, reutilizándolos ',
      'automáticamente en cada petición para no saltarse la seguridad real. Incluye métodos para ',
      'iniciar sesión, crear usuarios temporales, obtener contextos de matrícula editables y limpiar ',
      'los datos creados durante el test.',
    ]),

    heading2('8.4. Otros comandos de validación'),
    p([boldRun('Smoke test de PostgreSQL: '), 'npm run smoke:postgres ejecuta un recorrido amplio entre módulos ' +
      'para verificar la integridad de la base de datos y los datos de demo.']),
    p([boldRun('Healthcheck: '), 'GET /health devuelve estado JSON de la aplicación y comprobación de conexión ' +
      'a la base de datos.']),
    p([boldRun('Linting: '), 'npm run lint ejecuta ESLint para verificar la calidad del código JavaScript.']),
  ];
}

// ============= DESPLIEGUE =============
function buildDespliegue() {
  return [
    heading1('9. Despliegue'),

    heading2('9.1. Modelo de despliegue'),
    p([
      'La aplicación está diseñada para ejecutarse en una VPS Linux con la siguiente arquitectura: ',
      'Node.js como runtime de la aplicación, PostgreSQL en Supabase como base de datos gestionada, ',
      'systemd como gestor de procesos, Nginx como reverse proxy y terminación HTTPS, ',
      'y Let\'s Encrypt para los certificados SSL/TLS.',
    ]),

    heading2('9.2. Preparación de la base de datos'),
    p([
      'Las 25 migraciones SQL almacenadas en supabase/migrations/ se aplican secuencialmente para ',
      'construir el esquema completo. No se utiliza npm run seed en producción, ya que este comando ',
      'borra todos los datos y los recrea con valores de demostración. En su lugar, el primer usuario ',
      'administrador se crea manualmente tras aplicar las migraciones.',
    ]),

    heading2('9.3. Configuración del servidor'),
    p([
      'En la VPS se instalan Node.js 18+, git, nginx y certbot. El código se despliega mediante ',
      'git clone/pull. Las dependencias se instalan con npm ci y los estilos se compilan con ',
      'npm run css:build. El proceso se gestiona con un servicio systemd que arranca automáticamente ',
      'al iniciar la máquina y se reinicia si falla.',
    ]),
    p([
      'Nginx se configura para escuchar en los puertos 80 y 443, redirigir HTTP a HTTPS, y hacer ',
      'proxy inverso hacia http://127.0.0.1:3000 con las cabeceras X-Forwarded-For y X-Forwarded-Proto. ',
      'El puerto 3000 no se expone a Internet.',
    ]),

    heading2('9.4. Variables de entorno en producción'),
    emptyLine(),
    simpleTable(
      ['Variable', 'Valor en producción'],
      [
        ['NODE_ENV', 'production'],
        ['PORT', '3000'],
        ['SESSION_SECRET', 'Secreto largo generado aleatoriamente'],
        ['DATABASE_URL', 'Cadena de conexión a Supabase PostgreSQL'],
        ['DATABASE_SSL', 'true'],
        ['TRUST_PROXY', 'true'],
        ['SESSION_COOKIE_SECURE', 'auto'],
        ['PUSHER_*', 'Credenciales de Pusher para mensajería en tiempo real'],
      ],
      { weights: [32, 68] }
    ),
    emptyLine(),

    heading2('9.5. Flujo de actualización'),
    p([
      'Para actualizaciones sin cambios de base de datos: git pull, npm ci, npm run css:build, ',
      'systemctl restart tfgpp. Para actualizaciones con cambios de esquema: aplicar primero la migración, ',
      'luego desplegar el código y reiniciar. Se mantiene siempre la capacidad de hacer rollback al ',
      'commit anterior.',
    ]),
  ];
}

// ============= CONCLUSIONES =============
function buildConclusiones() {
  return [
    heading1('10. Conclusiones'),

    heading2('10.1. Resultados obtenidos'),
    p([
      'Se ha desarrollado con éxito una aplicación web completa para la gestión interna de un centro ',
      'educativo. El sistema integra trece módulos funcionales —desde la autenticación hasta la configuración ',
      'visual del centro— que cubren las necesidades operativas del personal docente, administrativo y directivo.',
    ]),
    p([
      'La arquitectura en capas (rutas → controladores → servicios → modelos → validadores) ha demostrado ser ',
      'efectiva para mantener la separación de responsabilidades y facilitar el desarrollo incremental. ',
      'El historial de 25 migraciones SQL garantiza la trazabilidad completa de la evolución del esquema ',
      'de base de datos. La suite de 21 tests de integración proporciona una red de seguridad que permite ',
      'realizar cambios con confianza.',
    ]),
    p([
      'La integración de tecnologías como FullCalendar para la agenda, Pusher para la mensajería en tiempo ',
      'real y Chart.js para los gráficos de dirección demuestra la capacidad del stack elegido (Node.js + ',
      'Express + EJS + PostgreSQL) para construir una aplicación profesional sin depender de frameworks ',
      'frontend pesados.',
    ]),

    heading2('10.2. Dificultades encontradas'),
    p([
      'La principal dificultad técnica fue la gestión de la complejidad del módulo de configuración académica, ',
      'cuyo controlador y servicio superan las 3.000 líneas cada uno. La decisión de mantener un wizard ',
      'como flujo principal obligó a manejar múltiples estados, validaciones cruzadas y dependencias entre ',
      'entidades (etapas, niveles, grupos, asignaturas, docencia, horarios). Una futura refactorización ',
      'hacia controladores y servicios más pequeños por subdominio mejoraría la mantenibilidad.',
    ]),
    p([
      'Otra dificultad relevante fue la implementación de la mensajería en tiempo real en un entorno ',
      'serverless (Vercel). La solución adoptada con Pusher resultó efectiva, pero requirió un diseño ',
      'cuidadoso para evitar estado en memoria del servidor y garantizar la compatibilidad con el ',
      'comportamiento tradicional de formularios HTML como fallback.',
    ]),

    heading2('10.3. Líneas futuras'),
    p([
      'El sistema se encuentra en un estado funcionalmente maduro para su uso interno, pero se identifican ',
      'varias líneas de evolución con alto valor potencial:',
    ]),
    p([boldRun('Informes y exportaciones avanzadas: '), 'Boletines de notas en PDF, actas de evaluación, ' +
      'informes de asistencia y partes disciplinarios exportables.']),
    p([boldRun('Evaluación por competencias y rúbricas: '), 'Evolucionar el modelo de evaluación actual ' +
      '(categorías ponderadas) hacia rúbricas reutilizables y evaluación competencial.']),
    p([boldRun('Panel de dirección avanzado: '), 'Indicadores transversales de absentismo, rendimiento ' +
      'académico, carga docente y evolución temporal con gráficos interactivos.']),
    p([boldRun('Portal para familias y alumnado: '), 'Extender el sistema con un portal externo de consulta ' +
      'que permita a las familias ver comunicados, calificaciones, asistencia y calendario.']),
    p([boldRun('Integraciones externas: '), 'Conexión con Google Calendar (ICS), Google Classroom, importación/exportación ' +
      'masiva de datos y API REST pública.']),
    p([boldRun('Mejoras de arquitectura: '), 'Refactorización de los controladores y servicios de mayor tamaño, ' +
      'abstracción de patrones CRUD genéricos y posible migración del frontend a un SPA con Angular.']),
    p([boldRun('Seguridad adicional: '), 'Rate limiting en el login, migración de fotos de perfil a Supabase Storage, ' +
      'endurecimiento progresivo de la CSP eliminando unsafe-inline, y revisión de dependencias con vulnerabilidades.']),
  ];
}

// ============= ANEXOS =============
function buildAnexos() {
  return [
    heading1('Anexo 1: Esquema completo de la base de datos'),

    p([boldRun('Tablas del sistema (25 migraciones):')]),
    emptyLine(),

    p([boldRun('users'), ' — Usuarios del sistema con roles (admin, profesor, secretaria), estado de activación, ' +
      'foto de perfil y flag de acceso al panel de dirección.']),
    p([boldRun('user_sessions'), ' — Almacén de sesiones para connect-pg-simple.']),
    p([boldRun('incidents'), ' — Incidencias del centro con prioridad, estado, ubicación, responsable e historial.']),
    p([boldRun('announcements'), ' — Comunicados internos con versionado de notificaciones.']),
    p([boldRun('announcement_reads'), ' — Registro de lectura de comunicados por usuario.']),
    p([boldRun('conversations'), ' — Conversaciones de mensajería (privadas y grupales).']),
    p([boldRun('conversation_participants'), ' — Participantes, administradores y estado de archivado por usuario.']),
    p([boldRun('messages'), ' — Mensajes con tipo (usuario o sistema).']),
    p([boldRun('general_events'), ' — Eventos globales del centro visibles para todos.']),
    p([boldRun('personal_events'), ' — Eventos privados de cada usuario.']),
    p([boldRun('schedule_blocks'), ' — Bloques de horario docente semanal.']),
    p([boldRun('user_calendar_preferences'), ' — Preferencias de visualización del calendario por usuario.']),
    p([boldRun('academic_years'), ' — Cursos escolares con estado y trazabilidad.']),
    p([boldRun('academic_stages'), ' — Etapas educativas dentro de un curso.']),
    p([boldRun('academic_levels'), ' — Niveles dentro de cada etapa.']),
    p([boldRun('academic_config_groups'), ' — Grupos o clases con capacidad y turno.']),
    p([boldRun('academic_catalog_subjects'), ' — Catálogo maestro de asignaturas.']),
    p([boldRun('academic_subject_offerings'), ' — Asignaturas ofertadas en un curso y nivel.']),
    p([boldRun('teaching_assignments'), ' — Asignación de profesor a grupo y asignatura.']),
    p([boldRun('students'), ' — Alumnos con datos personales ampliados y archivado lógico.']),
    p([boldRun('group_students'), ' — Relación entre grupos y alumnos (matrícula).']),
    p([boldRun('evaluation_categories'), ' — Categorías de evaluación con pesos.']),
    p([boldRun('evaluation_tasks'), ' — Actividades evaluables (exámenes, proyectos, etc.).']),
    p([boldRun('student_grades'), ' — Calificaciones de alumnos en actividades.']),
    p([boldRun('attendance_sessions'), ' — Sesiones de toma de asistencia.']),
    p([boldRun('attendance_records'), ' — Registros individuales de asistencia.']),
    p([boldRun('parts'), ' — Partes disciplinarios con tipo y estado.']),
    p([boldRun('part_history'), ' — Historial de cambios en partes.']),
    p([boldRun('center_settings'), ' — Configuración visual del centro (nombre, colores, logos).']),
    emptyLine(),

    heading1('Anexo 2: Manual de instalación'),

    p([boldRun('Requisitos previos:'), ' Node.js 18 o superior, PostgreSQL (local o Supabase), npm.']),
    emptyLine(),
    p([boldRun('1. Clonar el repositorio:')]),
    blockQuote(['git clone <url-del-repositorio> && cd smr-centro-backoffice']),
    emptyLine(),
    p([boldRun('2. Instalar dependencias:')]),
    blockQuote(['npm install']),
    emptyLine(),
    p([boldRun('3. Configurar variables de entorno:')]),
    blockQuote(['Copy-Item .env.example .env  (PowerShell)']),
    p(['Editar el archivo .env con las credenciales de base de datos y el resto de variables.']),
    emptyLine(),
    p([boldRun('4. Compilar estilos CSS:')]),
    blockQuote(['npm run css:build']),
    emptyLine(),
    p([boldRun('5. Inicializar datos de demostración:')]),
    blockQuote(['npm run seed']),
    emptyLine(),
    p([boldRun('6. Iniciar el servidor de desarrollo:')]),
    blockQuote(['npm run dev']),
    p(['La aplicación estará disponible en http://localhost:3000.']),
    emptyLine(),
    p([boldRun('Credenciales de demostración:')]),
    p(['Administrador: admin / Admin1234']),
    p(['Profesor: mlopez / Profesor1234']),
    p(['Secretaría: consultar el seed para credenciales actualizadas.']),
    emptyLine(),
    p([boldRun('Comandos útiles:')]),
    blockQuote(['npm test           — Ejecutar la suite de tests de integración']),
    blockQuote(['npm run lint      — Verificar la calidad del código']),
    blockQuote(['npm run css:watch — Compilar CSS en modo observador']),
    blockQuote(['curl http://localhost:3000/health — Verificar el estado de la aplicación']),
  ];
}

// ============= BIBLIOGRAF ÍA (Vancouver) =============
function buildBibliografia() {
  return [
    heading1('Bibliografía'),
    p([
      'Las referencias se presentan siguiendo las normas de Vancouver.',
    ]),
    emptyLine(),
    p([boldRun('1.'), ' OpenJS Foundation. Node.js [Internet]. San Francisco (CA): OpenJS Foundation; c2025 [citado 20 may 2026]. Disponible en: https://nodejs.org/']),
    p([boldRun('2.'), ' StrongLoop, IBM, y otros colaboradores. Express.js [Internet]. [citado 20 may 2026]. Disponible en: https://expressjs.com/']),
    p([boldRun('3.'), ' PostgreSQL Global Development Group. PostgreSQL [Internet]. [citado 20 may 2026]. Disponible en: https://www.postgresql.org/']),
    p([boldRun('4.'), ' Supabase Inc. Supabase [Internet]. [citado 20 may 2026]. Disponible en: https://supabase.com/']),
    p([boldRun('5.'), ' Wappler G, DeJurnett M, et al. EJS — Embedded JavaScript templates [Internet]. [citado 20 may 2026]. Disponible en: https://ejs.co/']),
    p([boldRun('6.'), ' Tailwind Labs Inc. Tailwind CSS [Internet]. [citado 20 may 2026]. Disponible en: https://tailwindcss.com/']),
    p([boldRun('7.'), ' daisyUI. [Internet]. [citado 20 may 2026]. Disponible en: https://daisyui.com/']),
    p([boldRun('8.'), ' FullCalendar LLC. FullCalendar [Internet]. [citado 20 may 2026]. Disponible en: https://fullcalendar.io/']),
    p([boldRun('9.'), ' Pusher Ltd. Pusher Channels [Internet]. [citado 20 may 2026]. Disponible en: https://pusher.com/channels']),
    p([boldRun('10.'), ' Provos N, Mazières D. A Future-Adaptable Password Scheme. En: Proceedings of the USENIX Annual Technical Conference; 1999. [bcrypt]']),
    p([boldRun('11.'), ' Baldwin A. Helmet.js [Internet]. [citado 20 may 2026]. Disponible en: https://helmetjs.github.io/']),
    p([boldRun('12.'), ' Additio App [Internet]. [citado 20 may 2026]. Disponible en: https://additioapp.com/']),
    p([boldRun('13.'), ' iDoceo [Internet]. [citado 20 may 2026]. Disponible en: https://www.idoceo.net/']),
    p([boldRun('14.'), ' Educamos [Internet]. [citado 20 may 2026]. Disponible en: https://educamos.com/']),
    p([boldRun('15.'), ' Alexia Suite Educativa [Internet]. [citado 20 may 2026]. Disponible en: https://www.alexiaeducaria.com/']),
    p([boldRun('16.'), ' Esemtia [Internet]. [citado 20 may 2026]. Disponible en: https://esemtia.com/']),
    p([boldRun('17.'), ' Clickedu [Internet]. [citado 20 may 2026]. Disponible en: https://clickedu.net/']),
  ];
}

// ============= CONSTRUCCI ÓN DEL DOCUMENTO =============
async function main() {
  console.log('Generando memoria-tfg.docx...');

  const sections = [
    { children: [...buildCover(), pageBreak()], properties: { type: SectionType.NEXT_PAGE } },
    {
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [smallRun('Panel Interno del Centro — Memoria TFG', { italics: true, color: '888888' })],
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ font: FONT, size: SIZE_SMALL, children: [PageNumber.CURRENT], text: '' }),
              ],
            }),
          ],
        }),
      },
      children: [
        new TableOfContents('Índice', {
          hyperlink: true,
          headingStyleRange: '1-3',
        }),
        pageBreak(),
        ...buildIntroduccion(),
        pageBreak(),
        ...buildContexto(),
        pageBreak(),
        ...buildRequisitos(),
        pageBreak(),
        ...buildDiseno(),
        pageBreak(),
        ...buildTecnologias(),
        pageBreak(),
        ...buildImplementacion(),
        pageBreak(),
        ...buildSeguridad(),
        pageBreak(),
        ...buildPruebas(),
        pageBreak(),
        ...buildDespliegue(),
        pageBreak(),
        ...buildConclusiones(),
        pageBreak(),
        ...buildAnexos(),
        pageBreak(),
        ...buildBibliografia(),
      ],
    },
  ];

  const doc = new Document({
    title: 'Panel Interno del Centro — Memoria TFG',
    description: 'Memoria del Trabajo de Fin de Grado. 2º SMR. Formación Profesional Santa Gema.',
    styles: {
      default: {
        document: {
          run: { font: FONT, size: SIZE_BODY },
          paragraph: { spacing: { line: 240 }, alignment: AlignmentType.JUSTIFIED },
        },
        heading1: {
          run: { font: FONT, size: SIZE_HEADING1, bold: true },
          paragraph: { spacing: { before: 480, after: 360 } },
        },
        heading2: {
          run: { font: FONT, size: SIZE_HEADING2, bold: true },
          paragraph: { spacing: { before: 360, after: 240 } },
        },
        heading3: {
          run: { font: FONT, size: SIZE_HEADING3, bold: true },
          paragraph: { spacing: { before: 240, after: 200 } },
        },
      },
    },
    sections: sections.map((section) => ({
      properties: {
        page: {
          size: { width: PAGE_WIDTH, height: PAGE_HEIGHT },
          margin: { top: MARGIN_TOP, bottom: MARGIN_BOTTOM, left: MARGIN_LEFT, right: MARGIN_RIGHT },
        },
        ...(section.properties || {}),
      },
      headers: section.headers,
      footers: section.footers,
      children: section.children,
    })),
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(OUTPUT, buffer);
  console.log(`Documento generado: ${OUTPUT}`);
  console.log('NOTA: Al abrir el .docx en Word, haz clic derecho en el Índice y selecciona "Actualizar campos" para ver la numeración de páginas.');
}

main().catch((err) => {
  console.error('Error al generar el documento:', err);
  process.exit(1);
});
