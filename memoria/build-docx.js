/*
 * Genera la memoria en formato .docx a partir de los ficheros Markdown de memoria/md.
 * Aplica el formato exigido por las "Normas de trabajo escrito":
 *   A4 vertical; márgenes 2,5 cm (sup/inf) y 3 cm (izq/der); fuente Calibri 12;
 *   títulos 14 negrita; leyendas 9; texto justificado; paginación (portada sin numerar);
 *   tablas y figuras numeradas; tabla de contenido.
 * Uso: node memoria/build-docx.js
 */
const fs = require('fs');
const path = require('path');
const { imageSize } = require('image-size');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  ImageRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  Footer,
  PageNumber,
  TableOfContents,
  TableLayoutType,
} = require('docx');

const MD_DIR = path.join(__dirname, 'md');
const OUT = path.join(__dirname, 'Memoria-TFG.docx');

const FONT = 'Calibri';
const SIZE_BODY = 24; // 12 pt (half-points)
const SIZE_HEADING = 28; // 14 pt
const SIZE_CAPTION = 18; // 9 pt
const CM = 567; // 1 cm en twips
const CONTENT_WIDTH_PX = 560; // ancho útil aprox. para imágenes

// Orden de los capítulos (la portada se trata aparte).
const BODY_FILES = [
  '01-resumen.md',
  '02-introduccion.md',
  '03-objetivos.md',
  '04-analisis.md',
  '05-tecnologias.md',
  '06-arquitectura.md',
  '07-modulos.md',
  '08-seguridad.md',
  '09-pruebas.md',
  '10-despliegue.md',
  '11-conclusiones.md',
  '12-anexos.md',
  '13-bibliografia.md',
];

