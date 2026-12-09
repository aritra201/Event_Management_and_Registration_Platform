// src/model/init-models.js
const { sequelize } = require('../config/db_conn');
const { DataTypes } = require('sequelize');
const userSchema = require('./schema/user.js');
const refreshTokenSchema = require('./schema/refresh_tokens.js');
const registrationOtpSchema = require('./schema/registration_otps.js');
const organizationSchema = require('./schema/organizations.js');

// Initialize all models
const users = userSchema(sequelize, DataTypes);
const refresh_tokens = refreshTokenSchema(sequelize, DataTypes);
const registration_otps = registrationOtpSchema(sequelize, DataTypes);
const organizations = organizationSchema(sequelize, DataTypes);

registration_otps.belongsTo(users, { foreignKey: 'user_id', as: 'user' });
users.hasMany(registration_otps, { foreignKey: 'user_id', as: 'registration_otps' });
refresh_tokens.belongsTo(users, { foreignKey: 'user_id', as: 'user' });
users.hasMany(refresh_tokens, { foreignKey: 'user_id', as: 'refresh_tokens' });

users.hasOne(organizations, { foreignKey: 'user_id', as: 'organization' });
organizations.belongsTo(users, { foreignKey: 'user_id', as: 'user' });

module.exports = {
  users,
  refresh_tokens,
  registration_otps,
  organizations,
  sequelize,
};