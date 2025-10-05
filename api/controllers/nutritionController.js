// api/controllers/mealPlanningController.js
const { 
  DietaryPreferences, 
  HealthProfile, 
  MealPlan, 
  Meal, 
  Recipe, 
  ShoppingList,
  Ingredient,
  NutritionLog
} = require('../models');
const { Op } = require('sequelize');
const openAIClient = require('../services/ai/openAIclient');
const { sequentialMealPlanGeneration } = require('../services/ai/mealPlanGenerator');
const { findSimilarRecipesRAG } = require('../services/ai/ragService');

/**
 * Dietary Preferences Controllers
 */
exports.getPreferences = async (req, res) => {
  try {
    const preferences = await DietaryPreferences.findOne({
      where: { user_id: req.user.id }
    });
    
    if (!preferences) {
      // Return default preferences structure
      return res.json({
        dietary_restrictions: [],
        allergies: [],
        disliked_ingredients: '',
        cuisine_preferences: [],
        calorie_target: 2000,
        protein_target: 100,
        carbs_target: 250,
        fats_target: 70,
        meals_per_day: 3,
        snacks_per_day: 1
      });
    }
    
    res.json(preferences);
  } catch (err) {
    console.error('Error fetching preferences:', err);
    res.status(500).json({ error: 'Failed to fetch preferences' });
  }
};

exports.createOrUpdatePreferences = async (req, res) => {
  try {
    const [preferences, created] = await DietaryPreferences.findOrCreate({
      where: { user_id: req.user.id },
      defaults: {
        ...req.body,
        user_id: req.user.id
      }
    });

    if (!created) {
      await preferences.update(req.body);
    }

    res.json(preferences);
  } catch (err) {
    console.error('Error saving preferences:', err);
    res.status(500).json({ error: 'Failed to save preferences' });
  }
};

/**
 * Recipe Controllers
 */
