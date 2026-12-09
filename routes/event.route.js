const { Router } = require('express');
const eventController = require('../controllers/event.controller');
const eventDto = require('../model/dto/event.dto');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { loadOrganization } = require('../middlewares/loadOrganization');
const { validateRequest } = require('../middlewares/requestValidator');

const router = Router();

const orgAuth = [authMiddleware, loadOrganization];

router.post(
  '/',
  ...orgAuth,
  eventDto.createEventValidation,
  validateRequest,
  eventController.createEvent
);

module.exports = router;