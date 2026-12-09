const express = require('express');
const router = express.Router();
const authRoute = require('./auth.route');
const userRoute = require('./user.route');
const organizationRoute = require('./organization.route');
const uploadRoute = require('./upload.route');
const eventRoute = require('./event.route');

router.use('/auth', authRoute);
router.use('/user', userRoute);
router.use('/organization', organizationRoute);
router.use('/uploads', uploadRoute);
router.use('/events', eventRoute);


module.exports = router
