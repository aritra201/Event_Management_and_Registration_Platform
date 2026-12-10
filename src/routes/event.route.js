const { Router } = require('express');
const eventController = require('../controllers/event.controller');
const landingPageController = require('../controllers/landingPage.controller');
const formFieldController = require('../controllers/formField.controller');
const ticketCategoryController = require('../controllers/ticketCategory.controller');
const orgRegistrationController = require('../controllers/orgRegistration.controller');
const eventDto = require('../model/dto/event.dto');
const landingPageDto = require('../model/dto/landingPage.dto');
const formFieldDto = require('../model/dto/formField.dto');
const ticketCategoryDto = require('../model/dto/ticketCategory.dto');
const registrationDto = require('../model/dto/registration.dto');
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

router.post(
  '/:eventId/landing-page/sections',
  ...eventIdChain,
  landingPageDto.createSectionValidation,
  validateRequest,
  landingPageController.addSection
);

router.put(
  '/:eventId/landing-page/sections/reorder',
  ...eventIdChain,
  landingPageDto.reorderSectionsValidation,
  validateRequest,
  landingPageController.reorderSections
);

router.put(
  '/:eventId/landing-page/sections/:sectionId',
  ...eventIdChain,
  landingPageDto.sectionIdParamValidation,
  landingPageDto.updateSectionValidation,
  validateRequest,
  landingPageController.updateSection
);

router.delete(
  '/:eventId/landing-page/sections/:sectionId',
  ...eventIdChain,
  landingPageDto.sectionIdParamValidation,
  validateRequest,
  landingPageController.deleteSection
);

router.get('/:eventId/form-fields', ...eventIdChain, formFieldController.listFields);

router.post(
  '/:eventId/form-fields',
  ...eventIdChain,
  formFieldDto.createFormFieldValidation,
  validateRequest,
  formFieldController.createField
);

router.put(
  '/:eventId/form-fields/reorder',
  ...eventIdChain,
  formFieldDto.reorderFormFieldsValidation,
  validateRequest,
  formFieldController.reorderFields
);

router.put(
  '/:eventId/form-fields/:fieldId',
  ...eventIdChain,
  formFieldDto.fieldIdParamValidation,
  formFieldDto.updateFormFieldValidation,
  validateRequest,
  formFieldController.updateField
);

router.delete(
  '/:eventId/form-fields/:fieldId',
  ...eventIdChain,
  formFieldDto.fieldIdParamValidation,
  validateRequest,
  formFieldController.deleteField
);

router.get(
  '/:eventId/ticket-categories',
  ...eventIdChain,
  ticketCategoryController.listCategories
);

router.post(
  '/:eventId/ticket-categories',
  ...eventIdChain,
  ticketCategoryDto.createTicketCategoryValidation,
  validateRequest,
  ticketCategoryController.createCategory
);

router.put(
  '/:eventId/ticket-categories/:categoryId',
  ...eventIdChain,
  ticketCategoryDto.categoryIdParamValidation,
  ticketCategoryDto.updateTicketCategoryValidation,
  validateRequest,
  ticketCategoryController.updateCategory
);

router.delete(
  '/:eventId/ticket-categories/:categoryId',
  ...eventIdChain,
  ticketCategoryDto.categoryIdParamValidation,
  validateRequest,
  ticketCategoryController.deleteCategory
);

router.get('/:eventId/stats', ...eventIdChain, eventController.getEventStats);

router.get(
  '/:eventId/registrations/export',
  ...eventIdChain,
  registrationDto.listRegistrationsQueryValidation,
  validateRequest,
  orgRegistrationController.exportRegistrations
);

router.get(
  '/:eventId/registrations',
  ...eventIdChain,
  registrationDto.listRegistrationsQueryValidation,
  validateRequest,
  orgRegistrationController.listRegistrations
);

router.get(
  '/:eventId/registrations/:registrationId',
  ...eventIdChain,
  registrationDto.registrationIdParamValidation,
  validateRequest,
  orgRegistrationController.getRegistration
);

router.patch(
  '/:eventId/registrations/:registrationId/cancel',
  ...eventIdChain,
  registrationDto.registrationIdParamValidation,
  validateRequest,
  orgRegistrationController.cancelRegistration
);

router.get('/:eventId/preview', ...eventIdChain, eventController.previewEvent);

router.patch('/:eventId/publish', ...eventIdChain, eventController.publishEvent);
router.patch('/:eventId/unpublish', ...eventIdChain, eventController.unpublishEvent);
router.patch('/:eventId/close-registrations', ...eventIdChain, eventController.closeRegistrations);
router.patch('/:eventId/reopen-registrations', ...eventIdChain, eventController.reopenRegistrations);
router.patch('/:eventId/cancel', ...eventIdChain, eventController.cancelEvent);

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