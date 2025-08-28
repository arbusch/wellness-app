// api/models/dietarypreferences.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class DietaryPreferences extends Model {
    static associate(models) {
      DietaryPreferences.belongsTo(models.User, { 
        foreignKey: 'user_id',
        as: 'user'
      });
    }
  }

  DietaryPreferences.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    dietary_restrictions: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },
    allergies: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },
    disliked_ingredients: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },
    cuisine_preferences: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },
    calorie_target: {
      type: DataTypes.INTEGER,
    },
    protein_target: {
      type: DataTypes.FLOAT,
    },
    carbs_target: {
      type: DataTypes.FLOAT,
    },
    fats_target: {
      type: DataTypes.FLOAT,
    },
    meals_per_day: {
      type: DataTypes.INTEGER,
      defaultValue: 3,
    },
    snacks_per_day: {
      type: DataTypes.INTEGER,
      defaultValue: 2,
    },
    preferred_meal_times: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },
    timezone: {
      type: DataTypes.STRING,
      defaultValue: 'UTC',
    }
  }, {
    sequelize,
    modelName: 'DietaryPreferences',
    tableName: 'dietary_preferences',
  });

  return DietaryPreferences;
};