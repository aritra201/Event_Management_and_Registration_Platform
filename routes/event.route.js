const { Router } = require('express');
const eventController = require('../controllers/event.controller');
const eventDto = require('../model/dto/event.dto');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { loadOrganization } = require('../middlewares/loadOrganization');
const { ownsEvent } = require('../middlewares/ownsEvent');
const { validateRequest } = require('../middlewares/requestValidator');

const router = Router();

const orgAuth = [authMiddleware, loadOrganization];

router.get(
  '/',
  ...orgAuth,
  eventDto.listEventsQueryValidation,
  validateRequest,
  eventController.listEvents
);

router.post(
  '/',
  ...orgAuth,
  eventDto.createEventValidation,
  validateRequest,
  eventController.createEvent
);

router.get(
  '/:eventId',
  ...orgAuth,
  eventDto.eventIdParamValidation,
  validateRequest,
  ownsEvent,
  eventController.getEventById
);

module.exports = router;