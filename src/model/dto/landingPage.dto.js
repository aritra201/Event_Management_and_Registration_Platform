const { body, param } = require('express-validator');
const { LANDING_TEMPLATES, SECTION_TYPE } = require('../../common/constant');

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

const sectionIdParamValidation = [
  param('sectionId').isInt({ min: 1 }).withMessage('Invalid section id'),
];

const createSectionValidation = [
  body('type')
    .trim()
    .notEmpty()
    .isIn(SECTION_TYPE)
    .withMessage('Invalid section type'),
  body('title').optional({ values: 'falsy' }).trim().isLength({ max: 255 }),
  body('content').optional().isObject().withMessage('content must be an object'),
  body('is_visible').optional().isBoolean(),
];

const updateSectionValidation = [
  body('title').optional({ values: 'falsy' }).trim().isLength({ max: 255 }),
  body('content').optional().isObject(),
  body('is_visible').optional().isBoolean(),
];

const reorderSectionsValidation = [
  body('orderedIds')
    .isArray({ min: 1 })
    .withMessage('orderedIds must be a non-empty array'),
  body('orderedIds.*').isInt({ min: 1 }).withMessage('Each section id must be a positive integer'),
];

module.exports = {
  updateLandingPageValidation,
  sectionIdParamValidation,
  createSectionValidation,
  updateSectionValidation,
  reorderSectionsValidation,
};