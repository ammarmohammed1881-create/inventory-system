/**
 * Auth Routes
 */
const express = require('express');
const router = express.Router();
const { register, login, getMe, changePassword, logout, refreshToken } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refreshToken);
router.use(protect);
router.get('/me', getMe);
router.put('/change-password', changePassword);
router.post('/logout', logout);

module.exports = router;
