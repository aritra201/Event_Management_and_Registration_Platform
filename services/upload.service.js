const { Readable } = require('stream');
const { ensureCloudinaryConfigured } = require('../config/cloudinary');

function uploadImageBuffer(buffer, { folder = 'event-platform' } = {}) {
  const cloudinary = ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(result);
      }
    );

    Readable.from(buffer).pipe(stream);
  });
}

async function uploadImageFile(file, options = {}) {
  if (!file?.buffer?.length) {
    const err = new Error('Image file is required');
    err.statusCode = 400;
    throw err;
  }

  const result = await uploadImageBuffer(file.buffer, options);

  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
  };
}

module.exports = { uploadImageFile };