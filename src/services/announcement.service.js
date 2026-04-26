const announcementModel = require('../models/announcement.model');

function parseAnnouncementStats(stats = {}) {
  return {
    total: Number(stats.total) || 0,
    ownCount: Number(stats.ownCount ?? stats.owncount) || 0,
    recentCount: Number(stats.recentCount ?? stats.recentcount) || 0,
  };
}

function parseNotifyEditInput(value) {
  if (Array.isArray(value)) {
    return value.includes('1');
  }

  return value === '1' || value === true;
}

function normalizeAnnouncementFilters(query = {}) {
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 120) : '';

  return {
    search,
  };
}

function getAnnouncementFormValues(input = {}) {
  return {
    title: typeof input.title === 'string' ? input.title.trim() : '',
    content: typeof input.content === 'string' ? input.content.trim() : '',
    notifyEdit: parseNotifyEditInput(input.notifyEdit),
  };
}

function canEditAnnouncement(currentUser, announcement) {
  if (!currentUser || !announcement) {
    return false;
  }

  return currentUser.id === announcement.author_id;
}

function canDeleteAnnouncement(currentUser) {
  return Boolean(currentUser && currentUser.role === 'admin');
}

async function getAnnouncementListData(query, currentUser) {
  const filters = normalizeAnnouncementFilters(query);

  const [stats, announcements] = await Promise.all([
    announcementModel.getAnnouncementStats(currentUser.id),
    announcementModel.listAnnouncements(filters, currentUser.id),
  ]);

  return {
    filters,
    stats: parseAnnouncementStats(stats),
    announcements,
  };
}

async function getAnnouncementById(id) {
  return announcementModel.findAnnouncementById(id);
}

async function getUnreadAnnouncementCount(userId) {
  return announcementModel.getUnreadAnnouncementCount(userId);
}

async function markAnnouncementAsRead(announcementId, currentUser) {
  if (!currentUser || !announcementId) {
    return;
  }

  await announcementModel.markAnnouncementRead(announcementId, currentUser.id);
}

async function createAnnouncement(data, currentUser) {
  const values = getAnnouncementFormValues(data);

  return announcementModel.createAnnouncement({
    ...values,
    authorId: currentUser.id,
  });
}

async function updateAnnouncement(id, data, options = {}) {
  const values = getAnnouncementFormValues(data);
  return announcementModel.updateAnnouncement(id, values, {
    notifyEdit: options.notifyEdit === true,
  });
}

async function deleteAnnouncement(id) {
  return announcementModel.deleteAnnouncement(id);
}

module.exports = {
  normalizeAnnouncementFilters,
  getAnnouncementFormValues,
  canEditAnnouncement,
  canDeleteAnnouncement,
  parseNotifyEditInput,
  getAnnouncementListData,
  getAnnouncementById,
  getUnreadAnnouncementCount,
  markAnnouncementAsRead,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
