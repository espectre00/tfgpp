/*
 * Genera la presentación de defensa del TFG en formato .pptx (diseño v2).
 *
 * Presentación DE LA APLICACIÓN (no del código). El contenido procede de la
 * memoria (memoria/md/*) y reutiliza las capturas reales de memoria/img/* y los
 * iconos generados en memoria/icons/* (ver build-icons.js).
 *
 * Sistema visual: claro, moderno, acento azul, con plantillas variadas que se
 * alternan (portada, divisores de sección, cifras, hero a sangre, imagen+texto,
 * tarjetas con icono) para evitar la monotonía.
 *
 * Uso: node memoria/build-pptx.js  ->  memoria/Presentacion-TFG.pptx
 */
const fs = require('fs');
const path = require('path');
const PptxGenJS = require('pptxgenjs');
const { imageSize } = require('image-size');

const IMG = path.join(__dirname, 'img');
const ICONS = path.join(__dirname, 'icons');
const OUT = path.join(__dirname, 'Presentacion-TFG.pptx');

const img = (name) => path.join(IMG, name);
const icon = (key, variant) => {
  const p = path.join(ICONS, `${key}-${variant}.png`);
  return fs.existsSync(p) ? p : null; // degradación elegante si falta
};

// Dimensiones intrínsecas de una imagen (px) -> relación de aspecto
const _dimsCache = {};
function imgRatio(file) {
  if (_dimsCache[file] == null) {
    const d = imageSize(fs.readFileSync(file));
    _dimsCache[file] = d.width / d.height;
  }
  return _dimsCache[file];
}
// Ajusta (w,h) para encajar una imagen de relación `ratio` dentro de maxW x maxH
function fitRatio(ratio, maxW, maxH) {
  let w = maxW;
  let h = w / ratio;
  if (h > maxH) { h = maxH; w = h * ratio; }
  return { w, h };
}

// --- Paleta y tipografía -----------------------------------------------------
const FONT = 'Manrope';
const FONT_H = 'Manrope'; // titulares y cuerpo en la misma familia
const BG = 'F8FAFC'; // fondo claro general
const BLUE = '2563EB'; // azul primario (acento)
const INDIGO = '1E3A8F'; // azul profundo (bandas/divisores)
const NAVY = '0B1F4D'; // casi negro azulado para degradado
const TINT = 'DBEAFE'; // tinte azul claro (chips/tarjetas)
const TINT2 = 'EFF6FF'; // tinte aún más claro
const INK = '0F172A'; // texto principal
const MUTED = '64748B'; // texto secundario
const LINE = 'E2E8F0'; // bordes suaves
const WHITE = 'FFFFFF';

// Lienzo 16:9 (LAYOUT_WIDE = 13.333 x 7.5 in)
const W = 13.333;
const H = 7.5;

const pptx = new PptxGenJS();
pptx.author = 'Proyecto Final de Ciclo - SMR';
pptx.company = 'Gestor Integral de Centro Educativo';
pptx.title = 'Gestor Integral de Centro Educativo';
pptx.layout = 'LAYOUT_WIDE';

let slideNo = 0;

// --- Utilidades de dibujo ----------------------------------------------------

function rect(slide, x, y, w, h, fill, opts = {}) {
  slide.addShape(pptx.ShapeType.rect, {
    x, y, w, h, fill: { color: fill }, line: opts.line || { type: 'none' }, ...opts.extra,
  });
}

function roundRect(slide, x, y, w, h, fill, opts = {}) {
  slide.addShape(pptx.ShapeType.roundRect, {
    x, y, w, h, rectRadius: opts.radius != null ? opts.radius : 0.1,
    fill: fill === 'none' ? { type: 'none' } : { color: fill },
    line: opts.line || { type: 'none' },
    shadow: opts.shadow,
  });
}

// Tarjeta blanca con borde y sombra suave (profundidad)
function card(slide, x, y, w, h, opts = {}) {
  roundRect(slide, x, y, w, h, opts.fill || WHITE, {
    radius: opts.radius != null ? opts.radius : 0.12,
    line: { color: opts.border || LINE, width: 1 },
    shadow: { type: 'outer', color: '94A3B8', opacity: 0.35, blur: 8, offset: 3, angle: 90 },
  });
}

