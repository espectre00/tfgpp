const realtimeService = require('../services/realtime.service');

function authorizeChannel(req, res) {
  const socketId = String(req.body.socket_id || '').trim();
  const channelName = String(req.body.channel_name || '').trim();

  if (!socketId || !channelName) {
    return res.status(400).json({
      ok: false,
      error: 'Solicitud de autenticacion realtime no valida.',
    });
  }

  const auth = realtimeService.authorizeUserChannel(socketId, channelName, req.session.user);

  if (!auth) {
    return res.status(403).json({
      ok: false,
      error: 'No tienes permisos para este canal realtime.',
    });
  }

  return res.json(auth);
}

module.exports = {
  authorizeChannel,
};