// ---------- utilidades de formato en línea (**negrita**, *cursiva*, `código`) ----------
function parseInline(text, base = {}) {
  const runs = [];
  const regex = /(\*\*([^*]+?)\*\*|\*([^*]+?)\*|`([^`]+?)`)/g;
  let last = 0;
  let m;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) {
      runs.push(new TextRun({ text: text.slice(last, m.index), font: FONT, size: SIZE_BODY, ...base }));
    }
    if (m[2] !== undefined) {
      // negrita: se procesa el interior de forma recursiva (puede contener `código`)
      runs.push(...parseInline(m[2], { ...base, bold: true }));
    } else if (m[3] !== undefined) {
      // cursiva: idem
      runs.push(...parseInline(m[3], { ...base, italics: true }));
    } else if (m[4] !== undefined) {
      // código en línea: fuente monoespaciada, conservando negrita/cursiva heredadas
      runs.push(new TextRun({ text: m[4], font: 'Consolas', size: (base.size || SIZE_BODY) - 2, bold: base.bold, italics: base.italics }));
    }
    last = regex.lastIndex;
  }
  if (last < text.length) {
    runs.push(new TextRun({ text: text.slice(last), font: FONT, size: SIZE_BODY, ...base }));
  }
  return runs.length ? runs : [new TextRun({ text: '', font: FONT, size: SIZE_BODY, ...base })];
}

function bodyParagraph(text) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 200, line: 276, lineRule: 'auto' },
    children: parseInline(text),
  });
}

function headingParagraph(text, level) {
  const map = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3, 4: HeadingLevel.HEADING_4 };
  return new Paragraph({
    heading: map[level] || HeadingLevel.HEADING_4,
    spacing: { before: level === 1 ? 360 : 240, after: 160 },
    children: [new TextRun({ text, bold: true, font: FONT, size: SIZE_HEADING })],
  });
}

function captionParagraph(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 200 },
    children: parseInline(text, { italics: true, size: SIZE_CAPTION }),
  });
}

function calloutParagraph(text) {
  return new Paragraph({
    spacing: { before: 80, after: 160 },
    shading: { type: 'clear', fill: 'EEF2FF' },
    border: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'B7C3F3' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'B7C3F3' },
      left: { style: BorderStyle.SINGLE, size: 12, color: '6366F1' },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'B7C3F3' },
    },
    children: parseInline(text, { italics: true, size: SIZE_CAPTION }),
  });
}

function listParagraph(text, ordered, index) {
  const prefix = ordered ? `${index}. ` : '•  ';
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 80, line: 276, lineRule: 'auto' },
    indent: { left: 360, hanging: 260 },
    children: [new TextRun({ text: prefix, font: FONT, size: SIZE_BODY }), ...parseInline(text)],
  });
}

function imageParagraph(altAndPath) {
  const m = altAndPath.match(/^!\[([^\]]*)\]\(([^)]+)\)/);
  if (!m) return bodyParagraph(altAndPath);
  const rel = m[2];
  const abs = path.resolve(MD_DIR, rel);
  if (!fs.existsSync(abs)) {
    return calloutParagraph(`📷 [Imagen no encontrada: ${rel}]`);
  }
  const data = fs.readFileSync(abs);
  const dim = imageSize(data);
  const scale = Math.min(1, CONTENT_WIDTH_PX / dim.width);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 60 },
    children: [
      new ImageRun({
        type: 'png',
        data,
        transformation: { width: Math.round(dim.width * scale), height: Math.round(dim.height * scale) },
      }),
    ],
  });
}

// Ancho útil de la página en twips: A4 (11906) menos márgenes izq/der (3 cm cada uno).
const CONTENT_WIDTH_DXA = 11906 - Math.round(3 * CM) * 2;

function tableBlock(rows) {
  const cells = rows.map((r) => r.slice(1, -1).split('|').map((c) => c.trim()));
  const header = cells[0];
  const dataRows = cells.slice(2); // se omite la fila separadora ---
  const numCols = header.length;

  // Anchos de columna proporcionales a la longitud típica de su contenido,
  // acotados para que ninguna columna quede demasiado estrecha o ancha.
  const colMax = header.map((_, c) => {
    let max = String(header[c] || '').length;
    for (const row of dataRows) {
      max = Math.max(max, String(row[c] || '').length);
    }
    return Math.min(Math.max(max, 6), 60);
  });
  const totalWeight = colMax.reduce((a, b) => a + b, 0) || numCols;
  let colWidths = colMax.map((w) => Math.max(900, Math.round((w / totalWeight) * CONTENT_WIDTH_DXA)));
  // Normalizar para que la suma sea exactamente el ancho disponible.
  const sum = colWidths.reduce((a, b) => a + b, 0);
  colWidths = colWidths.map((w) => Math.round((w / sum) * CONTENT_WIDTH_DXA));

  const border = { style: BorderStyle.SINGLE, size: 2, color: 'BBBBBB' };
  const borders = { top: border, bottom: border, left: border, right: border };
  const makeRow = (arr, isHeader) =>
    new TableRow({
      tableHeader: isHeader,
      cantSplit: isHeader,
      children: arr.map(
        (text, c) =>
          new TableCell({
            width: { size: colWidths[c], type: WidthType.DXA },
            borders,
            shading: isHeader ? { type: 'clear', fill: 'E8ECF7' } : undefined,
            margins: { top: 60, bottom: 60, left: 100, right: 100 },
            children: [
              new Paragraph({
                spacing: { after: 0, line: 252, lineRule: 'auto' },
                children: parseInline(text, { size: SIZE_CAPTION + 1, bold: isHeader }),
              }),
            ],
          })
      ),
    });
  return new Table({
    width: { size: CONTENT_WIDTH_DXA, type: WidthType.DXA },
    columnWidths: colWidths,
    layout: TableLayoutType.FIXED,
    rows: [makeRow(header, true), ...dataRows.map((r) => makeRow(r, false))],
  });
}

// ---------- parser de un fichero markdown a elementos docx ----------
function parseMarkdown(md) {
  const lines = md.split(/\r?\n/);
  const out = [];
  let i = 0;
  let orderedIndex = 0;
  while (i < lines.length) {
    let line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('<!--')) {
      while (i < lines.length && !lines[i].includes('-->')) i++;
      i++;
      continue;
    }
    if (trimmed === '') { orderedIndex = 0; i++; continue; }
    if (trimmed === '---') { i++; continue; }

    // bloque de código
    if (trimmed.startsWith('```')) {
      i++;
      const code = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) { code.push(lines[i]); i++; }
      i++;
      code.forEach((c) =>
        out.push(
          new Paragraph({
            spacing: { after: 0, line: 240 },
            shading: { type: 'clear', fill: 'F4F4F4' },
            children: [new TextRun({ text: c || ' ', font: 'Consolas', size: SIZE_CAPTION + 1 })],
          })
        )
      );
      out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
      continue;
    }

    // tabla
    if (trimmed.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) { rows.push(lines[i].trim()); i++; }
      if (rows.length >= 2) { out.push(tableBlock(rows)); out.push(new Paragraph({ spacing: { after: 120 }, children: [] })); }
      continue;
    }

    // encabezados
    const h = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (h) { out.push(headingParagraph(h[2].trim(), h[1].length)); i++; continue; }

    // imagen
    if (trimmed.startsWith('![')) { out.push(imageParagraph(trimmed)); i++; continue; }

    // callout (placeholder de captura)
    if (trimmed.startsWith('>')) {
      const text = trimmed.replace(/^>\s?/, '').replace(/^📷\s*/, '📷 ');
      out.push(calloutParagraph(text));
      i++;
      continue;
    }

    // leyenda de figura, código o tabla (línea en cursiva *Figura/Código/Tabla ...*)
    if (/^\*(Figura|Código|Tabla)\b.*\*$/.test(trimmed)) { out.push(captionParagraph(trimmed.replace(/^\*|\*$/g, ''))); i++; continue; }

    // lista no ordenada
    if (/^[-*]\s+/.test(trimmed)) { out.push(listParagraph(trimmed.replace(/^[-*]\s+/, ''), false)); i++; continue; }

    // lista ordenada
    const ol = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (ol) { orderedIndex = Number(ol[1]); out.push(listParagraph(ol[2], true, orderedIndex)); i++; continue; }

    // párrafo normal
    out.push(bodyParagraph(trimmed));
    i++;
  }
  return out;
}

