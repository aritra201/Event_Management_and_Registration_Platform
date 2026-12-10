const express = require('express');
const router = express.Router();
const authRoute = require('./auth.route');
const userRoute = require('./user.route');
const organizationRoute = require('./organization.route');
const uploadRoute = require('./upload.route');
const eventRoute = require('./event.route');
const formFieldRoute = require('./formField.route');
const publicRoute = require('./public.route');
const dashboardRoute = require('./dashboard.route');
const adminRoute = require('./admin.route');

router.use('/auth', authRoute);
router.use('/user', userRoute);
router.use('/organization', organizationRoute);
router.use('/uploads', uploadRoute);
router.use('/events', eventRoute);
router.use('/public', publicRoute);
router.use('/dashboard', dashboardRoute);
router.use('/admin', adminRoute);
router.use('/', formFieldRoute);

module.exports = router
