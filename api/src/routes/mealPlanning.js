// api/src/routes/mealPlanning.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
// Fixed: Correct path to controllers - from api/src/routes to api/controllers
const mealPlanningController = require('../../controllers/mealPlanningController');
const nutritionController = require('../../controllers/nutritionController');

// Dietary Preferences Routes
router.get('/preferences', auth, mealPlanningController.getDietaryPreferences);
router.put('/preferences', auth, mealPlanningController.updateDietaryPreferences);

// Recipe Routes
router.get('/recipes/search', auth, mealPlanningController.searchRecipes);
router.get('/recipes/:id', auth, mealPlanningController.getRecipeById);
router.post('/recipes/generate', auth, mealPlanningController.generateCustomRecipe);
router.post('/recipes/:id/rate', auth, mealPlanningController.rateRecipe);
router.post('/recipes/:id/substitute', auth, mealPlanningController.substituteIngredients);

// Meal Plan Routes
router.post('/meal-plans/generate', auth, mealPlanningController.generateMealPlan);
router.get('/meal-plans', auth, mealPlanningController.getMealPlans);
router.get('/meal-plans/:id', auth, mealPlanningController.getMealPlanById);
router.delete('/meal-plans/:id', auth, mealPlanningController.deleteMealPlan);
router.post('/meal-plans/:id/version', auth, mealPlanningController.createMealPlanVersion);
router.get('/meal-plans/:id/versions', auth, mealPlanningController.getMealPlanVersions);
router.post('/meal-plans/:id/restore/:version', auth, mealPlanningController.restoreMealPlanVersion);

// Individual Meal Routes
router.put('/meals/:meal_id', auth, mealPlanningController.updateMeal);
router.post('/meals/swap', auth, mealPlanningController.swapMeals);
router.post('/meals/:meal_id/complete', auth, mealPlanningController.markMealComplete);
router.post('/meals/:meal_id/regenerate', auth, mealPlanningController.regenerateMeal);

// Shopping List Routes
router.post('/shopping-lists/generate', auth, mealPlanningController.generateShoppingList);
router.get('/shopping-lists', auth, mealPlanningController.getShoppingLists);
router.put('/shopping-lists/:id', auth, mealPlanningController.updateShoppingList);
router.delete('/shopping-lists/:id', auth, mealPlanningController.deleteShoppingList);

// Nutritional Analysis Routes
router.get('/nutrition/daily/:date', auth, nutritionController.getDailyNutrition);
router.get('/nutrition/weekly/:start_date', auth, nutritionController.getWeeklyNutrition);
router.get('/nutrition/trends', auth, nutritionController.getNutritionTrends);
router.post('/nutrition/analyze', auth, nutritionController.analyzeNutrition);

module.exports = router;