// api/models/ingredient.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Ingredient extends Model {
    static associate(models) {
      // Ingredients can be used in many recipes
    }

    // Calculate nutrition for a specific quantity
    calculateNutrition(quantity) {
      const ratio = quantity / this.quantity;
      return {
        calories: Math.round(this.nutrition.calories * ratio),
        carbs: Math.round(this.nutrition.carbs * ratio * 10) / 10,
        protein: Math.round(this.nutrition.protein * ratio * 10) / 10,
        fats: Math.round(this.nutrition.fats * ratio * 10) / 10,
      };
    }
  }

  Ingredient.init({
    id: {
      type: DataTypes.STRING,
      primaryKey: true,
    },
    label: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    unit: {
      type: DataTypes.STRING,
      defaultValue: 'gram',
    },
    quantity: {
      type: DataTypes.FLOAT,
      defaultValue: 100,
    },
    nutrition: {
      type: DataTypes.JSONB,
      allowNull: false,
      validate: {
        hasRequiredFields(value) {
          if (value.calories === undefined || value.carbs === undefined || value.protein === undefined|| value.fats === undefined) {
            throw new Error('Nutrition must include calories, carbs, protein, and fats');
          }
        }
      }
    },
    category: {
      type: DataTypes.STRING,
    },
    embedding: {
      type: DataTypes.ARRAY(DataTypes.FLOAT),
    }
  }, {
    sequelize,
    modelName: 'Ingredient',
    tableName: 'ingredients',
  });

  return Ingredient;
};