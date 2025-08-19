'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      // User can have one HealthProfile
      User.hasOne(models.HealthProfile, { foreignKey: 'user_id' });

      // User can have many FitnessAssessments
      User.hasMany(models.FitnessAssessment, { foreignKey: 'user_id' });

      // User can have many ActivityLogs
      User.hasMany(models.ActivityLog, { foreignKey: 'user_id' });

      // Add other models here too as you expand (e.g., WeightHistory, WellnessScoreHistory, etc.)
    }
  }

  User.init({
    email: DataTypes.STRING,
    password_hash: DataTypes.STRING,
    email_verified: DataTypes.BOOLEAN,
    two_factor_enabled: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    two_factor_secret: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    setup_complete: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
  }, {
    sequelize,
    modelName: 'User',
  });

  return User;
};
