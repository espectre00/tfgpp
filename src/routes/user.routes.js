const express = require('express');

const userController = require('../controllers/user.controller');
const { requireAdmin } = require('../middleware/role.middleware');
const {
  createUserValidator,
  updateUserValidator,
  resetPasswordValidator,
} = require('../validators/user.validators');

const router = express.Router();

router.use('/usuarios', requireAdmin);

router.get('/usuarios', userController.listUsers);
router.get('/usuarios/nuevo', userController.showNewUser);
router.post('/usuarios', createUserValidator, userController.createUser);
router.get('/usuarios/:id/editar', userController.showEditUser);
router.post('/usuarios/:id', updateUserValidator, userController.updateUser);
router.post('/usuarios/:id/toggle', userController.toggleUserStatus);
router.post('/usuarios/:id/reset-password', resetPasswordValidator, userController.resetUserPassword);

module.exports = router;
