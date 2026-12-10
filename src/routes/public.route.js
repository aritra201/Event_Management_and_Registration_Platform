const { Router } = require('express');
const publicController = require('../controllers/public.controller');
const publicDto = require('../model/dto/public.dto');
const { validateRequest } = require('../middlewares/requestValidator');

const router = Router();

router.get(
  '/events/:slug',
  publicDto.slugParamValidation,
  validateRequest,
  publicController.getPublicEvent
);

router.post(
  '/events/:slug/register',
  publicDto.slugParamValidation,
  publicDto.publicRegisterValidation,
  validateRequest,
  publicController.register
);

router.get(
  '/registrations/:registrationCode',
  publicDto.registrationCodeParamValidation,
  validateRequest,
  publicController.getRegistration
);

router.get(
  '/registrations/:registrationCode/ticket',
  publicDto.registrationCodeParamValidation,
  publicDto.ticketFormatQueryValidation,
  validateRequest,
  publicController.downloadTicket
);

module.exports = router;