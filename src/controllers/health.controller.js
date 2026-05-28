const { ensureDatabaseReady } = require('../database/connection');

async function getHealth(req, res) {
  const payload = {
    ok: true,
    status: 'healthy',
    database: 'ok',
    timestamp: new Date().toISOString(),
  };

  try {
    await ensureDatabaseReady();
    return res.status(200).json(payload);
  } catch (error) {
    return res.status(503).json({
      ...payload,
      ok: false,
      status: 'unhealthy',
      database: 'error',
    });
  }
}

module.exports = {
  getHealth,
};
