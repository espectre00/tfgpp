require('./src/config/env');

const { ensureDatabaseReady, getDbDialect } = require('./src/database/connection');
const app = require('./src/app');

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    const databaseDialect = await ensureDatabaseReady();

    app.listen(PORT, () => {
      console.log(`Servidor iniciado en http://localhost:${PORT} [db=${databaseDialect || getDbDialect()}]`);
    });
  } catch (error) {
    console.error('No se pudo iniciar la aplicacion:', error);
    process.exit(1);
  }
}

startServer();
