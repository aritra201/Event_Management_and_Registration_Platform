module.exports = function (sequelize, DataTypes) {
  return sequelize.define(
    'registrations',
    {
      id: {
        autoIncrement: true,
        type: DataTypes.BIGINT,
        allowNull: false,
        primaryKey: true,
      },
      registration_code: {
        type: DataTypes.STRING(20),
        allowNull: false,
        unique: true,
      },
      event_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        references: { model: 'events', key: 'id' },
      },
      ticket_category_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        references: { model: 'ticket_categories', key: 'id' },
      },
      full_name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      country_code: {
        type: DataTypes.STRING(8),
        allowNull: true,
      },
      phone: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      answers: {
        type: DataTypes.JSONB,
        allowNull: false,
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'confirmed',
      },
      email_sent_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      ticket_png_url: {
        type: DataTypes.STRING(512),
        allowNull: true,
      },
      ticket_pdf_url: {
        type: DataTypes.STRING(512),
        allowNull: true,
      },
    },
    {
      sequelize,
      tableName: 'registrations',
      schema: 'public',
      timestamps: true,
      indexes: [
        { name: 'registrations_pkey', unique: true, fields: [{ name: 'id' }] },
        { name: 'registrations_registration_code_key', unique: true, fields: [{ name: 'registration_code' }] },
        { name: 'registrations_event_id_idx', fields: [{ name: 'event_id' }] },
        { name: 'registrations_ticket_category_id_idx', fields: [{ name: 'ticket_category_id' }] },
        {
          name: 'registrations_event_id_created_at_idx',
          fields: [{ name: 'event_id' }, { name: 'createdAt' }],
        },
        {
          name: 'registrations_event_id_email_key',
          unique: true,
          fields: [{ name: 'event_id' }, { name: 'email' }],
        },
      ],
    }
  );
};