// Marco para captura: calcula el tamaño real de la imagen, la centra dentro del
// área disponible y dibuja la tarjeta JUSTO a su alrededor (sin bandas blancas).
function framedImage(slide, file, area, opts = {}) {
  const radius = opts.radius != null ? opts.radius : 0.1;
  const pad = 0.14; // margen interior entre imagen y borde de la tarjeta
  const fit = fitRatio(imgRatio(file), area.w - pad * 2, area.h - pad * 2);
  const cardW = fit.w + pad * 2;
  const cardH = fit.h + pad * 2;
  const cardX = area.x + (area.w - cardW) / 2; // centrado horizontal en el área
  const cardY = opts.valign === 'top'
    ? area.y
    : area.y + (area.h - cardH) / 2; // centrado vertical por defecto
  card(slide, cardX, cardY, cardW, cardH, { radius });
  slide.addImage({ path: file, x: cardX + pad, y: cardY + pad, w: fit.w, h: fit.h });
}

// Chip circular con icono (sobre fondo claro u oscuro)
function iconChip(slide, key, x, y, d, dark) {
  slide.addShape(pptx.ShapeType.ellipse, {
    x, y, w: d, h: d,
    fill: { color: dark ? 'FFFFFF' : BLUE },
    line: { type: 'none' },
    shadow: dark ? undefined : { type: 'outer', color: '1E3A8F', opacity: 0.3, blur: 6, offset: 2, angle: 90 },
  });
  const ic = icon(key, dark ? 'blue' : 'white');
  if (ic) {
    const ip = d * 0.26;
    slide.addImage({ path: ic, x: x + ip, y: y + ip, w: d - ip * 2, h: d - ip * 2 });
  }
}

function pageFooter(slide, darkBg) {
  slideNo += 1;
  const col = darkBg ? '9DB2D6' : MUTED;
  slide.addText('Gestor Integral de Centro Educativo', {
    x: 0.5, y: H - 0.42, w: 7, h: 0.3, fontFace: FONT, fontSize: 9, color: col, align: 'left',
  });
  slide.addText(`${slideNo}`, {
    x: W - 1.0, y: H - 0.42, w: 0.5, h: 0.3, fontFace: FONT, fontSize: 9, color: col, align: 'right',
  });
}

// Cabecera de contenido: chip icono + título + regla
function contentHeader(slide, key, title, kicker) {
  const hasIcon = !!key;
  if (hasIcon) iconChip(slide, key, 0.6, 0.5, 0.72, false);
  const tx = hasIcon ? 1.55 : 0.6;
  if (kicker) {
    slide.addText(kicker.toUpperCase(), {
      x: tx, y: 0.46, w: W - tx - 0.6, h: 0.3,
      fontFace: FONT, fontSize: 11, bold: true, color: BLUE, charSpacing: 2,
    });
    slide.addText(title, {
      x: tx, y: 0.72, w: W - tx - 0.6, h: 0.6,
      fontFace: FONT_H, fontSize: 26, bold: true, color: INK,
    });
  } else {
    slide.addText(title, {
      x: tx, y: 0.55, w: W - tx - 0.6, h: 0.7,
      fontFace: FONT_H, fontSize: 28, bold: true, color: INK,
    });
  }
}

function bulletsBlock(items, fontSize) {
  return items.map((it) => {
    const text = typeof it === 'string' ? it : it.text;
    const sub = typeof it === 'object' && it.sub;
    return {
      text,
      options: {
        bullet: { code: sub ? '2013' : '25CF', indent: 16 },
        indentLevel: sub ? 1 : 0,
        color: sub ? MUTED : INK,
        fontSize: fontSize || (sub ? 14 : 16),
        bold: typeof it === 'object' ? !!it.bold : false,
        paraSpaceAfter: 9, paraSpaceBefore: 0,
      },
    };
  });
}

