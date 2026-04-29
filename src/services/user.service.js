const bcrypt = require('bcrypt');

const { USER_ROLES, isValidRole } = require('../config/roles');
const userModel = require('../models/user.model');

function toCount(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeUserFilters(query = {}) {
  const role = isValidRole(query.role) ? query.role : '';
  const status = query.status === '1' || query.status === '0' ? query.status : '';
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 120) : '';

  return {
    role,
    status,
    search,
  };
}

function getUserFormValues(input = {}) {
  return {
    fullName: typeof input.fullName === 'string' ? input.fullName.trim() : typeof input.full_name === 'string' ? input.full_name.trim() : '',
    username: typeof input.username === 'string' ? input.username.trim() : '',
    email: typeof input.email === 'string' ? input.email.trim() : '',
    role: isValidRole(input.role) ? input.role : 'profesor',
    isActive:
      input.isActive === '0' || input.is_active === 0 || input.is_active === '0'
        ? '0'
        : '1',
    canViewManagementDashboard:
      input.canViewManagementDashboard === '1' ||
      input.can_view_management_dashboard === true ||
      input.can_view_management_dashboard === 'true' ||
      input.can_view_management_dashboard === 1 ||
      input.can_view_management_dashboard === '1'
        ? '1'
        : '0',
  };
}

function canViewManagementDashboard(user) {
  return Boolean(user && (user.canViewManagementDashboard || user.can_view_management_dashboard));
}

function getPasswordFormValues(input = {}) {
  return {
    newPassword: typeof input.newPassword === 'string' ? input.newPassword : '',
    confirmPassword: typeof input.confirmPassword === 'string' ? input.confirmPassword : '',
  };
}

async function getUserListData(query) {
  const filters = normalizeUserFilters(query);

  const [stats, users] = await Promise.all([userModel.getUserStats(), userModel.listUsers(filters)]);

  return {
    filters,
    stats: {
      total: toCount(stats && (stats.total ?? stats.TOTAL)),
      adminCount: toCount(stats && (stats.adminCount ?? stats.admincount)),
      teacherCount: toCount(stats && (stats.teacherCount ?? stats.teachercount)),
      secretaryCount: toCount(stats && (stats.secretaryCount ?? stats.secretarycount)),
      managementDashboardCount: toCount(stats && (stats.managementDashboardCount ?? stats.managementdashboardcount)),
      activeCount: toCount(stats && (stats.activeCount ?? stats.activecount)),
    },
    users,
  };
}

async function getUserById(id) {
  return userModel.findById(id);
}

async function validateUniqueUserFields({ username, email, excludeId = null }) {
  const conflict = await userModel.findUserConflict({ username, email, excludeId });

  if (!conflict) {
    return null;
  }

  if (conflict.username === username) {
    return { field: 'username', message: 'El nombre de usuario ya esta en uso.' };
  }

  return { field: 'email', message: 'El email ya esta en uso.' };
}

async function createUser(data) {
  const passwordHash = await bcrypt.hash(data.password, 10);

  return userModel.createUser({
    fullName: data.fullName,
    username: data.username,
    email: data.email,
    passwordHash,
    role: data.role,
    isActive: data.isActive,
    canViewManagementDashboard: data.canViewManagementDashboard,
  });
}

async function updateUser(id, data) {
  return userModel.updateUser(id, {
    fullName: data.fullName,
    username: data.username,
    email: data.email,
    role: data.role,
    isActive: data.isActive,
    canViewManagementDashboard: data.canViewManagementDashboard,
  });
}

async function toggleUserStatus(targetUser, currentUser) {
  const nextStatus = targetUser.is_active ? 0 : 1;

  if (targetUser.id === currentUser.id) {
    return { error: 'No puedes desactivar tu propia cuenta.' };
  }

  await userModel.updateUserStatus(targetUser.id, nextStatus);
  return { nextStatus };
}

async function resetUserPassword(id, newPassword) {
  const passwordHash = await bcrypt.hash(newPassword, 10);
  return userModel.updateUserPassword(id, passwordHash);
}

async function updateUserProfilePhoto(id, profilePhotoMimeType, profilePhotoData) {
  return userModel.updateUserProfilePhoto(id, profilePhotoMimeType, profilePhotoData);
}

async function getUserProfilePhotoById(id) {
  return userModel.findProfilePhotoByUserId(id);
}

function canChangeOwnAdminRole(targetUser, currentUser, nextRole) {
  return !(targetUser.id === currentUser.id && targetUser.role === 'admin' && nextRole !== 'admin');
}

function canChangeOwnActiveState(targetUser, currentUser, nextStatus) {
  return !(targetUser.id === currentUser.id && Number(nextStatus) !== 1);
}

module.exports = {
  USER_ROLES,
  normalizeUserFilters,
  getUserFormValues,
  getPasswordFormValues,
  getUserListData,
  getUserById,
  validateUniqueUserFields,
  createUser,
  updateUser,
  toggleUserStatus,
  resetUserPassword,
  updateUserProfilePhoto,
  getUserProfilePhotoById,
  canChangeOwnAdminRole,
  canChangeOwnActiveState,
  canViewManagementDashboard,
};
