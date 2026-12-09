const express = require('express');
const router = express.Router();
const authRoute = require('./auth.route');
const userRoute = require('./user.route');
const organizationRoute = require('./organization.route');

router.use('/auth', authRoute);
router.use('/user', userRoute);
router.use('/organization', organizationRoute);


module.exports = router
