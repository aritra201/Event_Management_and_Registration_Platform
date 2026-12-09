module.exports = function (sequelize, DataTypes) {
  return sequelize.define(
    'events',
    {
      id: {
        autoIncrement: true,
        type: DataTypes.BIGINT,
        allowNull: false,
        primaryKey: true,
      },
      organization_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        references: {
          model: 'organizations',
          key: 'id',
        },
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      slug: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      category: {
        type: DataTypes.STRING(80),
        allowNull: true,
      },
      mode: {
        type: DataTypes.STRING(10),
        allowNull: true,
      },
      venue: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      online_link: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      start_date: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      end_date: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      start_time: {
        type: DataTypes.TIME,
        allowNull: true,
      },
      end_time: {
        type: DataTypes.TIME,
        allowNull: true,
      },
      organizer_name: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      contact_email: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      contact_phone: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      banner_url: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      logo_url: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      gallery: {
        type: DataTypes.JSONB,
        allowNull: true,
      },
      video_url: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'draft',
      },
      registration_start_at: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      registration_end_at: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      max_registrations: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      registrations_closed: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      published_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      tableName: 'events',
      schema: 'public',
      timestamps: true,
      paranoid: true,
      indexes: [
        {
          name: 'events_pkey',
          unique: true,
          fields: [{ name: 'id' }],
        },
        {
          name: 'events_slug_key',
          unique: true,
          fields: [{ name: 'slug' }],
        },
        {
          name: 'events_organization_id_idx',
          fields: [{ name: 'organization_id' }],
        },
        {
          name: 'events_status_idx',
          fields: [{ name: 'status' }],
        },
      ],
    }
  );
};
