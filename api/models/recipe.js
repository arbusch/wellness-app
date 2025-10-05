// api/models/recipe.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class Recipe extends Model {
    static associate(models) {
      Recipe.hasMany(models.RecipeRating, { 
        foreignKey: 'recipe_id',
        as: 'ratings' 
      });
      Recipe.hasMany(models.Meal, { 
        foreignKey: 'recipe_id',
        as: 'meals' 
      });
    }

    // Calculate total nutrition for the recipe
    async calculateNutrition() {
      const { Ingredient } = sequelize.models;
      let totalNutrition = {
        calories: 0,
        carbs: 0,
        protein: 0,
        fats: 0
      };

      for (const item of this.ingredients) {
        const ingredient = await Ingredient.findByPk(item.id);
        if (ingredient) {
          const nutrition = ingredient.calculateNutrition(item.quantity);
          totalNutrition.calories += nutrition.calories;
          totalNutrition.carbs += nutrition.carbs;
          totalNutrition.protein += nutrition.protein;
          totalNutrition.fats += nutrition.fats;
        }
      }

      // Divide by servings
      return {
        calories: Math.round(totalNutrition.calories / this.servings),
        carbs: Math.round(totalNutrition.carbs / this.servings * 10) / 10,
        protein: Math.round(totalNutrition.protein / this.servings * 10) / 10,
        fats: Math.round(totalNutrition.fats / this.servings * 10) / 10,
      };
    }
  }

  Recipe.init({
    id: {
      type: DataTypes.STRING,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    cuisine: {
      type: DataTypes.STRING,
    },
    meal: {
      type: DataTypes.STRING,
    },
    servings: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
    },
    ingredients: {
      type: DataTypes.JSONB,
      allowNull: false,
    },
    summary: {
      type: DataTypes.TEXT,
    },
    time: {
      type: DataTypes.INTEGER,
    },
    difficulty_level: {
      type: DataTypes.STRING,
      defaultValue: 'medium',
    },
    dietary_tags: {
      type:  DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
    },
    source: {
      type: DataTypes.STRING,
      defaultValue: 'rag-database',
    },
    img: {
      type: DataTypes.STRING,
    },
    preparation: {
      type: DataTypes.JSONB,
    },
    nutritional_info: {
      type: DataTypes.JSON,
      defaultValue: {}
    },
    embedding: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    rating: {
      type: DataTypes.FLOAT,
      defaultValue: 0,
    },
    rating_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    }
  }, {
    sequelize,
    modelName: 'Recipe',
    tableName: 'recipes',
    hooks: {
      beforeCreate: async (recipe) => {
        // Calculate nutritional info before saving
        if (!recipe.nutritional_info) {
          recipe.nutritional_info = await recipe.calculateNutrition();
        }
      },
      beforeUpdate: async (recipe) => {
        // Recalculate if ingredients changed
        if (recipe.changed('ingredients')) {
          recipe.nutritional_info = await recipe.calculateNutrition();
        }
      }
    }
  });

  return Recipe;
};