exports.searchRecipes = async (req, res) => {
  try {
    const { 
      query, 
      meal_type, 
      dietary_tags, 
      max_calories,
      min_rating,
      limit = 20 
    } = req.query;

    const where = {};
    
    if (query) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${query}%` } },
        { cuisine: { [Op.iLike]: `%${query}%` } }
      ];
    }
    
    if (meal_type) {
      where.meal = meal_type;
    }
    
    if (max_calories) {
      where['nutritional_info.calories'] = { [Op.lte]: parseInt(max_calories) };
    }
    
    if (min_rating) {
      where.rating = { [Op.gte]: parseFloat(min_rating) };
    }
    
    if (dietary_tags) {
      const tags = Array.isArray(dietary_tags) ? dietary_tags : [dietary_tags];
      where.dietary_tags = { [Op.contains]: tags };
    }

    const recipes = await Recipe.findAll({
      where,
      limit: parseInt(limit),
      order: [['rating', 'DESC']]
    });

    res.json({ recipes });
  } catch (err) {
    console.error('Error searching recipes:', err);
    res.status(500).json({ error: 'Failed to search recipes' });
  }
};

exports.getRecipeById = async (req, res) => {
  try {
    const recipe = await Recipe.findByPk(req.params.id);
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    res.json(recipe);
  } catch (err) {
    console.error('Error fetching recipe:', err);
    res.status(500).json({ error: 'Failed to fetch recipe' });
  }
};

exports.substituteIngredients = async (req, res) => {
  try {
    const { id } = req.params;
    const { ingredients_to_substitute, dietary_restrictions } = req.body;

    const recipe = await Recipe.findByPk(id);
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }

    const prompt = `
      Suggest substitutions for these ingredients in a ${recipe.title} recipe:
      Ingredients to substitute: ${ingredients_to_substitute.join(', ')}
      ${dietary_restrictions ? `Dietary restrictions: ${dietary_restrictions.join(', ')}` : ''}
      
      Provide substitutions that maintain the recipe's flavor and texture.
      Respond with ONLY valid JSON, no markdown or additional text:
      { "substitutions": [{ "original": "ingredient", "substitute": "replacement", "notes": "usage notes" }] }
    `;

    const completion = await openAIClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a culinary expert. Respond only with valid JSON." },
        { role: "user", content: prompt }
      ],
      temperature: 0.7
    });

    const response = completion.choices[0].message.content.trim();
    const cleanedResponse = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const substitutions = JSON.parse(cleanedResponse);
    
    res.json(substitutions);
  } catch (err) {
    console.error('Error suggesting substitutions:', err);
    res.status(500).json({ error: 'Failed to suggest substitutions' });
  }
};

exports.generateCustomRecipe = async (req, res) => {
  try {
    const { 
      meal_type, 
      cuisine, 
      dietary_restrictions, 
      ingredients_available,
      cooking_time,
      servings = 4
    } = req.body;

    const prompt = `
      Generate a detailed recipe with these requirements:
      - Meal Type: ${meal_type}
      - Cuisine: ${cuisine || 'any'}
      - Dietary Restrictions: ${dietary_restrictions?.join(', ') || 'none'}
      - Available Ingredients: ${ingredients_available?.join(', ') || 'any'}
      - Cooking Time: ${cooking_time || 'any'} minutes
      - Servings: ${servings}
      
      Respond with ONLY valid JSON, no markdown or additional text:
      {
        "title": "Recipe Name",
        "summary": "Brief description",
        "cuisine": "cuisine type",
        "meal": "breakfast/lunch/dinner/snack",
        "servings": 4,
        "time": 30,
        "difficulty_level": "easy",
        "ingredients": [
          {"name": "ingredient", "quantity": 1, "unit": "cup", "preparation": "chopped"}
        ],
        "preparation": ["step 1", "step 2"],
        "dietary_tags": ["tag1"],
        "nutritional_info": {
          "calories": 400,
          "protein": 20,
          "carbs": 50,
          "fats": 15
        }
      }
    `;

    const completion = await openAIClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a professional chef. Respond only with valid JSON." },
        { role: "user", content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 1000
    });

    const response = completion.choices[0].message.content.trim();
    const cleanedResponse = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const generatedRecipe = JSON.parse(cleanedResponse);
    
    // Create recipe with unique ID
    const recipe = await Recipe.create({
      id: `custom_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ...generatedRecipe,
      source: 'ai-generated',
      rating: 0,
      rating_count: 0
    });

    res.json(recipe);
  } catch (err) {
    console.error('Error generating recipe:', err);
    res.status(500).json({ error: 'Failed to generate recipe' });
  }
};

/**
 * Meal Plan Controllers
 */
