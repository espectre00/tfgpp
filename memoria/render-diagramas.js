// Renderiza los diagramas Mermaid (.mmd) a PNG usando el servicio mermaid.ink.
// Uso: node memoria/render-diagramas.js
const fs = require('fs');
const path = require('path');
const https = require('https');

const dir = path.join(__dirname, 'diagramas');
const files = ['arquitectura', 'peticion', 'modelo-er'];

function download(url, dest) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode} para ${url}`));
          res.resume();
          return;
        }
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          fs.writeFileSync(dest, buf);
          resolve(buf.length);
        });
      })
      .on('error', reject);
  });
}

(async () => {
  for (const name of files) {
    const code = fs.readFileSync(path.join(dir, `${name}.mmd`), 'utf8');
    const b64 = Buffer.from(code, 'utf8').toString('base64');
    const url = `https://mermaid.ink/img/${b64}?type=png&bgColor=FFFFFF`;
    const dest = path.join(dir, `${name}.png`);
    try {
      const size = await download(url, dest);
      console.log(`OK  ${name}.png (${size} bytes)`);
    } catch (err) {
      console.error(`ERR ${name}: ${err.message}`);
    }
  }
})();
