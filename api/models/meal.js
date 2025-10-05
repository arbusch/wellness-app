// api/models/meal.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Meal extends Model {
    static associate(models) {
      Meal.belongsTo(models.MealPlan, { 
        foreignKey: 'meal_plan_id',
        as: 'meal_plan' 
      });
      Meal.belongsTo(models.Recipe, { 
        foreignKey: 'recipe_id',
        as: 'recipe' 
      });
    }
  }

  Meal.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    meal_plan_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    recipe_id: {
      type: DataTypes.STRING,
    },
    custom_meal: {
      type: DataTypes.JSONB,
    },
    meal_type: {
      type: DataTypes.STRING,
      allowNull: false,
      validate: {
        isIn: [['breakfast', 'brunch', 'lunch', 'dinner', 'snack', 'appetizer', 'dessert']]
      }
    },
    scheduled_time: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    day_of_week: {
      type: DataTypes.INTEGER,
      validate: {
        min: 0,
        max: 6
      }
    },
    position: {
      type: DataTypes.INTEGER,
    },
    servings_override: {
      type: DataTypes.FLOAT,
    },
    nutritional_info: {
      type: DataTypes.JSONB,
    },
    is_completed: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    notes: {
      type: DataTypes.TEXT,
    }
  }, {
    sequelize,
    modelName: 'Meal',
    tableName: 'meals',
  });

  return Meal;
};
