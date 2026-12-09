const { Router } = require('express');
const uploadController = require('../controllers/upload.controller');
const { authMiddleware } = require('../middlewares/authMiddleware');
const { loadOrganization } = require('../middlewares/loadOrganization');
const { uploadSingleImage } = require('../middlewares/upload');

const router = Router();

router.post(
  '/image',
  authMiddleware,
  loadOrganization,
  uploadSingleImage('file'),
  uploadController.uploadImage
);

module.exports = router;