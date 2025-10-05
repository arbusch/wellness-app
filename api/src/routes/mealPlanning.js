// api/src/routes/mealPlanning.js
// COMPLETE ROUTES FILE - Matches controller exactly

const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const mealPlanningController = require('../../controllers/mealPlanningController');
router.use(auth)

// ============= PREFERENCES =============
router.get('/preferences', auth, mealPlanningController.getPreferences);
router.post('/preferences', auth, mealPlanningController.createOrUpdatePreferences);

// ============= MEAL PLANS =============
// Generate new meal plan
router.post('/generate', auth, mealPlanningController.generateMealPlan);

// Get all meal plans
router.get('/meal-plans', auth, mealPlanningController.getMealPlans);

// Get meal plan versions
router.get('/plans/:id/versions', auth, mealPlanningController.getPlanVersions);

// Restore meal plan version
router.post('/plans/:planId/versions/:versionId/restore', auth, mealPlanningController.restoreMealPlanVersion);

// Clear all versions for a meal plan
router.delete('/plans/:planId/versions', mealPlanningController.clearMealPlanVersions);

// ============= RECIPES =============
// Search recipes
router.get('/recipes/search', auth, mealPlanningController.searchRecipes);

// Get recipe by ID
router.get('/recipes/:id', auth, mealPlanningController.getRecipeById);

// Generate custom AI recipe (if AI available)
router.post('/recipes/generate', auth, mealPlanningController.generateCustomRecipe);

// Substitute ingredients
router.post('/recipes/substitute', auth, mealPlanningController.substituteIngredients);

// Adjust portions
router.post('/recipes/adjust-portions', auth, mealPlanningController.adjustPortions);

// ============= MEALS =============
// Add custom meal
router.post('/meals/custom', auth, mealPlanningController.addCustomMeal);

// Swap meals (FIXED - returns updated meal plan)
router.post('/meals/swap', auth, mealPlanningController.swapMeals);

// Update specific meal
router.put('/meals/:id', auth, mealPlanningController.updateMeal);

// Get alternatives for a meal (FIXED)
router.get('/meals/:id/alternatives', auth, mealPlanningController.generateAlternatives);

// Regenerate specific meal
router.post('/meals/:id/regenerate', auth, mealPlanningController.regenerateMeal);

// ============= SHOPPING LIST =============
// Generate shopping list
router.post('/shopping-list', auth, mealPlanningController.generateShoppingList);

// ============= NUTRITION =============
// Get daily nutrition
router.get('/nutrition/daily/:date', auth, mealPlanningController.getDailyNutrition);

// Generate nutritional insights
router.get('/nutrition/insights', auth, mealPlanningController.generateNutritionalInsights);

module.exports = router;