// =============================================================================
// PLANTILLAS
// =============================================================================

// 1) Portada
function coverSlide() {
  const slide = pptx.addSlide();
  slide.background = { color: NAVY };
  // degradado simulado con bandas
  rect(slide, 0, 0, W, H, INDIGO);
  slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: W, h: H, fill: { type: 'solid', color: NAVY, transparency: 35 }, line: { type: 'none' } });
  // formas geométricas de acento
  slide.addShape(pptx.ShapeType.ellipse, { x: W - 3.2, y: -1.6, w: 4.6, h: 4.6, fill: { color: BLUE, transparency: 55 }, line: { type: 'none' } });
  slide.addShape(pptx.ShapeType.ellipse, { x: W - 1.8, y: 4.3, w: 3.2, h: 3.2, fill: { color: '3B82F6', transparency: 60 }, line: { type: 'none' } });
  rect(slide, 0, 0, 0.28, H, BLUE);

  slide.addText('PROYECTO FINAL DE CICLO · SMR', {
    x: 0.9, y: 1.45, w: 9.5, h: 0.4, fontFace: FONT, fontSize: 15, bold: true, color: '93C5FD', charSpacing: 3,
  });
  slide.addText('Gestor Integral de\nCentro Educativo', {
    x: 0.85, y: 2.0, w: 11, h: 2.3, fontFace: FONT_H, fontSize: 50, bold: true, color: WHITE, lineSpacingMultiple: 1.0,
  });
  slide.addText('Aplicación web de gestión interna (backoffice) para el\nprofesorado, la secretaría y la dirección de un centro educativo', {
    x: 0.9, y: 4.45, w: 10.5, h: 1, fontFace: FONT, fontSize: 17, color: 'C7D6EE', lineSpacingMultiple: 1.1,
  });
  // chips de stack
  const chips = ['Node.js', 'Express', 'PostgreSQL', 'Tiempo real'];
  let cx = 0.9;
  chips.forEach((c) => {
    const cw = 0.35 + c.length * 0.11;
    roundRect(slide, cx, 5.65, cw, 0.46, '17307A', { radius: 0.23, line: { color: '3E5B9E', width: 1 } });
    slide.addText(c, { x: cx, y: 5.65, w: cw, h: 0.46, fontFace: FONT, fontSize: 12, color: 'C7D6EE', align: 'center', valign: 'middle' });
    cx += cw + 0.22;
  });
  slide.addText('Presentado por: [Autor 1] · [Autor 2]', {
    x: 0.9, y: 6.28, w: 11, h: 0.35, fontFace: FONT, fontSize: 14, bold: true, color: 'C7D6EE',
  });
  slide.addText('Grado Medio en Sistemas Microinformáticos y Redes · Curso 2025/2026', {
    x: 0.9, y: 6.68, w: 11, h: 0.4, fontFace: FONT, fontSize: 13, color: '8AA0C7',
  });
  slideNo += 1;
}

// 2) Divisor de sección
function sectionSlide(num, title, key) {
  const slide = pptx.addSlide();
  slide.background = { color: INDIGO };
  rect(slide, 0, 0, W, H, INDIGO);
  slide.addShape(pptx.ShapeType.ellipse, { x: -1.5, y: H - 3.5, w: 5.5, h: 5.5, fill: { color: NAVY, transparency: 40 }, line: { type: 'none' } });
  slide.addShape(pptx.ShapeType.ellipse, { x: W - 3.0, y: -1.8, w: 4.8, h: 4.8, fill: { color: BLUE, transparency: 55 }, line: { type: 'none' } });

  // Soporta tanto números de sección ("01") como palabras ("Demo", "Anexo").
  const big = num.length <= 2;
  slide.addText(num, {
    x: 0.9, y: 1.5, w: big ? 4 : 10.5, h: 2.4, fontFace: FONT_H, fontSize: big ? 130 : 86, bold: true, color: '3E5BB5',
  });
  rect(slide, 1.05, 4.05, 1.7, 0.09, BLUE);
  slide.addText(title, {
    x: 0.95, y: 4.25, w: 9.5, h: 1.4, fontFace: FONT_H, fontSize: 40, bold: true, color: WHITE,
  });
  if (key) iconChip(slide, key, W - 3.0, 2.55, 1.5, true);
  pageFooter(slide, true);
}

