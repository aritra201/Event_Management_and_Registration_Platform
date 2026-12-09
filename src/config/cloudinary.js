const cloudinary = require('cloudinary').v2;

function ensureCloudinaryConfigured() {
  if (!process.env.CLOUDINARY_URL) {
    const err = new Error('CLOUDINARY_URL is not configured');
    err.statusCode = 503;
    throw err;
  }
  cloudinary.config({ secure: true });
  return cloudinary;
}

module.exports = { ensureCloudinaryConfigured, cloudinary };