// ---------- portada (centrada) ----------
function buildPortada() {
  const md = fs.readFileSync(path.join(MD_DIR, '00-portada.md'), 'utf8');
  const lines = md.split(/\r?\n/);
  const out = [];
  out.push(new Paragraph({ spacing: { after: 600 }, children: [] }));
  let inComment = false;
  for (let line of lines) {
    const t = line.trim();
    if (inComment) { if (t.includes('-->')) inComment = false; continue; }
    if (t.startsWith('<!--')) { if (!t.includes('-->')) inComment = true; continue; }
    if (t === '' || t === '---') continue;
    const h1 = t.match(/^#\s+(.*)/);
    const h2 = t.match(/^##\s+(.*)/);
    if (h1) {
      out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: h1[1], bold: true, font: FONT, size: 44 })] }));
      continue;
    }
    if (h2) {
      out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 400 }, children: [new TextRun({ text: h2[1], font: FONT, size: 28 })] }));
      continue;
    }
    // imagen de portada opcional: se incrusta si existe; si no, se omite silenciosamente
    if (t.startsWith('![')) {
      const m = t.match(/^!\[[^\]]*\]\(([^)]+)\)/);
      if (m) {
        const abs = path.resolve(MD_DIR, m[1]);
        if (fs.existsSync(abs)) {
          const data = fs.readFileSync(abs);
          const dim = imageSize(data);
          const scale = Math.min(1, 360 / dim.width);
          out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 300 }, children: [new ImageRun({ type: 'png', data, transformation: { width: Math.round(dim.width * scale), height: Math.round(dim.height * scale) } })] }));
        }
      }
      continue;
    }
    if (t.startsWith('>')) {
      out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: parseInline(t.replace(/^>\s?/, ''), { italics: true, size: SIZE_CAPTION }) }));
      continue;
    }
    out.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: parseInline(t) }));
  }
  return out;
}

// ---------- documento ----------
function build() {
  const portada = buildPortada();
  const toc = [
    new Paragraph({ spacing: { after: 200 }, children: [new TextRun({ text: 'Índice', bold: true, font: FONT, size: SIZE_HEADING })] }),
    new TableOfContents('Tabla de contenido', { hyperlink: true, headingStyleRange: '1-4' }),
  ];
  let body = [];
  for (const file of BODY_FILES) {
    const md = fs.readFileSync(path.join(MD_DIR, file), 'utf8');
    body = body.concat(parseMarkdown(md));
  }

  const pageProps = {
    page: {
      size: { width: 11906, height: 16838 },
      margin: { top: Math.round(2.5 * CM), bottom: Math.round(2.5 * CM), left: Math.round(3 * CM), right: Math.round(3 * CM) },
    },
  };
  const footer = new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: SIZE_CAPTION })],
      }),
    ],
  });

  const doc = new Document({
    creator: 'José Hidalgo y Héctor Herrera',
    title: 'Memoria TFG - Gestor integral de centro educativo',
    styles: {
      default: {
        document: { run: { font: FONT, size: SIZE_BODY } },
      },
    },
    sections: [
      // Sección 1: portada (sin numeración de página)
      { properties: pageProps, children: portada },
      // Sección 2: índice + cuerpo (numeración desde 1)
      {
        properties: { ...pageProps, page: { ...pageProps.page, pageNumbers: { start: 1 } } },
        footers: { default: footer },
        children: [...toc, ...body],
      },
    ],
  });

  return Packer.toBuffer(doc).then((buf) => {
    fs.writeFileSync(OUT, buf);
    console.log(`Memoria generada: ${OUT} (${(buf.length / 1024).toFixed(0)} KB)`);
  });
}

build().catch((e) => {
  console.error('Error al generar la memoria:', e);
  process.exit(1);
});
