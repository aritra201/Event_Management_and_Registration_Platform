const { Router } = require('express');
const organizationController = require('../controllers/organization.controller');
const organizationDto = require('../model/dto/organization.dto');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { loadOrganization } = require('../middlewares/loadOrganization');
const { validateRequest } = require('../middlewares/requestValidator');

const router = Router();

const orgAuth = [authMiddleware, loadOrganization];

router.post(
  '/setup',
  authMiddleware,
  organizationDto.setupOrganizationValidation,
  validateRequest,
  organizationController.setupOrganization
);

router.get('/me', ...orgAuth, organizationController.getMe);
router.put(
  '/me',
  ...orgAuth,
  organizationDto.updateOrganizationValidation,
  validateRequest,
  organizationController.updateMe
);

module.exports = router;