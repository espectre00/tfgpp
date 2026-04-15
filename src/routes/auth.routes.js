const express = require('express');

const authController = require('../controllers/auth.controller');
const { requireGuest, requireAuth } = require('../middleware/auth.middleware');
const { loginValidator } = require('../validators/auth.validators');

const router = express.Router();

router.get('/login', requireGuest, authController.showLogin);
router.post('/login', requireGuest, loginValidator, authController.login);
router.post('/logout', requireAuth, authController.logout);

module.exports = router;
