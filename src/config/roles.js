const USER_ROLES = ['admin', 'profesor', 'secretaria'];

const ROLE_LABELS = {
  admin: 'Administrador',
  profesor: 'Profesor',
  secretaria: 'Secretaria',
};

const ROLE_SHORT_LABELS = {
  admin: 'ADMIN',
  profesor: 'PROFESOR',
  secretaria: 'SECRETARIA',
};

const ROLE_BADGE_CLASSES = {
  admin: 'is-admin',
  profesor: 'is-profesor',
  secretaria: 'is-secretaria',
};

function isValidRole(role) {
  return USER_ROLES.includes(role);
}

function getRoleLabel(role) {
  return ROLE_LABELS[role] || String(role || '').trim();
}

function getRoleShortLabel(role) {
  return ROLE_SHORT_LABELS[role] || String(role || '').trim().toUpperCase();
}

function getRoleBadgeClass(role) {
  return ROLE_BADGE_CLASSES[role] || 'is-profesor';
}

module.exports = {
  USER_ROLES,
  ROLE_LABELS,
  ROLE_SHORT_LABELS,
  ROLE_BADGE_CLASSES,
  isValidRole,
  getRoleLabel,
  getRoleShortLabel,
  getRoleBadgeClass,
};
