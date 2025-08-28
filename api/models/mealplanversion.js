// api/models/mealplanversion.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MealPlanVersion extends Model {
    static associate(models) {
      MealPlanVersion.belongsTo(models.MealPlan, { 
        foreignKey: 'meal_plan_id',
        as: 'meal_plan' 
      });
    }
  }

  MealPlanVersion.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    meal_plan_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    version: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    snapshot: {
      type: DataTypes.JSONB,
      allowNull: false,
    },
    change_description: {
      type: DataTypes.TEXT,
    }
  }, {
    sequelize,
    modelName: 'MealPlanVersion',
    tableName: 'meal_plan_versions',
  });

  return MealPlanVersion;
};