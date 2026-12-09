const multer = require('multer');

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(new Error('Only PNG, JPEG, and WebP images are allowed'));
  },
});

function uploadSingleImage(fieldName = 'file') {
  return (req, res, next) => {
    imageUpload.single(fieldName)(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          err.message = 'Image must be 5 MB or smaller';
        }
        err.statusCode = 400;
      } else if (err) {
        err.statusCode = 400;
      }
      next(err);
    });
  };
}

module.exports = { uploadSingleImage };