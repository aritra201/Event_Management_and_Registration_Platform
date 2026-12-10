// src/model/init-models.js
const { sequelize } = require('../config/db_conn');
const { DataTypes } = require('sequelize');
const userSchema = require('./schema/user.js');
const refreshTokenSchema = require('./schema/refresh_tokens.js');
const registrationOtpSchema = require('./schema/registration_otps.js');
const organizationSchema = require('./schema/organizations.js');
const eventSchema = require('./schema/events.js');
const landingPageSchema = require('./schema/landing_pages.js');
const formFieldSchema = require('./schema/form_fields.js');
const landingSectionSchema = require('./schema/landing_sections.js');
const ticketCategorySchema = require('./schema/ticket_categories.js');
const registrationSchema = require('./schema/registrations.js');

// Initialize all models
const users = userSchema(sequelize, DataTypes);
const refresh_tokens = refreshTokenSchema(sequelize, DataTypes);
const registration_otps = registrationOtpSchema(sequelize, DataTypes);
const organizations = organizationSchema(sequelize, DataTypes);
const events = eventSchema(sequelize, DataTypes);
const landing_pages = landingPageSchema(sequelize, DataTypes);
const form_fields = formFieldSchema(sequelize, DataTypes);
const landing_sections = landingSectionSchema(sequelize, DataTypes);
const ticket_categories = ticketCategorySchema(sequelize, DataTypes);
const registrations = registrationSchema(sequelize, DataTypes);

registration_otps.belongsTo(users, { foreignKey: 'user_id', as: 'user' });
users.hasMany(registration_otps, { foreignKey: 'user_id', as: 'registration_otps' });
refresh_tokens.belongsTo(users, { foreignKey: 'user_id', as: 'user' });
users.hasMany(refresh_tokens, { foreignKey: 'user_id', as: 'refresh_tokens' });

users.hasOne(organizations, { foreignKey: 'user_id', as: 'organization' });
organizations.belongsTo(users, { foreignKey: 'user_id', as: 'user' });

organizations.hasMany(events, { foreignKey: 'organization_id', as: 'events' });
events.belongsTo(organizations, { foreignKey: 'organization_id', as: 'organization' });

events.hasOne(landing_pages, { foreignKey: 'event_id', as: 'landing_page' });
landing_pages.belongsTo(events, { foreignKey: 'event_id', as: 'event' });

events.hasMany(form_fields, { foreignKey: 'event_id', as: 'form_fields' });
form_fields.belongsTo(events, { foreignKey: 'event_id', as: 'event' });

landing_pages.hasMany(landing_sections, { foreignKey: 'landing_page_id', as: 'sections' });
landing_sections.belongsTo(landing_pages, { foreignKey: 'landing_page_id', as: 'landing_page' });

events.hasMany(ticket_categories, { foreignKey: 'event_id', as: 'ticket_categories' });
ticket_categories.belongsTo(events, { foreignKey: 'event_id', as: 'event' });

events.hasMany(registrations, { foreignKey: 'event_id', as: 'registrations' });
registrations.belongsTo(events, { foreignKey: 'event_id', as: 'event' });

ticket_categories.hasMany(registrations, { foreignKey: 'ticket_category_id', as: 'registrations' });
registrations.belongsTo(ticket_categories, { foreignKey: 'ticket_category_id', as: 'ticket_category' });

module.exports = {
  users,
  refresh_tokens,
  registration_otps,
  organizations,
  events,
  landing_pages,
  form_fields,
  landing_sections,
  ticket_categories,
  registrations,
  sequelize,
};