const Pusher = require('pusher');

let pusherClient;

function getRealtimeConfig() {
  return {
    appId: String(process.env.PUSHER_APP_ID || '').trim(),
    key: String(process.env.PUSHER_KEY || '').trim(),
    secret: String(process.env.PUSHER_SECRET || '').trim(),
    cluster: String(process.env.PUSHER_CLUSTER || '').trim(),
  };
}

function isRealtimeEnabled() {
  const config = getRealtimeConfig();
  return Boolean(config.appId && config.key && config.secret && config.cluster);
}

function getPusherClient() {
  if (!isRealtimeEnabled()) {
    return null;
  }

  if (!pusherClient) {
    const config = getRealtimeConfig();
    pusherClient = new Pusher({
      appId: config.appId,
      key: config.key,
      secret: config.secret,
      cluster: config.cluster,
      useTLS: true,
    });
  }

  return pusherClient;
}

function getUserChannelName(userId) {
  return `private-user-${String(userId)}`;
}

function isValidUserChannelName(channelName, userId) {
  return String(channelName || '') === getUserChannelName(userId);
}

function getClientConfig() {
  const key = String(process.env.PUSHER_KEY || '').trim();
  const cluster = String(process.env.PUSHER_CLUSTER || '').trim();

  if (!key || !cluster) {
    return null;
  }

  return {
    key,
    cluster,
  };
}

function authorizeUserChannel(socketId, channelName, user) {
  const client = getPusherClient();

  if (!client || !user || !isValidUserChannelName(channelName, user.id)) {
    return null;
  }

  return client.authorizeChannel(socketId, channelName, {
    user_id: String(user.id),
    user_info: {
      full_name: user.fullName || user.full_name || '',
      username: user.username || '',
      role: user.role || '',
    },
  });
}

async function publishToUsers(userIds, eventName, payload) {
  const client = getPusherClient();

  if (!client) {
    return false;
  }

  const uniqueUserIds = [...new Set((Array.isArray(userIds) ? userIds : []).map((value) => Number.parseInt(String(value), 10)).filter(Number.isInteger))];

  if (!uniqueUserIds.length) {
    return false;
  }

  await Promise.all(
    uniqueUserIds.map((userId) => client.trigger(getUserChannelName(userId), eventName, payload))
  );

  return true;
}

module.exports = {
  authorizeUserChannel,
  getClientConfig,
  getUserChannelName,
  isRealtimeEnabled,
  publishToUsers,
};
