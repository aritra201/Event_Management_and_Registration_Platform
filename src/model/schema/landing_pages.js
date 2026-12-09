module.exports = function (sequelize, DataTypes) {
  return sequelize.define(
    'landing_pages',
    {
      id: {
        autoIncrement: true,
        type: DataTypes.BIGINT,
        allowNull: false,
        primaryKey: true,
      },
      event_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        references: { model: 'events', key: 'id' },
      },
      template: {
        type: DataTypes.STRING(30),
        allowNull: false,
        defaultValue: 'classic',
      },
      heading: { type: DataTypes.STRING(255), allowNull: true },
      subheading: { type: DataTypes.STRING(500), allowNull: true },
      hero_image_url: { type: DataTypes.TEXT, allowNull: true },
      cta_text: {
        type: DataTypes.STRING(60),
        allowNull: true,
        defaultValue: 'Register Now',
      },
      highlights: { type: DataTypes.JSONB, allowNull: true },
      theme: { type: DataTypes.JSONB, allowNull: true },
      seo_title: { type: DataTypes.STRING(255), allowNull: true },
      seo_description: { type: DataTypes.TEXT, allowNull: true },
    },
    {
      sequelize,
      tableName: 'landing_pages',
      schema: 'public',
      timestamps: true,
      indexes: [
        { name: 'landing_pages_pkey', unique: true, fields: [{ name: 'id' }] },
        { name: 'landing_pages_event_id_key', unique: true, fields: [{ name: 'event_id' }] },
      ],
    }
  );
};
