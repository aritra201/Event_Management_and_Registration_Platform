const { Router } = require('express');
const adminController = require('../controllers/admin.controller');
const adminDto = require('../model/dto/admin.dto');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { requireRole } = require('../middlewares/requireRole');
const { validateRequest } = require('../middlewares/requestValidator');
const { ROLE } = require('../common/constant');

const router = Router();

const adminAuth = [authMiddleware, requireRole(ROLE.ADMIN)];

router.get('/stats', ...adminAuth, adminController.getStats);

router.get(
  '/organizations',
  ...adminAuth,
  adminDto.listOrganizationsQueryValidation,
  validateRequest,
  adminController.listOrganizations
);

router.patch(
  '/organizations/:orgId/status',
  ...adminAuth,
  adminDto.orgIdParamValidation,
  adminDto.updateOrganizationStatusValidation,
  validateRequest,
  adminController.updateOrganizationStatus
);

router.get(
  '/events',
  ...adminAuth,
  adminDto.listEventsQueryValidation,
  validateRequest,
  adminController.listEvents
);

router.patch(
  '/events/:eventId/take-down',
  ...adminAuth,
  adminDto.eventIdParamValidation,
  validateRequest,
  adminController.takeDownEvent
);

module.exports = router;