// 3) Cifras
function statSlide(title, kicker, stats) {
  const slide = pptx.addSlide();
  slide.background = { color: BG };
  contentHeader(slide, null, title, kicker);
  rect(slide, 0.62, 1.5, 1.6, 0.08, BLUE);

  const n = stats.length;
  const gap = 0.4;
  const totalW = W - 1.2;
  const cw = (totalW - gap * (n - 1)) / n;
  const cy = 2.5;
  const ch = 3.2;
  let cx = 0.6;
  stats.forEach((s) => {
    card(slide, cx, cy, cw, ch, { radius: 0.14 });
    rect(slide, cx, cy, cw, 0.14, BLUE);
    if (s.icon) iconChip(slide, s.icon, cx + cw / 2 - 0.42, cy + 0.45, 0.84, false);
    slide.addText(s.value, {
      x: cx, y: cy + 1.35, w: cw, h: 0.95, align: 'center', valign: 'middle',
      fontFace: FONT_H, fontSize: 44, bold: true, color: INDIGO,
    });
    slide.addText(s.label, {
      x: cx + 0.2, y: cy + 2.35, w: cw - 0.4, h: 0.7, align: 'center', valign: 'top',
      fontFace: FONT, fontSize: 14, color: MUTED,
    });
    cx += cw + gap;
  });
  pageFooter(slide);
}

// 4) Rejilla de tarjetas con icono
function cardGridSlide(title, kicker, headerKey, cards, opts = {}) {
  const slide = pptx.addSlide();
  slide.background = { color: BG };
  contentHeader(slide, headerKey, title, kicker);

  const cols = opts.cols || 3;
  const rows = Math.ceil(cards.length / cols);
  const x0 = 0.6;
  const areaTop = 1.65;
  const gap = 0.32;
  const areaW = W - 1.2;
  const areaH = H - areaTop - 0.7;
  const cw = (areaW - gap * (cols - 1)) / cols;
  // Cap de altura para que las tarjetas no queden con un gran hueco inferior,
  // y centrado vertical de la rejilla dentro del área disponible.
  const chRaw = (areaH - gap * (rows - 1)) / rows;
  const ch = Math.min(chRaw, 2.05);
  const gridH = ch * rows + gap * (rows - 1);
  const y0 = areaTop + (areaH - gridH) / 2;

  cards.forEach((c, i) => {
    const r = Math.floor(i / cols);
    const col = i % cols;
    const x = x0 + col * (cw + gap);
    const y = y0 + r * (ch + gap);
    card(slide, x, y, cw, ch, { radius: 0.12 });
    rect(slide, x, y, 0.12, ch, BLUE); // barra de acento lateral
    if (c.icon) iconChip(slide, c.icon, x + 0.28, y + 0.28, 0.62, false);
    slide.addText(c.title, {
      x: x + 1.05, y: y + 0.28, w: cw - 1.25, h: 0.62, valign: 'middle',
      fontFace: FONT_H, fontSize: 15, bold: true, color: INK,
    });
    if (c.text) {
      slide.addText(c.text, {
        x: x + 0.32, y: y + 1.02, w: cw - 0.6, h: ch - 1.2, valign: 'top',
        fontFace: FONT, fontSize: 12.5, color: MUTED, lineSpacingMultiple: 1.05,
      });
    }
  });
  pageFooter(slide);
}

