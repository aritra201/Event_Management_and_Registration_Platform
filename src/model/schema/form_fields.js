module.exports = function (sequelize, DataTypes) {
  return sequelize.define(
    'form_fields',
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
      label: { type: DataTypes.STRING(255), allowNull: false },
      field_key: { type: DataTypes.STRING(80), allowNull: false },
      type: { type: DataTypes.STRING(20), allowNull: false },
      placeholder: { type: DataTypes.STRING(255), allowNull: true },
      is_required: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      options: { type: DataTypes.JSONB, allowNull: true },
      validation: { type: DataTypes.JSONB, allowNull: true },
      position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      is_system: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    {
      sequelize,
      tableName: 'form_fields',
      schema: 'public',
      timestamps: true,
      indexes: [
        { name: 'form_fields_pkey', unique: true, fields: [{ name: 'id' }] },
        { name: 'form_fields_event_id_idx', fields: [{ name: 'event_id' }] },
        {
          name: 'form_fields_event_id_field_key_key',
          unique: true,
          fields: [{ name: 'event_id' }, { name: 'field_key' }],
        },
      ],
    }
  );
};
