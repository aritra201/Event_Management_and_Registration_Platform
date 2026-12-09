const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env') });

const port = process.env.PORT || 3005;

function stripEnvQuotes(value) {
    if (value == null || value === '') return value;
    const trimmed = String(value).trim();
    if (
        (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
        (trimmed.startsWith("'") && trimmed.endsWith("'"))
    ) {
        return trimmed.slice(1, -1);
    }
    return trimmed;
}

module.exports = {
    port,
    frontendUrl: process.env.FRONTEND_URL,
    backendApiBase: process.env.BACKEND_API_BASE,
    node_env: process.env.NODE_ENV,
    dbConfig: {
        host: process.env.DB_HOST,
        dialect: process.env.DB_DIALECT || 'postgres',
        database: process.env.DB_NAME,
        username: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD,
        logging: process.env.DB_LOGGING === 'true',
        port: process.env.DB_PORT,
        // DB_SYNC=yes or DB_SYNC=true to sync (requires CREATE on schema)
        sync: process.env.DB_SYNC === 'yes' || process.env.DB_SYNC === 'true',
        // DB_ALTER=true or DB_ALTER=yes adds/modifies columns on sync (requires ALTER on schema)
        alter: process.env.DB_ALTER === 'true' || process.env.DB_ALTER === 'yes',

    },

    authConfig: {
        JWT_SECRET: process.env.JWT_SECRET,
        JWT_SECRET_REFRESH: process.env.JWT_SECRET_REFRESH,
        JWT_ACCESS_EXPIRY: process.env.JWT_ACCESS_EXPIRY,
        JWT_REFRESH_EXPIRY: process.env.JWT_REFRESH_EXPIRY,
        GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    },

    redisConfig: {
        host: process.env.REDIS_HOST,
        port: Number(process.env.REDIS_PORT),
        password: process.env.REDIS_PASSWORD,
    },
    redisQueueName: process.env.NODE_ENV === 'production'
        ? process.env.REDIS_QUEUE_NAME_PRODUCTION
        : process.env.REDIS_QUEUE_NAME_DEVELOPMENT,

    awsConfig: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
        region: process.env.AWS_REGION,
        bucketName: process.env.S3_BUCKET_NAME,
    },

    multerConfig: {
        maxFieldSize: process.env.MULTER_FIELD_SIZE || 10 * 1024 * 1024,
        maxFieldNameSize: process.env.MULTER_FIELD_NAME_SIZE || 100,
        maxFileSize: process.env.MULTER_FILE_SIZE || 50 * 1024 * 1024,
        maxFiles: process.env.MULTER_FILES_LIMIT || 10,
        maxParts: process.env.MULTER_PARTS_LIMIT || 100,
        maxHeaderPairs: process.env.MULTER_HEADER_PAIRS_LIMIT || 200,
    },

    nodemailerConfig: {
        host: process.env.MAIL_HOST,
        port: Number(process.env.MAIL_PORT) || 587,
        secure: process.env.MAIL_SECURE === 'true',
        auth: {
            user: stripEnvQuotes(process.env.MAIL_USERNAME),
            pass: stripEnvQuotes(process.env.MAIL_PASSWORD),
        },
    },
    mailFrom: {
        name: stripEnvQuotes(process.env.MAIL_FROM_NAME) || 'Event Platform',
        address: stripEnvQuotes(process.env.MAIL_FROM_ADDRESS),
    },

    cloudinaryUrl: process.env.CLOUDINARY_URL,
};
