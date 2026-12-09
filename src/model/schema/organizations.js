module.exports = function (sequelize, DataTypes) {
  return sequelize.define(
    'organizations',
    {
      id: {
        autoIncrement: true,
        type: DataTypes.BIGINT,
        allowNull: false,
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.BIGINT,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
      },
      name: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      country_code: {
        type: DataTypes.STRING(8),
        allowNull: true,
      },
      phone: {
        type: DataTypes.STRING(20),
        allowNull: true,
      },
      logo_url: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING(20),
        allowNull: false,
        defaultValue: 'active',
      },
    },
    {
      sequelize,
      tableName: 'organizations',
      schema: 'public',
      timestamps: true,
      indexes: [
        {
          name: 'organizations_pkey',
          unique: true,
          fields: [{ name: 'id' }],
        },
        {
          name: 'organizations_user_id_key',
          unique: true,
          fields: [{ name: 'user_id' }],
        },
      ],
    }
  );
};