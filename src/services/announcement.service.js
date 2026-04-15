const announcementModel = require('../models/announcement.model');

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
    announcementModel.listAnnouncements(filters),
  ]);

  return {
    filters,
    stats: {
      total: stats.total || 0,
      ownCount: stats.ownCount || 0,
      recentCount: stats.recentCount || 0,
    },
    announcements,
  };
}

async function getAnnouncementById(id) {
  return announcementModel.findAnnouncementById(id);
}

async function createAnnouncement(data, currentUser) {
  const values = getAnnouncementFormValues(data);

  return announcementModel.createAnnouncement({
    ...values,
    authorId: currentUser.id,
  });
}

async function updateAnnouncement(id, data) {
  const values = getAnnouncementFormValues(data);
  return announcementModel.updateAnnouncement(id, values);
}

async function deleteAnnouncement(id) {
  return announcementModel.deleteAnnouncement(id);
}

module.exports = {
  normalizeAnnouncementFilters,
  getAnnouncementFormValues,
  canEditAnnouncement,
  canDeleteAnnouncement,
  getAnnouncementListData,
  getAnnouncementById,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
};
