const { Router } = require('express');
const userController = require('../controllers/user.controller');
const { authMiddleware } = require('../middlewares/authMiddleware');

const router = Router();

router.get('/profile', authMiddleware, userController.getUserProfile);

module.exports = router; 