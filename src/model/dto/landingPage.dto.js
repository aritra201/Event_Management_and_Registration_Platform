const { body } = require('express-validator');
const { LANDING_TEMPLATES } = require('../../common/constant');

const updateLandingPageValidation = [
  body('template')
    .optional()
    .trim()
    .isIn(LANDING_TEMPLATES)
    .withMessage('Invalid template'),

  body('heading').optional({ values: 'falsy' }).trim().isLength({ max: 255 }),
  body('subheading').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
  body('hero_image_url')
    .optional({ values: 'falsy' })
    .trim()
    .isURL()
    .withMessage('hero_image_url must be valid'),
  body('cta_text').optional({ values: 'falsy' }).trim().isLength({ max: 60 }),

  body('highlights').optional().isArray({ max: 10 }),
  body('highlights.*').optional().trim().isLength({ max: 120 }),

  body('theme').optional().isObject(),
  body('seo_title').optional({ values: 'falsy' }).trim().isLength({ max: 255 }),
  body('seo_description').optional({ values: 'falsy' }).trim().isLength({ max: 2000 }),
];

module.exports = { updateLandingPageValidation };