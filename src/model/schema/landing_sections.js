module.exports = function (sequelize, DataTypes) {
  return sequelize.define(
    'landing_sections',
    {
      id: {
        autoIncrement: true,
        type: DataTypes.BIGINT,
        allowNull: false,
        primaryKey: true,
      },
      landing_page_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        references: { model: 'landing_pages', key: 'id' },
      },
      type: { type: DataTypes.STRING(20), allowNull: false },
      title: { type: DataTypes.STRING(255), allowNull: true },
      content: { type: DataTypes.JSONB, allowNull: true },
      position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      is_visible: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    },
    {
      sequelize,
      tableName: 'landing_sections',
      schema: 'public',
      timestamps: true,
      indexes: [
        { name: 'landing_sections_pkey', unique: true, fields: [{ name: 'id' }] },
        { name: 'landing_sections_landing_page_id_idx', fields: [{ name: 'landing_page_id' }] },
      ],
    }
  );
};
