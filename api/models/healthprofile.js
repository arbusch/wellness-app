'use strict';

module.exports = (sequelize, DataTypes) => {
  const HealthProfile = sequelize.define('HealthProfile', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'Users', key: 'id' },
      onDelete: 'CASCADE'
    },
    birthdate: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    gender: {
      type: DataTypes.STRING,
      allowNull: true
    },
    height_cm: {
      type: DataTypes.DECIMAL(5,2),
      allowNull: true
    },
    weight_kg: {
      type: DataTypes.DECIMAL(5,2),
      allowNull: true
    },
    occupation: {
      type: DataTypes.STRING,
      allowNull: true
    },
    activity_level: {
      type: DataTypes.STRING,
      allowNull: true
    },
    dietary_preferences: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      allowNull: true
    },
    dietary_restrictions: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      allowNull: true
    },
    goal_type: {
      type: DataTypes.STRING,
      allowNull: true
    },
    target_value: {
      type: DataTypes.DECIMAL(7,2),
      allowNull: true
    },
    starting_weight_kg: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
    },
    activity_target_days: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 3,
    },
  }, {
    tableName: 'HealthProfiles',
    timestamps: true
  });

  HealthProfile.associate = function(models) {
    // Each HealthProfile belongs to one User
    HealthProfile.belongsTo(models.User, { foreignKey: 'user_id' });
  };

  return HealthProfile;
};
