const bcrypt = require('bcrypt');

const userModel = require('../models/user.model');

async function authenticateUser(identity, password) {
  const user = await userModel.findByIdentity(identity);

  if (!user || !user.is_active) {
    return null;
  }

  const isValidPassword = await bcrypt.compare(password, user.password_hash);

  if (!isValidPassword) {
    return null;
  }

  return {
    id: user.id,
    fullName: user.full_name,
    username: user.username,
    email: user.email,
    role: user.role,
    canViewManagementDashboard: Boolean(user.can_view_management_dashboard),
    profilePhotoUrl: user.profile_photo_url || null,
  };
}

module.exports = {
  authenticateUser,
};
