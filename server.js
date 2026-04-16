require('./src/config/env');

const path = require('path');
const livereload = require('livereload');

const { ensureDatabaseReady, getDbDialect } = require('./src/database/connection');
const app = require('./src/app');

const PORT = Number(process.env.PORT) || 3000;
const isDevelopment = process.env.NODE_ENV !== 'production';

let liveReloadServer;

function setupLiveReload() {
  if (!isDevelopment || liveReloadServer) {
    return;
  }

  liveReloadServer = livereload.createServer({
    exts: ['js', 'ejs', 'css'],
    delay: 150,
  });

  liveReloadServer.watch(path.join(__dirname, 'server.js'));
  liveReloadServer.watch(path.join(__dirname, 'src'));
  liveReloadServer.watch(path.join(__dirname, 'src', 'views'));
  liveReloadServer.watch(path.join(__dirname, 'src', 'public'));
}

async function startServer() {
  try {
    setupLiveReload();
    const databaseDialect = await ensureDatabaseReady();

    app.listen(PORT, () => {
      console.log(`Servidor iniciado en http://localhost:${PORT} [db=${databaseDialect || getDbDialect()}]`);

      if (liveReloadServer) {
        setTimeout(() => {
          liveReloadServer.refresh('/');
        }, 300);
      }
    });
  } catch (error) {
    console.error('No se pudo iniciar la aplicacion:', error);
    process.exit(1);
  }
}

startServer();
