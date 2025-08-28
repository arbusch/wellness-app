// api/models/shoppinglist.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ShoppingList extends Model {
    static associate(models) {
      ShoppingList.belongsTo(models.User, { 
        foreignKey: 'user_id',
        as: 'user' 
      });
      ShoppingList.belongsTo(models.MealPlan, { 
        foreignKey: 'meal_plan_id',
        as: 'meal_plan' 
      });
    }

    // Generate shopping list from meal plan
    static async generateFromMealPlan(mealPlanId) {
      const { MealPlan, Meal, Recipe, Ingredient } = sequelize.models;
      
      const mealPlan = await MealPlan.findByPk(mealPlanId, {
        include: [{
          model: Meal,
          as: 'meals',
          include: [{
            model: Recipe,
            as: 'recipe'
          }]
        }]
      });

      if (!mealPlan) throw new Error('Meal plan not found');

      const ingredientMap = new Map();

      for (const meal of mealPlan.meals) {
        if (meal.recipe) {
          for (const item of meal.recipe.ingredients) {
            const servings = meal.servings_override || 1;
            const quantity = item.quantity * servings;
            
            if (ingredientMap.has(item.id)) {
              ingredientMap.get(item.id).quantity += quantity;
            } else {
              const ingredient = await Ingredient.findByPk(item.id);
              ingredientMap.set(item.id, {
                ingredient_id: item.id,
                name: item.name,
                quantity: quantity,
                unit: ingredient?.unit || 'gram',
                category: ingredient?.category || 'other',
                checked: false
              });
            }
          }
        }
      }

      // Group by category
      const items = Array.from(ingredientMap.values());
      
      return ShoppingList.create({
        user_id: mealPlan.user_id,
        meal_plan_id: mealPlanId,
        name: `Shopping list for ${mealPlan.name}`,
        items: items
      });
    }
  }

  ShoppingList.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    meal_plan_id: {
      type: DataTypes.UUID,
    },
    name: {
      type: DataTypes.STRING,
    },
    items: {
      type: DataTypes.JSONB,
    },
    generated_date: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    }
  }, {
    sequelize,
    modelName: 'ShoppingList',
    tableName: 'shopping_lists',
  });

  return ShoppingList;
};
