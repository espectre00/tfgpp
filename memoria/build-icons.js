/*
 * Descarga iconos Lucide (SVG, licencia MIT) y los rasteriza a PNG en dos
 * variantes de color (blanco y azul) para usarlos en la presentación.
 *
 * Salida: memoria/icons/<clave>-white.png  y  memoria/icons/<clave>-blue.png
 * Uso: node memoria/build-icons.js
 *
 * Los PNG se versionan, de modo que build-pptx.js funcione sin red. Si la
 * descarga falla, se conserva lo ya generado y build-pptx.js degrada con gracia.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const sharp = require('sharp');

const OUT_DIR = path.join(__dirname, 'icons');
const CDN = 'https://cdn.jsdelivr.net/npm/lucide-static/icons/';
const SIZE = 160; // px del PNG (se reescala luego en la diapositiva)

const BLUE = '#2563EB';
const WHITE = '#FFFFFF';

// clave (módulo) -> nombre de icono Lucide
const ICONS = {
  dashboard: 'layout-dashboard',
  config: 'sliders-horizontal',
  wizard: 'wand-2',
  horarios: 'calendar-clock',
  calificaciones: 'clipboard-list',
  asistencia: 'user-check',
  alumnado: 'users',
  incidencias: 'wrench',
  partes: 'file-warning',
  comunicados: 'megaphone',
  mensajeria: 'message-circle',
  notificaciones: 'bell',
  agenda: 'calendar',
  direccion: 'bar-chart-3',
  seguridad: 'shield-check',
  stack: 'layers',
  roles: 'lock-keyhole',
  usuarios: 'user-cog',
  problema: 'triangle-alert',
  solucion: 'lightbulb',
  objetivos: 'target',
  futuro: 'rocket',
  centro: 'building-2',
  database: 'database',
  llave: 'key-round',
};

function fetchText(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return resolve(fetchText(res.headers.location));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode} en ${url}`));
        }
        let data = '';
        res.setEncoding('utf8');
        res.on('data', (c) => (data += c));
        res.on('end', () => resolve(data));
      })
      .on('error', reject);
  });
}

// Lucide usa stroke="currentColor"; lo fijamos al color deseado y engrosamos
// ligeramente el trazo para que lea bien a tamaño pequeño.
function colorize(svg, color) {
  return svg
    .replace(/currentColor/g, color)
    .replace(/stroke-width="[^"]*"/g, 'stroke-width="2.1"');
}

async function rasterize(svg, file) {
  await sharp(Buffer.from(svg)).resize(SIZE, SIZE).png().toFile(file);
}

async function main() {
  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  let ok = 0;
  let fail = 0;
  for (const [key, name] of Object.entries(ICONS)) {
    try {
      const svg = await fetchText(CDN + name + '.svg');
      await rasterize(colorize(svg, WHITE), path.join(OUT_DIR, `${key}-white.png`));
      await rasterize(colorize(svg, BLUE), path.join(OUT_DIR, `${key}-blue.png`));
      ok += 1;
      process.stdout.write(`  ✓ ${key} (${name})\n`);
    } catch (err) {
      fail += 1;
      process.stdout.write(`  ✗ ${key} (${name}): ${err.message}\n`);
    }
  }
  console.log(`\nIconos generados: ${ok} ok, ${fail} fallidos -> ${OUT_DIR}`);
  if (ok === 0) process.exit(1);
}

main();
