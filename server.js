require('./src/config/env');

const { ensureSchema } = require('./src/database/schema');
const app = require('./src/app');

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  try {
    await ensureSchema();
    app.listen(PORT, () => {
      console.log(`Servidor iniciado en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('No se pudo iniciar la aplicacion:', error);
    process.exit(1);
  }
}

startServer();
