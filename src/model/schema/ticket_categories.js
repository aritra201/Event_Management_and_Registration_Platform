module.exports = function (sequelize, DataTypes) {
  return sequelize.define(
    'ticket_categories',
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
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING(500),
        allowNull: true,
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      position: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      sequelize,
      tableName: 'ticket_categories',
      schema: 'public',
      timestamps: true,
      indexes: [
        { name: 'ticket_categories_pkey', unique: true, fields: [{ name: 'id' }] },
        { name: 'ticket_categories_event_id_idx', fields: [{ name: 'event_id' }] },
        {
          name: 'ticket_categories_event_id_name_key',
          unique: true,
          fields: [{ name: 'event_id' }, { name: 'name' }],
        },
      ],
    }
  );
};