// 5) Imagen + texto (side: 'left' | 'right' = lado de la imagen)
function imageTextSlide(opts) {
  const slide = pptx.addSlide();
  slide.background = { color: BG };
  const imgLeft = opts.side === 'left';
  // banda de color de cabecera
  contentHeader(slide, opts.icon, opts.title, opts.kicker);
  rect(slide, opts.icon ? 1.55 : 0.62, opts.icon ? 1.28 : 1.3, 1.6, 0.07, BLUE);

  const top = 1.65;
  const imgW = 7.3;
  const txtW = W - imgW - 0.6 - 0.6 - 0.5; // márgenes y separación
  const imgBox = imgLeft
    ? { x: 0.6, y: top, w: imgW, h: H - top - 0.6 }
    : { x: W - 0.6 - imgW, y: top, w: imgW, h: H - top - 0.6 };
  const txtX = imgLeft ? 0.6 + imgW + 0.5 : 0.6;

  framedImage(slide, img(opts.image), imgBox, { valign: 'top' });
  slide.addText(bulletsBlock(opts.bullets), {
    x: txtX, y: top + 0.05, w: txtW, h: H - top - 0.8, valign: 'top',
  });
  pageFooter(slide);
}

// 6) Hero: captura a sangre + banda de color con título
function heroSlide(opts) {
  const slide = pptx.addSlide();
  slide.background = { color: INK };
  // imagen cover ocupando casi todo
  slide.addImage({
    path: img(opts.image), x: 0, y: 0, w: W, h: 5.55,
    sizing: { type: 'cover', w: W, h: 5.55 },
  });
  // velo inferior + banda
  rect(slide, 0, 5.55, W, H - 5.55, INDIGO);
  rect(slide, 0, 5.45, W, 0.12, BLUE);
  if (opts.icon) iconChip(slide, opts.icon, 0.6, 5.92, 1.0, true);
  slide.addText((opts.kicker || 'MÓDULO').toUpperCase(), {
    x: 1.85, y: 5.72, w: 11, h: 0.3, fontFace: FONT, fontSize: 12, bold: true, color: '93C5FD', charSpacing: 2,
  });
  slide.addText(opts.title, {
    x: 1.85, y: 5.99, w: 11, h: 0.5, fontFace: FONT_H, fontSize: 25, bold: true, color: WHITE,
  });
  slide.addText(opts.caption, {
    x: 1.85, y: 6.54, w: 11, h: 0.5, fontFace: FONT, fontSize: 13.5, color: 'C7D6EE',
  });
  slideNo += 1;
  slide.addText(`${slideNo}`, { x: W - 0.95, y: H - 0.4, w: 0.5, h: 0.3, fontFace: FONT, fontSize: 9, color: '9DB2D6', align: 'right' });
}

// 7) Declaración (frase grande sobre azul)
function statementSlide(kicker, key, lines) {
  const slide = pptx.addSlide();
  slide.background = { color: INDIGO };
  rect(slide, 0, 0, W, H, INDIGO);
  slide.addShape(pptx.ShapeType.ellipse, { x: W - 3.4, y: H - 3.2, w: 5.2, h: 5.2, fill: { color: NAVY, transparency: 45 }, line: { type: 'none' } });
  rect(slide, 0, 0, 0.28, H, BLUE);
  if (key) iconChip(slide, key, 0.85, 0.95, 1.0, true);
  slide.addText(kicker.toUpperCase(), {
    x: 2.05, y: 1.12, w: 10, h: 0.5, fontFace: FONT, fontSize: 15, bold: true, color: '93C5FD', charSpacing: 2,
  });
  // Cada elemento es un párrafo independiente: forzar salto de línea entre ellos.
  const para = lines.map((ln) => ({ text: ln.text, options: { ...ln.options, breakLine: true } }));
  slide.addText(para, {
    x: 0.9, y: 2.35, w: W - 2.2, h: 4.0, valign: 'top', fontFace: FONT_H, color: WHITE, lineSpacingMultiple: 1.12,
  });
  pageFooter(slide, true);
}

