const { Router } = require('express');
const eventController = require('../controllers/event.controller');
const landingPageController = require('../controllers/landingPage.controller');
const eventDto = require('../model/dto/event.dto');
const landingPageDto = require('../model/dto/landingPage.dto');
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

const eventIdChain = [
  ...orgAuth,
  eventDto.eventIdParamValidation,
  validateRequest,
  ownsEvent,
];

router.get('/:eventId/landing-page', ...eventIdChain, landingPageController.getLandingPage);

router.put(
  '/:eventId/landing-page',
  ...eventIdChain,
  landingPageDto.updateLandingPageValidation,
  validateRequest,
  landingPageController.updateLandingPage
);

router.get('/:eventId', ...eventIdChain, eventController.getEventById);

router.put(
  '/:eventId',
  ...eventIdChain,
  eventDto.updateEventValidation,
  validateRequest,
  eventController.updateEvent
);

router.delete('/:eventId', ...eventIdChain, eventController.deleteEvent);

module.exports = router;