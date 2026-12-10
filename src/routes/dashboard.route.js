const { Router } = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { loadOrganization } = require('../middlewares/loadOrganization');

const router = Router();

router.get('/summary', authMiddleware, loadOrganization, dashboardController.getSummary);

module.exports = router;