// 8) Guion del demo: lista de pasos numerados grandes (agenda del demo en vivo)
function demoScriptSlide(opts) {
  const slide = pptx.addSlide();
  slide.background = { color: BG };
  contentHeader(slide, opts.icon || 'dashboard', opts.title, opts.kicker || 'Demo en vivo');
  rect(slide, 1.55, 1.28, 1.6, 0.07, BLUE);

  // pista a la derecha: aclara que ahora se muestra la app real
  if (opts.note) {
    roundRect(slide, W - 4.7, 0.55, 4.1, 0.62, TINT, { radius: 0.31 });
    slide.addText(opts.note, {
      x: W - 4.55, y: 0.55, w: 3.8, h: 0.62, valign: 'middle',
      fontFace: FONT, fontSize: 12, bold: true, color: INDIGO,
    });
  }

  const steps = opts.steps;
  const top = 1.75;
  const areaH = H - top - 0.6;
  const rowH = areaH / steps.length;
  steps.forEach((s, i) => {
    const y = top + i * rowH;
    const cy = y + rowH / 2;
    // número en círculo
    const d = 0.72;
    slide.addShape(pptx.ShapeType.ellipse, {
      x: 0.7, y: cy - d / 2, w: d, h: d, fill: { color: BLUE }, line: { type: 'none' },
      shadow: { type: 'outer', color: '1E3A8F', opacity: 0.3, blur: 6, offset: 2, angle: 90 },
    });
    slide.addText(String(i + 1), {
      x: 0.7, y: cy - d / 2, w: d, h: d, align: 'center', valign: 'middle',
      fontFace: FONT_H, fontSize: 24, bold: true, color: WHITE,
    });
    // título del paso + detalle
    slide.addText(s.title, {
      x: 1.7, y: y + 0.16, w: 10.8, h: 0.45, valign: 'middle',
      fontFace: FONT_H, fontSize: 19, bold: true, color: INK,
    });
    if (s.text) {
      slide.addText(s.text, {
        x: 1.7, y: y + rowH - 0.55, w: 10.8, h: 0.4, valign: 'middle',
        fontFace: FONT, fontSize: 13.5, color: MUTED,
      });
    }
    // línea separadora tenue
    if (i < steps.length - 1) rect(slide, 1.7, y + rowH, 10.6, 0.012, LINE);
  });
  pageFooter(slide);
}

// =============================================================================
// CONSTRUCCIÓN DE LA PRESENTACIÓN
// =============================================================================

// La presentación es el MARCO de una demostración en vivo de la app: contexto,
// objetivos y aspectos no "demostrables" (seguridad), el guion del demo, y cierre.
// Las capturas quedan relegadas al anexo de respaldo del final.

// --- Portada ---
coverSlide();

// =============================== EL PROYECTO ================================
statementSlide('El punto de partida', 'problema', [
  { text: 'Un centro genera, cada curso, muchísima información y tareas administrativas.', options: { fontSize: 26, bold: true, paraSpaceAfter: 18 } },
  { text: 'Hoy se resuelven con herramientas dispersas: hojas de cálculo, correos, grupos de mensajería personales y papel.', options: { fontSize: 20, color: 'C7D6EE', paraSpaceAfter: 16 } },
  { text: 'Resultado: datos duplicados, información que se pierde y una comunicación poco trazable.', options: { fontSize: 20, color: 'C7D6EE' } },
]);

// Qué es: única ancla visual antes del demo en vivo
heroSlide({
  kicker: 'La solución', title: 'Una única plataforma integrada', icon: 'solucion', image: 'captura-dashboard.png',
  caption: 'Una sola aplicación web (backoffice) que centraliza la gestión académica, administrativa y de comunicación. Cada persona ve solo lo que le corresponde según su rol.',
});

statSlide('El proyecto en cifras', 'Dimensión', [
  { value: '14', label: 'áreas funcionales integradas', icon: 'dashboard' },
  { value: '+40', label: 'tablas en la base de datos', icon: 'stack' },
  { value: '3+1', label: 'roles: admin, profesor, secretaría + dirección', icon: 'roles' },
  { value: 'Real', label: 'mensajería y avisos en tiempo real', icon: 'notificaciones' },
]);

