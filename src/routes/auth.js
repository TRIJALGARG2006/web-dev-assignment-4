const express = require('express');
const {
  signup,
  login,
  logout,
  getProfile,
  adminDashboard,
} = require('../controllers/authController');
const { requireAuth, requireRole } = require('../middleware/authenticate');

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getProfile);
router.get('/admin', requireAuth, requireRole('admin'), adminDashboard);

module.exports = router;
