const { Router } = require('express');
const organizationController = require('../controllers/organization.controller');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { loadOrganization } = require('../middlewares/loadOrganization');

const router = Router();

router.get('/me', authMiddleware, loadOrganization, organizationController.getMe);

module.exports = router;