cardGridSlide('¿Quién la usa? Acceso por roles', 'Perfiles', 'usuarios', [
  { icon: 'config', title: 'Administración', text: 'Configura el centro y el curso, gestiona usuarios y lo supervisa todo.' },
  { icon: 'calificaciones', title: 'Profesorado', text: 'Califica, pasa lista, registra partes y se comunica con el claustro.' },
  { icon: 'alumnado', title: 'Secretaría', text: 'Gestiona el registro y la matrícula del alumnado.' },
  { icon: 'direccion', title: 'Dirección', text: 'Permiso especial para ver el panel con la visión global del centro.' },
], { cols: 2 });

cardGridSlide('Objetivos del proyecto', 'Qué debía lograr', 'objetivos', [
  { icon: 'roles', title: 'Acceso seguro', text: 'Autenticación y permisos por rol sobre datos sensibles.' },
  { icon: 'config', title: 'Configurar el curso', text: 'Definir la estructura académica de forma guiada y sin errores.' },
  { icon: 'calificaciones', title: 'Seguir al alumnado', text: 'Calificaciones, asistencia, tareas y observaciones.' },
  { icon: 'incidencias', title: 'Trazabilidad', text: 'Incidencias y partes con historial de cada cambio.' },
  { icon: 'mensajeria', title: 'Comunicación interna', text: 'Comunicados y mensajería en tiempo real.' },
  { icon: 'direccion', title: 'Visión para dirección', text: 'Planificación e indicadores agregados del centro.' },
], { cols: 3 });

// Técnica ligera: una sola diapo de stack (sin diagramas) + seguridad
cardGridSlide('Cómo está construida', 'Tecnologías', 'stack', [
  { icon: 'stack', title: 'Servidor', text: 'Node.js + Express, en JavaScript (mismo lenguaje en cliente y servidor).' },
  { icon: 'dashboard', title: 'Interfaz', text: 'Vistas EJS renderizadas en servidor con estilos Tailwind CSS.' },
  { icon: 'database', title: 'Base de datos', text: 'PostgreSQL relacional, desplegada sobre Supabase.' },
  { icon: 'mensajeria', title: 'Tiempo real', text: 'Pusher para mensajería y notificaciones instantáneas.' },
  { icon: 'direccion', title: 'Visualización', text: 'Gráficos con Chart.js y agenda con FullCalendar.' },
  { icon: 'seguridad', title: 'Seguridad', text: 'bcrypt, CSRF, Helmet, validación y consultas parametrizadas.' },
], { cols: 3 });

cardGridSlide('Seguridad y privacidad', 'Datos sensibles, incluidos de menores', 'seguridad', [
  { icon: 'roles', title: 'Contraseñas cifradas', text: 'Almacenadas con hashing (bcrypt), nunca en claro.' },
  { icon: 'usuarios', title: 'Acceso por roles', text: 'Cada función restringida al perfil que corresponde.' },
  { icon: 'seguridad', title: 'Protección web', text: 'Defensa frente a CSRF y cabeceras de seguridad (Helmet/CSP).' },
  { icon: 'config', title: 'Validación de entradas', text: 'Se comprueba todo lo que llega al servidor.' },
  { icon: 'database', title: 'Consultas parametrizadas', text: 'Frente a la inyección SQL.' },
  { icon: 'llave', title: 'Sesiones y transacciones', text: 'Sesiones en servidor; operaciones críticas atómicas.' },
], { cols: 3 });

// =============================== DEMO EN VIVO ===============================
sectionSlide('Demo', 'La app en funcionamiento', 'dashboard');

demoScriptSlide({
  title: 'Qué voy a enseñar', icon: 'dashboard', note: 'A continuación, la app real',
  steps: [
    { title: 'Inicio de sesión y roles', text: 'Entrar como administración y como profesorado: cada perfil ve un menú distinto.' },
    { title: 'Configurar el curso con el asistente', text: 'Crear etapas, grupos y asignaturas paso a paso, con detección de conflictos.' },
    { title: 'Académico: notas y asistencia', text: 'Rejilla de calificaciones y registro de asistencia de una clase.' },
    { title: 'Comunicación en tiempo real', text: 'Enviar un mensaje y verlo llegar al instante, sin recargar.' },
    { title: 'Panel de dirección', text: 'La visión global del centro con sus indicadores y gráficos.' },
  ],
});

