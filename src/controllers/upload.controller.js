const uploadService = require('../services/upload.service');
const { success, error } = require('../utils/responseBuilder');

async function uploadImage(req, res) {
  try {
    const folder = req.body?.folder?.trim() || 'event-platform';
    const data = await uploadService.uploadImageFile(req.file, { folder });
    return success.created(res, 'Image uploaded successfully', data);
  } catch (err) {
    if (err.statusCode === 400) {
      return error.badRequest(res, err.message);
    }
    if (err.statusCode === 503) {
      return error.serviceUnavailable(res, err.message);
    }
    return error.internal(res, 'Image upload failed', err);
  }
}

module.exports = { uploadImage };