exports.generateMealPlan = async (req, res) => {
  try {
    const { 
      duration = 'weekly', 
      start_date = new Date().toISOString(),
      regenerate_existing = false 
    } = req.body;

    console.log('Generating meal plan:', { duration, start_date, regenerate_existing });

    // Get user preferences and health profile
    const [preferences, healthProfile] = await Promise.all([
      DietaryPreferences.findOne({ where: { user_id: req.user.id } }),
      HealthProfile.findOne({ where: { user_id: req.user.id } })
    ]);

    if (!preferences || !preferences.calorie_target) {
      return res.status(400).json({ 
        error: 'Please set up your dietary preferences first' 
      });
    }

    // Deactivate existing active meal plans if regenerating
    if (regenerate_existing) {
      await MealPlan.update(
        { is_active: false },
        { where: { user_id: req.user.id, is_active: true } }
      );
    }

    // Calculate end date based on duration
    const startDate = new Date(start_date);
    startDate.setHours(0, 0, 0, 0); // Normalize to start of day
    
    const endDate = new Date(startDate);
    if (duration === 'daily') {
      // For daily plan, same day
      endDate.setHours(23, 59, 59, 999);
    } else if (duration === 'weekly') {
      // For weekly plan, add 6 days (7 days total)
      endDate.setDate(endDate.getDate() + 6);
      endDate.setHours(23, 59, 59, 999);
    }

    console.log(`Generating ${duration} meal plan from ${startDate.toISOString()} to ${endDate.toISOString()}`);

    // Use sequential prompting for meal plan generation
    const generationResult = await sequentialMealPlanGeneration({
      user_id: req.user.id,
      preferences,
      healthProfile,
      duration,
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString()
    });

    // Validate generation result
    if (!generationResult || !generationResult.meals || generationResult.meals.length === 0) {
      throw new Error('Meal plan generation returned no meals');
    }

    // Create meal plan in database
    const mealPlan = await MealPlan.create({
      user_id: req.user.id,
      name: `${duration === 'daily' ? 'Daily' : 'Weekly'} Meal Plan - ${startDate.toLocaleDateString()}`,
      duration,
      start_date: startDate,
      end_date: endDate,
      meal_structure: generationResult.meal_structure || {},
      generation_prompts: generationResult.prompts_used || [],
      is_active: true
    });

    // Create individual meals
    const meals = [];
    const mealsPerDay = preferences.meals_per_day || 3;
    
    for (const dayPlan of generationResult.meals) {
      // Ensure we have the right number of meals per day
      const dayMeals = dayPlan.meals.slice(0, mealsPerDay);
      
      for (const meal of dayMeals) {
        try {
          // Ensure scheduled_time is valid
          let scheduledTime;
          if (meal.scheduled_time) {
            scheduledTime = new Date(meal.scheduled_time);
          } else {
            // Fallback: create time based on meal type
            scheduledTime = new Date(dayPlan.date);
            const hours = {
              'breakfast': 8,
              'lunch': 12,
              'dinner': 19,
              'snack': 15
            };
            scheduledTime.setHours(hours[meal.meal_type] || 12, 0, 0, 0);
          }

          const mealEntry = await Meal.create({
            meal_plan_id: mealPlan.id,
            recipe_id: meal.recipe_id,
            meal_type: meal.meal_type,
            scheduled_time: scheduledTime,
            day_of_week: scheduledTime.getDay(),
            position: meal.position || 0,
            nutritional_info: meal.nutritional_info || {
              calories: 500,
              protein: 25,
              carbs: 60,
              fats: 15
            }
          });
          meals.push(mealEntry);
        } catch (mealError) {
          console.error('Error creating meal:', mealError);
          // Continue with other meals even if one fails
        }
      }
    }

    // Calculate and update nutritional summary
    const nutritionalSummary = await calculateNutritionalSummary(mealPlan, meals);
    await mealPlan.update({ nutritional_summary: nutritionalSummary });

    // Create initial version
    if (mealPlan.createVersion) {
      await mealPlan.createVersion('Initial generation');
    }

    // Fetch the complete meal plan with all associations
    const completeMealPlan = await MealPlan.findByPk(mealPlan.id, {
      include: [{
        model: Meal,
        as: 'meals',
        include: [{
          model: Recipe,
          as: 'recipe',
          required: false
        }]
      }]
    });

    res.json({
      meal_plan: completeMealPlan,
      nutritional_summary: nutritionalSummary
    });
  } catch (err) {
    console.error('Error generating meal plan:', err);
    res.status(500).json({ 
      error: 'Failed to generate meal plan. Please check your preferences and try again.',
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

// Helper function to calculate nutritional summary
async function calculateNutritionalSummary(mealPlan, meals) {
  const summary = {
    total_calories: 0,
    total_protein: 0,
    total_carbs: 0,
    total_fats: 0,
    average_daily_calories: 0,
    meal_count: meals.length
  };

  for (const meal of meals) {
    if (meal.nutritional_info) {
      summary.total_calories += meal.nutritional_info.calories || 0;
      summary.total_protein += meal.nutritional_info.protein || 0;
      summary.total_carbs += meal.nutritional_info.carbs || 0;
      summary.total_fats += meal.nutritional_info.fats || 0;
    }
  }

  // Calculate daily average
  const days = Math.ceil((new Date(mealPlan.end_date) - new Date(mealPlan.start_date)) / (1000 * 60 * 60 * 24)) + 1;
  summary.average_daily_calories = Math.round(summary.total_calories / days);

  return summary;
}

exports.getMealPlans = async (req, res) => {
  try {
    const { active_only = false } = req.query;
    
    const where = { user_id: req.user.id };
    if (active_only === 'true') {
      where.is_active = true;
    }

    const mealPlans = await MealPlan.findAll({
      where,
      include: [{
        model: Meal,
        as: 'meals',
        include: [{
          model: Recipe,
          as: 'recipe',
          required: false
        }]
      }],
      order: [['createdAt', 'DESC']]
    });

    res.json(mealPlans);
  } catch (err) {
    console.error('Error fetching meal plans:', err);
    res.status(500).json({ error: 'Failed to fetch meal plans' });
  }
};

exports.getMealPlanById = async (req, res) => {
  try {
    const mealPlan = await MealPlan.findOne({
      where: { 
        id: req.params.id,
        user_id: req.user.id
      },
      include: [{
        model: Meal,
        as: 'meals',
        include: [{
          model: Recipe,
          as: 'recipe',
          required: false
        }]
      }]
    });

    if (!mealPlan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    res.json(mealPlan);
  } catch (err) {
    console.error('Error fetching meal plan:', err);
    res.status(500).json({ error: 'Failed to fetch meal plan' });
  }
};

exports.updateMealPlan = async (req, res) => {
  try {
    const mealPlan = await MealPlan.findOne({
      where: { 
        id: req.params.id,
        user_id: req.user.id
      }
    });

    if (!mealPlan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    await mealPlan.update(req.body);
    res.json(mealPlan);
  } catch (err) {
    console.error('Error updating meal plan:', err);
    res.status(500).json({ error: 'Failed to update meal plan' });
  }
};

exports.deleteMealPlan = async (req, res) => {
  try {
    const mealPlan = await MealPlan.findOne({
      where: { 
        id: req.params.id,
        user_id: req.user.id
      }
    });

    if (!mealPlan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    await mealPlan.destroy();
    res.json({ message: 'Meal plan deleted successfully' });
  } catch (err) {
    console.error('Error deleting meal plan:', err);
    res.status(500).json({ error: 'Failed to delete meal plan' });
  }
};

/**
 * Meal Controllers
 */
exports.swapMeals = async (req, res) => {
  try {
    const { meal1_id, meal2_id } = req.body;

    const [meal1, meal2] = await Promise.all([
      Meal.findByPk(meal1_id, {
        include: [{ model: MealPlan, as: 'meal_plan' }]
      }),
      Meal.findByPk(meal2_id, {
        include: [{ model: MealPlan, as: 'meal_plan' }]
      })
    ]);

    if (!meal1 || !meal2) {
      return res.status(404).json({ error: 'One or both meals not found' });
    }

    if (meal1.meal_plan.user_id !== req.user.id || meal2.meal_plan.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Swap meal data
    const temp = {
      recipe_id: meal1.recipe_id,
      custom_meal: meal1.custom_meal,
      nutritional_info: meal1.nutritional_info
    };

    await meal1.update({
      recipe_id: meal2.recipe_id,
      custom_meal: meal2.custom_meal,
      nutritional_info: meal2.nutritional_info
    });

    await meal2.update({
      recipe_id: temp.recipe_id,
      custom_meal: temp.custom_meal,
      nutritional_info: temp.nutritional_info
    });

    res.json({ message: 'Meals swapped successfully' });
  } catch (err) {
    console.error('Error swapping meals:', err);
    res.status(500).json({ error: 'Failed to swap meals' });
  }
};

exports.regenerateMeal = async (req, res) => {
  try {
    const { meal_id } = req.params;

    const meal = await Meal.findByPk(meal_id, {
      include: [{
        model: MealPlan,
        as: 'meal_plan'
      }]
    });

    if (!meal) {
      return res.status(404).json({ error: 'Meal not found' });
    }

    if (meal.meal_plan.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Get user preferences
    const preferences = await DietaryPreferences.findOne({
      where: { user_id: req.user.id }
    });

    // Generate a new meal using AI
    const prompt = `
      Generate a replacement ${meal.meal_type} meal.
      
      Requirements:
      - Dietary restrictions: ${preferences?.dietary_restrictions?.join(', ') || 'None'}
      - Allergies: ${preferences?.allergies?.join(', ') || 'None'}
      - Avoid: ${preferences?.disliked_ingredients || 'None'}
      - Target calories: ${Math.round((preferences?.calorie_target || 2000) / (preferences?.meals_per_day || 3))}
      
      Respond with ONLY valid JSON, no markdown or additional text:
      {
        "title": "meal name",
        "description": "brief description",
        "nutritional_info": {
          "calories": 500,
          "protein": 25,
          "carbs": 60,
          "fats": 15
        }
      }
    `;

    const completion = await openAIClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a nutritionist. Respond only with valid JSON." },
        { role: "user", content: prompt }
      ],
      temperature: 0.7
    });

    const response = completion.choices[0].message.content.trim();
    const cleanedResponse = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const newMealData = JSON.parse(cleanedResponse);

    // Update the meal
    await meal.update({
      custom_meal: newMealData,
      nutritional_info: newMealData.nutritional_info,
      recipe_id: null // Clear recipe since it's now custom
    });

    res.json(meal);
  } catch (err) {
    console.error('Error regenerating meal:', err);
    res.status(500).json({ error: 'Failed to regenerate meal' });
  }
};

exports.addCustomMeal = async (req, res) => {
  try {
    const { meal_plan_id } = req.params;
    const { 
      meal_type, 
      scheduled_time, 
      custom_meal_data 
    } = req.body;

    const mealPlan = await MealPlan.findOne({
      where: { 
        id: meal_plan_id,
        user_id: req.user.id
      }
    });

    if (!mealPlan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    const meal = await Meal.create({
      meal_plan_id: mealPlan.id,
      meal_type,
      scheduled_time: new Date(scheduled_time),
      custom_meal: custom_meal_data,
      nutritional_info: custom_meal_data.nutritional_info || {
        calories: 400,
        protein: 20,
        carbs: 50,
        fats: 12
      },
      day_of_week: new Date(scheduled_time).getDay(),
      position: 99 // Will be at the end
    });

    res.json(meal);
  } catch (err) {
    console.error('Error adding custom meal:', err);
    res.status(500).json({ error: 'Failed to add custom meal' });
  }
};

/**
 * Shopping List Controllers
 */
exports.generateShoppingList = async (req, res) => {
  try {
    const { meal_plan_id, meal_ids } = req.body;
    let shoppingList;

    if (meal_plan_id) {
      // Generate from entire meal plan
      const mealPlan = await MealPlan.findOne({
        where: { 
          id: meal_plan_id,
          user_id: req.user.id
        },
        include: [{
          model: Meal,
          as: 'meals',
          include: [{
            model: Recipe,
            as: 'recipe',
            required: false
          }]
        }]
      });

      if (!mealPlan) {
        return res.status(404).json({ error: 'Meal plan not found' });
      }

      // Aggregate ingredients from all meals
      const ingredientMap = new Map();
      
      for (const meal of mealPlan.meals) {
        if (meal.recipe && meal.recipe.ingredients) {
          for (const ingredient of meal.recipe.ingredients) {
            const quantity = ingredient.quantity || 1;
            
            if (ingredientMap.has(ingredient.id)) {
              ingredientMap.get(ingredient.id).quantity += quantity;
            } else {
              ingredientMap.set(ingredient.id, {
                ingredient_id: ingredient.id,
                name: ingredient.name,
                quantity: quantity,
                unit: ingredient.unit || 'unit',
                category: ingredient.category || 'other',
                checked: false
              });
            }
          }
        }
      }

      shoppingList = await ShoppingList.create({
        user_id: req.user.id,
        meal_plan_id: mealPlan.id,
        name: `Shopping list - ${new Date().toLocaleDateString()}`,
        items: Array.from(ingredientMap.values()),
        generated_date: new Date()
      });
    } else {
      return res.status(400).json({ error: 'Please provide meal_plan_id' });
    }

    // Group items by category for better organization
    const categorizedItems = {};
    for (const item of shoppingList.items) {
      if (!categorizedItems[item.category]) {
        categorizedItems[item.category] = [];
      }
      categorizedItems[item.category].push(item);
    }

    res.json({
      shopping_list: shoppingList,
      categorized_items: categorizedItems
    });
  } catch (err) {
    console.error('Error generating shopping list:', err);
    res.status(500).json({ error: 'Failed to generate shopping list' });
  }
};

exports.updateShoppingList = async (req, res) => {
  try {
    const { id } = req.params;
    const { items } = req.body;

    const shoppingList = await ShoppingList.findByPk(id);
    
    if (!shoppingList) {
      return res.status(404).json({ error: 'Shopping list not found' });
    }

    if (shoppingList.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await shoppingList.update({ items });

    res.json(shoppingList);
  } catch (err) {
    console.error('Error updating shopping list:', err);
    res.status(500).json({ error: 'Failed to update shopping list' });
  }
};

/**
 * Nutrition Controllers
 */
exports.getDailyNutrition = async (req, res) => {
  try {
    const { date } = req.params;
    const selectedDate = new Date(date);
    
    const startOfDay = new Date(selectedDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(selectedDate);
    endOfDay.setHours(23, 59, 59, 999);

    // Get meals for the selected date
    const meals = await Meal.findAll({
      include: [{
        model: MealPlan,
        as: 'meal_plan',
        where: { user_id: req.user.id }
      }],
      where: {
        scheduled_time: {
          [Op.between]: [startOfDay, endOfDay]
        }
      }
    });

    // Calculate daily totals
    const dailyTotals = {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0,
      fiber: 0,
      sugar: 0,
      sodium: 0
    };

    const mealBreakdown = [];

    for (const meal of meals) {
      const nutrition = meal.nutritional_info || {};
      dailyTotals.calories += nutrition.calories || 0;
      dailyTotals.protein += nutrition.protein || 0;
      dailyTotals.carbs += nutrition.carbs || 0;
      dailyTotals.fats += nutrition.fats || 0;
      dailyTotals.fiber += nutrition.fiber || 0;
      dailyTotals.sugar += nutrition.sugar || 0;
      dailyTotals.sodium += nutrition.sodium || 0;

      mealBreakdown.push({
        meal_type: meal.meal_type,
        time: meal.scheduled_time,
        nutrition: nutrition,
        is_completed: meal.is_completed
      });
    }

    // Get user's targets
    const preferences = await DietaryPreferences.findOne({
      where: { user_id: req.user.id }
    });

    res.json({
      date: date,
      daily_totals: dailyTotals,
      meal_breakdown: mealBreakdown,
      targets: {
        calories: preferences?.calorie_target || 2000,
        protein: preferences?.protein_target || 100,
        carbs: preferences?.carbs_target || 250,
        fats: preferences?.fats_target || 70
      },
      adherence: {
        calories: Math.round((dailyTotals.calories / (preferences?.calorie_target || 2000)) * 100),
        protein: Math.round((dailyTotals.protein / (preferences?.protein_target || 100)) * 100),
        carbs: Math.round((dailyTotals.carbs / (preferences?.carbs_target || 250)) * 100),
        fats: Math.round((dailyTotals.fats / (preferences?.fats_target || 70)) * 100)
      }
    });
  } catch (err) {
    console.error('Error fetching daily nutrition:', err);
    res.status(500).json({ error: 'Failed to fetch daily nutrition' });
  }
};

module.exports = exports;