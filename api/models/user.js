// api/models/user.js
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

      // User can have many WeightHistories
      User.hasMany(models.WeightHistory, { foreignKey: 'user_id' });

      // User can have many WellnessScoreHistories
      User.hasMany(models.WellnessScoreHistory, { foreignKey: 'user_id' });

      // User can have many AIInsights
      if (models.AIInsight) {
        User.hasMany(models.AIInsight, { foreignKey: 'user_id' });
      }
    }
  }

  User.init({
    email: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
      validate: {
        isEmail: true
      }
    },
    password_hash: {
      type: DataTypes.STRING,
      allowNull: true // Allow null for OAuth users
    },
    email_verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false
    },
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
    oauth_provider: {
      type: DataTypes.STRING,
      allowNull: true
    },
    oauth_id: {
      type: DataTypes.STRING,
      allowNull: true
    },
    privacy_consent_given: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false
    },
    privacy_consent_date: {
      type: DataTypes.DATE,
      allowNull: true
    },
    privacy_consent_version: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: '1.0'
    },
    data_sharing_preferences: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: {
        analytics: false,
        marketing: false,
        research: false,
        third_party: false,
        email_notifications: true
      }
    }
  }, {
    sequelize,
    modelName: 'User',
  });

  return User;
};