// =============================== CIERRE =====================================
cardGridSlide('Retos y decisiones', 'Lo que aprendimos construyéndola', 'objetivos', [
  { icon: 'config', title: 'Dominio académico complejo', text: 'Se descompuso en muchas tablas pequeñas y bien relacionadas, con validación de conflictos.' },
  { icon: 'seguridad', title: 'Seguridad transversal', text: 'Centralizada en middlewares reutilizables en lugar de repetir código en cada ruta.' },
  { icon: 'mensajeria', title: 'Tiempo real sin complicar', text: 'Delegado en Pusher, con degradación elegante si el servicio no está.' },
  { icon: 'llave', title: 'Consistencia de datos', text: 'Operaciones que tocan varias tablas, dentro de transacciones.' },
], { cols: 2 });

cardGridSlide('Líneas futuras', 'Hacia dónde puede crecer', 'futuro', [
  { icon: 'usuarios', title: 'Portal de familias', text: 'Consultar notas, asistencia y comunicados.' },
  { icon: 'comunicados', title: 'Avisos por correo', text: 'Notificaciones por email complementarias.' },
  { icon: 'direccion', title: 'Más informes', text: 'Estadísticas e indicadores más ricos para dirección.' },
  { icon: 'dashboard', title: 'Frontend SPA', text: 'Interfaz más interactiva (p. ej. Angular) sobre el servidor como API.' },
  { icon: 'config', title: 'Accesibilidad e i18n', text: 'Internacionalización y mejoras de accesibilidad.' },
  { icon: 'stack', title: 'Despliegue continuo', text: 'CI/CD con las pruebas automatizadas.' },
], { cols: 3 });

statementSlide('En resumen', 'rocket', [
  { text: 'Una aplicación completa, funcional y segura que resuelve un problema real de un centro educativo.', options: { fontSize: 25, bold: true, paraSpaceAfter: 18 } },
  { text: 'Integra, en un solo producto, las competencias del ciclo: sistemas, redes, bases de datos, seguridad y desarrollo.', options: { fontSize: 19, color: 'C7D6EE', paraSpaceAfter: 30 } },
  { text: 'Gracias. ¿Preguntas?', options: { fontSize: 30, bold: true, color: WHITE } },
]);

// =========================== ANEXO · RESPALDO ==============================
// Capturas de respaldo por si el demo en vivo falla (red, error, etc.).
sectionSlide('Anexo', 'Capturas de respaldo', 'seguridad');

heroSlide({
  kicker: 'Respaldo · Login y roles', title: 'Inicio de sesión', icon: 'roles', image: 'captura-login.png',
  caption: 'Acceso con usuario o email; cada rol obtiene un menú y unos permisos distintos.',
});
heroSlide({
  kicker: 'Respaldo · Configuración', title: 'Asistente del curso', icon: 'wizard', image: 'captura-wizard.png',
  caption: 'Creación guiada del curso en 5 pasos; todo se confirma al final en una sola transacción.',
});
heroSlide({
  kicker: 'Respaldo · Académico', title: 'Calificaciones', icon: 'calificaciones', image: 'captura-calificaciones.png',
  caption: 'Rejilla de notas por categorías ponderadas, con edición celda a celda.',
});
heroSlide({
  kicker: 'Respaldo · Tiempo real', title: 'Mensajería', icon: 'mensajeria', image: 'captura-mensajeria.png',
  caption: 'Conversaciones privadas y grupos; los mensajes llegan al instante.',
});
heroSlide({
  kicker: 'Respaldo · Dirección', title: 'Panel de dirección', icon: 'direccion', image: 'captura-direccion.png',
  caption: 'Indicadores agregados del centro presentados con gráficos.',
});

// --- Guardar -----------------------------------------------------------------
pptx.writeFile({ fileName: OUT }).then(() => {
  console.log('Presentación generada:', OUT);
  console.log('Diapositivas:', slideNo);
}).catch((err) => {
  console.error('Error al generar la presentación:', err);
  process.exit(1);
});
