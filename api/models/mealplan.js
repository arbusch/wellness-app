// api/models/mealplan.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class MealPlan extends Model {
    static associate(models) {
      MealPlan.belongsTo(models.User, { 
        foreignKey: 'user_id',
        as: 'user' 
      });
      MealPlan.hasMany(models.Meal, { 
        foreignKey: 'meal_plan_id',
        as: 'meals' 
      });
      MealPlan.hasMany(models.ShoppingList, { 
        foreignKey: 'meal_plan_id',
        as: 'shopping_lists' 
      });
      MealPlan.hasMany(models.MealPlanVersion, { 
        foreignKey: 'meal_plan_id',
        as: 'versions' 
      });
    }

    // Create a version snapshot
    async createVersion(changeDescription) {
      const { MealPlanVersion } = sequelize.models;
      const snapshot = {
        ...this.toJSON(),
        meals: await this.getMeals()
      };

      return MealPlanVersion.create({
        meal_plan_id: this.id,
        version: this.version,
        snapshot,
        change_description: changeDescription
      });
    }

    // Calculate nutritional summary
    async calculateNutritionalSummary() {
      const meals = await this.getMeals({
        include: [{
          model: sequelize.models.Recipe,
          as: 'recipe'
        }]
      });

      const dailySummary = {};
      
      for (const meal of meals) {
        const date = meal.scheduled_time.toISOString().split('T')[0];
        if (!dailySummary[date]) {
          dailySummary[date] = {
            calories: 0,
            carbs: 0,
            protein: 0,
            fats: 0,
            meals: 0
          };
        }

        let nutrition = meal.nutritional_info;
        if (!nutrition && meal.recipe) {
          nutrition = meal.recipe.nutritional_info;
        }

        if (nutrition) {
          const servings = meal.servings_override || 1;
          dailySummary[date].calories += nutrition.calories * servings;
          dailySummary[date].carbs += nutrition.carbs * servings;
          dailySummary[date].protein += nutrition.protein * servings;
          dailySummary[date].fats += nutrition.fats * servings;
          dailySummary[date].meals += 1;
        }
      }

      return dailySummary;
    }
  }

  MealPlan.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    name: {
      type: DataTypes.STRING,
    },
    duration: {
      type: DataTypes.STRING,
      validate: {
        isIn: [['daily', 'weekly']]
      }
    },
    start_date: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    end_date: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    version: {
      type: DataTypes.INTEGER,
      defaultValue: 1,
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    meal_structure: {
      type: DataTypes.JSONB,
    },
    nutritional_summary: {
      type: DataTypes.JSONB,
    },
    generation_prompts: {
      type: DataTypes.JSON,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'MealPlan',
    tableName: 'meal_plans',
  });

  return MealPlan;
};