const { Router } = require('express');
const formFieldController = require('../controllers/formField.controller');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { loadOrganization } = require('../middlewares/loadOrganization');

const router = Router();

router.get(
  '/form-field-presets',
  authMiddleware,
  loadOrganization,
  formFieldController.getPresets
);

module.exports = router;