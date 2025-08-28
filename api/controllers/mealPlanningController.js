// api/controllers/mealPlanningController.js
const { 
  DietaryPreferences, 
  Recipe, 
  Ingredient, 
  MealPlan, 
  Meal,
  ShoppingList,
  HealthProfile,
  User 
} = require('../models');
const { Op } = require('sequelize');
const openAIClient = require('../services/ai/openAIclient');

/**
 * Dietary Preferences Controller
 */
exports.getDietaryPreferences = async (req, res) => {
  try {
    const preferences = await DietaryPreferences.findOne({
      where: { user_id: req.user.id }
    });

    // If no preferences exist, create default ones based on health profile
    if (!preferences) {
      const healthProfile = await HealthProfile.findOne({
        where: { user_id: req.user.id }
      });

      // Calculate default calorie target based on BMR and activity
      let calorieTarget = 2000; // Default
      if (healthProfile) {
        const { weight_kg, height_cm, goal_type } = healthProfile;
        // Simple BMR calculation (Mifflin-St Jeor)
        const bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * 30) + 5; // Assuming age 30
        
        if (goal_type === 'weight_loss') {
          calorieTarget = Math.round(bmr * 1.2 - 500); // Deficit
        } else if (goal_type === 'weight_gain') {
          calorieTarget = Math.round(bmr * 1.5 + 300); // Surplus
        } else {
          calorieTarget = Math.round(bmr * 1.4); // Maintenance
        }
      }

      const defaultPreferences = await DietaryPreferences.create({
        user_id: req.user.id,
        calorie_target: calorieTarget,
        protein_target: Math.round(calorieTarget * 0.3 / 4), // 30% from protein
        carbs_target: Math.round(calorieTarget * 0.4 / 4), // 40% from carbs
        fats_target: Math.round(calorieTarget * 0.3 / 9), // 30% from fats
        meals_per_day: 3,
        snacks_per_day: 2,
        timezone: req.user.timezone || 'UTC'
      });

      return res.json(defaultPreferences);
    }

    res.json(preferences);
  } catch (err) {
    console.error('Error fetching dietary preferences:', err);
    res.status(500).json({ error: 'Failed to fetch dietary preferences' });
  }
};

exports.updateDietaryPreferences = async (req, res) => {
  try {
    let preferences = await DietaryPreferences.findOne({
      where: { user_id: req.user.id }
    });

    const updateData = {
      dietary_restrictions: req.body.dietary_restrictions || [],
      allergies: req.body.allergies || [],
      disliked_ingredients: req.body.disliked_ingredients || [],
      cuisine_preferences: req.body.cuisine_preferences || [],
      calorie_target: req.body.calorie_target,
      protein_target: req.body.protein_target,
      carbs_target: req.body.carbs_target,
      fats_target: req.body.fats_target,
      meals_per_day: req.body.meals_per_day || 3,
      snacks_per_day: req.body.snacks_per_day || 2,
      preferred_meal_times: req.body.preferred_meal_times || {},
      timezone: req.body.timezone || 'UTC'
    };

    if (preferences) {
      await preferences.update(updateData);
    } else {
      preferences = await DietaryPreferences.create({
        user_id: req.user.id,
        ...updateData
      });
    }

    res.json(preferences);
  } catch (err) {
    console.error('Error updating dietary preferences:', err);
    res.status(500).json({ error: 'Failed to update dietary preferences' });
  }
};

/**
 * Recipe Controllers
 */
exports.searchRecipes = async (req, res) => {
  try {
    const { query, meal_type, cuisine, dietary_tags, limit = 20 } = req.query;

    const where = {};
    
    if (query) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${query}%` } },
        { summary: { [Op.iLike]: `%${query}%` } }
      ];
    }

    if (meal_type) {
      where.meal = meal_type;
    }

    if (cuisine) {
      where.cuisine = cuisine;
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

    res.json(recipes);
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

exports.rateRecipe = async (req, res) => {
  try {
    const { rating } = req.body;
    const recipe = await Recipe.findByPk(req.params.id);
    
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }

    const newRatingCount = recipe.rating_count + 1;
    const newRating = ((recipe.rating * recipe.rating_count) + rating) / newRatingCount;

    await recipe.update({
      rating: newRating,
      rating_count: newRatingCount
    });

    res.json(recipe);
  } catch (err) {
    console.error('Error rating recipe:', err);
    res.status(500).json({ error: 'Failed to rate recipe' });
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
      Format as JSON: { "substitutions": [{ "original": "...", "substitute": "...", "notes": "..." }] }
    `;

    const completion = await openAIClient.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { role: "system", content: "You are a culinary expert providing ingredient substitutions." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7
    });

    const substitutions = JSON.parse(completion.choices[0].message.content);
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
      
      Return JSON format:
      {
        "title": "Recipe Name",
        "summary": "Brief description",
        "cuisine": "cuisine type",
        "meal": "breakfast/lunch/dinner/snack",
        "servings": number,
        "time": minutes,
        "difficulty_level": "easy/medium/hard",
        "ingredients": [
          {"name": "ingredient", "quantity": number, "unit": "unit", "preparation": "how to prepare"}
        ],
        "preparation": ["step 1", "step 2", ...],
        "dietary_tags": ["tag1", "tag2"],
        "nutritional_info": {
          "calories": number,
          "protein": number,
          "carbs": number,
          "fats": number,
          "fiber": number,
          "sugar": number,
          "sodium": number
        }
      }
    `;

    const completion = await openAIClient.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { role: "system", content: "You are a professional chef and nutritionist. Generate recipes in valid JSON format." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7
    });

    const generatedRecipe = JSON.parse(completion.choices[0].message.content);
    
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
 * Meal Plan Controllers - WITH PROPER AI GENERATION
 */
exports.generateMealPlan = async (req, res) => {
  try {
    const { 
      duration = 'weekly', 
      start_date = new Date().toISOString(),
      regenerate_existing = false 
    } = req.body;

    console.log('Starting meal plan generation:', { duration, start_date, user_id: req.user.id });

    // Get user preferences and health profile
    const [preferences, healthProfile] = await Promise.all([
      DietaryPreferences.findOne({ where: { user_id: req.user.id } }),
      HealthProfile.findOne({ where: { user_id: req.user.id } })
    ]);

    if (!preferences) {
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

    // Calculate end date
    const startDate = new Date(start_date);
    const endDate = new Date(startDate);
    const days = duration === 'daily' ? 1 : 7;
    endDate.setDate(endDate.getDate() + days);

    // Use AI to generate meal plan with sequential prompting
    console.log('Calling AI service for meal plan generation...');
    
    const prompts_used = [];
    const meal_structure = [];
    const meals = [];

    // STEP 1: Analyze user profile and define meal strategy
    const strategyPrompt = `
      Analyze this user profile and recommend a comprehensive meal planning strategy.
      
      Health Profile:
      - Current Weight: ${healthProfile?.weight_kg || 70} kg
      - Goal Type: ${healthProfile?.goal_type || 'maintenance'}
      - Activity Target: ${healthProfile?.activity_target_days || 3} days/week
      
      Dietary Preferences:
      - Dietary Restrictions: ${preferences.dietary_restrictions?.join(', ') || 'None'}
      - Allergies: ${preferences.allergies?.join(', ') || 'None'}
      - Disliked Ingredients: ${preferences.disliked_ingredients?.join(', ') || 'None'}
      - Cuisine Preferences: ${preferences.cuisine_preferences?.join(', ') || 'Any'}
      - Daily Calorie Target: ${preferences.calorie_target || 2000} kcal
      - Macros: Protein ${preferences.protein_target}g, Carbs ${preferences.carbs_target}g, Fats ${preferences.fats_target}g
      - Meals per Day: ${preferences.meals_per_day || 3}
      - Snacks per Day: ${preferences.snacks_per_day || 2}
      
      Duration: ${duration}
      
      Provide a meal strategy in JSON format including:
      {
        "caloric_approach": "deficit/surplus/maintenance",
        "daily_calories": number,
        "macro_distribution": {
          "protein_percentage": number,
          "carbs_percentage": number,
          "fats_percentage": number
        },
        "meal_timing": {
          "breakfast": "percentage of daily calories",
          "lunch": "percentage of daily calories",
          "dinner": "percentage of daily calories",
          "snacks": "percentage of daily calories"
        },
        "focus_nutrients": ["list of nutrients to prioritize"],
        "cuisine_rotation": ["suggested cuisine types for variety"],
        "special_considerations": ["any specific notes"]
      }
    `;

    const strategyCompletion = await openAIClient.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { 
          role: "system", 
          content: "You are an expert nutritionist and meal planning specialist. Provide strategic meal planning advice based on user health goals." 
        },
        { role: "user", content: strategyPrompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    const strategy = JSON.parse(strategyCompletion.choices[0].message.content);
    prompts_used.push({ step: 1, name: 'Strategy Analysis', result: strategy });

    // STEP 2: Generate meal structure for each day
    for (let dayIndex = 0; dayIndex < days; dayIndex++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(currentDate.getDate() + dayIndex);
      const dayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][currentDate.getDay()];

      const dayPrompt = `
        Generate a detailed meal plan for ${dayName}, day ${dayIndex + 1} of ${days}.
        
        Strategy: ${JSON.stringify(strategy)}
        Previous days meals (for variety): ${dayIndex > 0 ? JSON.stringify(meals.slice(0, dayIndex).map(m => m.title)) : 'None'}
        
        Create ${preferences.meals_per_day} meals and ${preferences.snacks_per_day} snacks.
        
        Requirements:
        - Daily calories: ${preferences.calorie_target}
        - Protein: ${preferences.protein_target}g, Carbs: ${preferences.carbs_target}g, Fats: ${preferences.fats_target}g
        - Dietary restrictions: ${preferences.dietary_restrictions?.join(', ') || 'None'}
        - Allergies: ${preferences.allergies?.join(', ') || 'None'}
        - Avoid: ${preferences.disliked_ingredients?.join(', ') || 'None'}
        - Preferred cuisines: ${preferences.cuisine_preferences?.join(', ') || 'Any'}
        
        Return JSON with exactly this structure:
        {
          "meals": [
            {
              "meal_type": "breakfast/lunch/dinner/snack",
              "title": "Specific meal name",
              "description": "Brief description",
              "scheduled_time": "${currentDate.toISOString().split('T')[0]}T08:00:00Z",
              "position": number,
              "cuisine": "cuisine type",
              "ingredients": ["ingredient1", "ingredient2"],
              "nutritional_info": {
                "calories": number,
                "protein": number,
                "carbs": number,
                "fats": number,
                "fiber": number,
                "sugar": number
              },
              "preparation_time": number,
              "difficulty": "easy/medium/hard"
            }
          ]
        }
        
        IMPORTANT: 
        - Create DIFFERENT meals from previous days for variety
        - Ensure nutritional totals match daily targets
        - Use realistic, commonly available ingredients
        - Balance macro distribution across meals
      `;

      const dayCompletion = await openAIClient.chat.completions.create({
        model: "gpt-4-turbo",
        messages: [
          { 
            role: "system", 
            content: "You are a professional nutritionist creating varied, balanced meal plans. Each day should have different meals for variety." 
          },
          { role: "user", content: dayPrompt }
        ],
        response_format: { type: "json_object" },
        temperature: 0.8 // Higher temperature for more variety
      });

      const dayMeals = JSON.parse(dayCompletion.choices[0].message.content);
      
      // Add day's meals to the overall structure
      meal_structure.push({
        date: currentDate.toISOString(),
        day_name: dayName,
        meals: dayMeals.meals
      });

      // Store meals for the meal plan
      dayMeals.meals.forEach((meal, index) => {
        meals.push({
          ...meal,
          day_of_week: currentDate.getDay(),
          scheduled_time: meal.scheduled_time || `${currentDate.toISOString().split('T')[0]}T${8 + (index * 4)}:00:00Z`
        });
      });
    }

    prompts_used.push({ step: 2, name: 'Meal Structure Design', result: meal_structure });

    // STEP 3: Create meal plan in database
    const mealPlan = await MealPlan.create({
      user_id: req.user.id,
      name: `${duration === 'daily' ? 'Daily' : 'Weekly'} Meal Plan - ${startDate.toLocaleDateString()}`,
      duration,
      start_date: startDate,
      end_date: endDate,
      meal_structure: meal_structure,
      generation_prompts: prompts_used,
      is_active: true,
      version: 1
    });

    // Create individual meal entries
    const createdMeals = [];
    for (const meal of meals) {
      // Try to find existing recipe or create a placeholder
      let recipe = await Recipe.findOne({
        where: { 
          title: { [Op.iLike]: `%${meal.title}%` },
          meal: meal.meal_type
        }
      });

      if (!recipe) {
        // Create a new recipe entry
        recipe = await Recipe.create({
          id: `generated_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          title: meal.title,
          summary: meal.description,
          cuisine: meal.cuisine || 'International',
          meal: meal.meal_type,
          servings: 1,
          ingredients: meal.ingredients || [],
          preparation: [`AI-generated recipe for ${meal.title}`],
          time: meal.preparation_time || 30,
          difficulty_level: meal.difficulty || 'medium',
          dietary_tags: preferences.dietary_restrictions || [],
          nutritional_info: meal.nutritional_info,
          source: 'ai-generated',
          rating: 0,
          rating_count: 0
        });
      }

      const mealEntry = await Meal.create({
        meal_plan_id: mealPlan.id,
        recipe_id: recipe.id,
        meal_type: meal.meal_type,
        scheduled_time: new Date(meal.scheduled_time),
        day_of_week: meal.day_of_week,
        position: meal.position || 0,
        nutritional_info: meal.nutritional_info
      });

      createdMeals.push(mealEntry);
    }

    // Calculate nutritional summary
    const nutritionalSummary = {
      daily_averages: {
        calories: Math.round(meals.reduce((sum, m) => sum + (m.nutritional_info?.calories || 0), 0) / days),
        protein: Math.round(meals.reduce((sum, m) => sum + (m.nutritional_info?.protein || 0), 0) / days),
        carbs: Math.round(meals.reduce((sum, m) => sum + (m.nutritional_info?.carbs || 0), 0) / days),
        fats: Math.round(meals.reduce((sum, m) => sum + (m.nutritional_info?.fats || 0), 0) / days)
      },
      total_meals: meals.length,
      adherence_to_targets: {
        calories: Math.round((nutritionalSummary?.daily_averages?.calories || 0) / preferences.calorie_target * 100),
        protein: Math.round((nutritionalSummary?.daily_averages?.protein || 0) / preferences.protein_target * 100),
        carbs: Math.round((nutritionalSummary?.daily_averages?.carbs || 0) / preferences.carbs_target * 100),
        fats: Math.round((nutritionalSummary?.daily_averages?.fats || 0) / preferences.fats_target * 100)
      }
    };

    await mealPlan.update({ nutritional_summary: nutritionalSummary });

    // Load complete meal plan with associations
    const completeMealPlan = await MealPlan.findByPk(mealPlan.id, {
      include: [{
        model: Meal,
        as: 'meals',
        include: [{
          model: Recipe,
          as: 'recipe'
        }]
      }]
    });

    console.log('Meal plan generation completed successfully');

    res.json({
      meal_plan: completeMealPlan,
      nutritional_summary: nutritionalSummary,
      generation_details: {
        prompts_used: prompts_used.length,
        total_meals: createdMeals.length,
        days_planned: days
      }
    });
  } catch (err) {
    console.error('Error generating meal plan:', err);
    res.status(500).json({ 
      error: 'Failed to generate meal plan',
      details: err.message 
    });
  }
};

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
          as: 'recipe'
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
          as: 'recipe'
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

exports.deleteMealPlan = async (req, res) => {
  try {
    const result = await MealPlan.destroy({
      where: { 
        id: req.params.id,
        user_id: req.user.id 
      }
    });

    if (result === 0) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    res.json({ message: 'Meal plan deleted successfully' });
  } catch (err) {
    console.error('Error deleting meal plan:', err);
    res.status(500).json({ error: 'Failed to delete meal plan' });
  }
};

/**
 * Meal Plan Versioning
 */
exports.createMealPlanVersion = async (req, res) => {
  try {
    const { id } = req.params;
    const { description } = req.body;

    const mealPlan = await MealPlan.findOne({
      where: { id, user_id: req.user.id },
      include: [{
        model: Meal,
        as: 'meals'
      }]
    });

    if (!mealPlan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    // Create version snapshot
    const snapshot = {
      version: mealPlan.version,
      meal_structure: mealPlan.meal_structure,
      nutritional_summary: mealPlan.nutritional_summary,
      meals: mealPlan.meals.map(m => ({
        recipe_id: m.recipe_id,
        meal_type: m.meal_type,
        scheduled_time: m.scheduled_time,
        nutritional_info: m.nutritional_info
      })),
      created_at: new Date(),
      description
    };

    // Store version (you might want to create a separate table for this)
    // For now, we'll store in the meal plan's metadata
    const versions = mealPlan.generation_prompts?.versions || [];
    versions.push(snapshot);
    
    await mealPlan.update({
      generation_prompts: {
        ...mealPlan.generation_prompts,
        versions
      }
    });

    res.json({ message: 'Version created successfully', version: snapshot });
  } catch (err) {
    console.error('Error creating version:', err);
    res.status(500).json({ error: 'Failed to create version' });
  }
};

exports.getMealPlanVersions = async (req, res) => {
  try {
    const { id } = req.params;

    const mealPlan = await MealPlan.findOne({
      where: { id, user_id: req.user.id }
    });

    if (!mealPlan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    const versions = mealPlan.generation_prompts?.versions || [];
    res.json(versions);
  } catch (err) {
    console.error('Error fetching versions:', err);
    res.status(500).json({ error: 'Failed to fetch versions' });
  }
};

exports.restoreMealPlanVersion = async (req, res) => {
  try {
    const { id, version } = req.params;

    const mealPlan = await MealPlan.findOne({
      where: { id, user_id: req.user.id }
    });

    if (!mealPlan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    const versions = mealPlan.generation_prompts?.versions || [];
    const snapshot = versions.find(v => v.version === parseInt(version));

    if (!snapshot) {
      return res.status(404).json({ error: 'Version not found' });
    }

    // Delete current meals
    await Meal.destroy({ where: { meal_plan_id: id } });
    
    // Recreate meals from snapshot
    if (snapshot.meals) {
      for (const meal of snapshot.meals) {
        await Meal.create({
          ...meal,
          meal_plan_id: id
        });
      }
    }

    // Update meal plan
    await mealPlan.update({
      meal_structure: snapshot.meal_structure,
      nutritional_summary: snapshot.nutritional_summary,
      version: mealPlan.version + 1
    });

    res.json({ message: 'Version restored successfully' });
  } catch (err) {
    console.error('Error restoring version:', err);
    res.status(500).json({ error: 'Failed to restore version' });
  }
};

/**
 * Individual Meal Management
 */
exports.updateMeal = async (req, res) => {
  try {
    const { meal_id } = req.params;
    const updates = req.body;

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

    await meal.update(updates);
    res.json(meal);
  } catch (err) {
    console.error('Error updating meal:', err);
    res.status(500).json({ error: 'Failed to update meal' });
  }
};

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

    // Verify user owns both meal plans
    if (meal1.meal_plan.user_id !== req.user.id || meal2.meal_plan.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Swap the meals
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

exports.markMealComplete = async (req, res) => {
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

    await meal.update({ is_completed: !meal.is_completed });
    res.json(meal);
  } catch (err) {
    console.error('Error marking meal complete:', err);
    res.status(500).json({ error: 'Failed to update meal' });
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
      - Avoid: ${preferences?.disliked_ingredients?.join(', ') || 'None'}
      - Target calories: ${Math.round((preferences?.calorie_target || 2000) / (preferences?.meals_per_day || 3))}
      
      Return JSON:
      {
        "title": "meal name",
        "description": "brief description",
        "nutritional_info": {
          "calories": number,
          "protein": number,
          "carbs": number,
          "fats": number
        }
      }
    `;

    const completion = await openAIClient.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { role: "system", content: "You are a nutritionist creating a replacement meal." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.8
    });

    const newMeal = JSON.parse(completion.choices[0].message.content);

    // Create or find recipe
    let recipe = await Recipe.findOne({
      where: { title: { [Op.iLike]: `%${newMeal.title}%` } }
    });

    if (!recipe) {
      recipe = await Recipe.create({
        id: `regenerated_${Date.now()}`,
        title: newMeal.title,
        summary: newMeal.description,
        meal: meal.meal_type,
        nutritional_info: newMeal.nutritional_info,
        source: 'ai-generated',
        dietary_tags: preferences?.dietary_restrictions || [],
        servings: 1,
        time: 30,
        difficulty_level: 'medium',
        ingredients: [],
        preparation: [],
        rating: 0,
        rating_count: 0
      });
    }

    await meal.update({
      recipe_id: recipe.id,
      nutritional_info: newMeal.nutritional_info
    });

    const updatedMeal = await Meal.findByPk(meal_id, {
      include: [{ model: Recipe, as: 'recipe' }]
    });

    res.json(updatedMeal);
  } catch (err) {
    console.error('Error regenerating meal:', err);
    res.status(500).json({ error: 'Failed to regenerate meal' });
  }
};

/**
 * Shopping List Controllers
 */
exports.generateShoppingList = async (req, res) => {
  try {
    const { meal_plan_id, meal_ids } = req.body;

    let meals;
    
    if (meal_plan_id) {
      // Get all meals from the meal plan
      meals = await Meal.findAll({
        where: { meal_plan_id },
        include: [{
          model: Recipe,
          as: 'recipe'
        }]
      });
    } else if (meal_ids && meal_ids.length > 0) {
      // Get specific meals
      meals = await Meal.findAll({
        where: { id: meal_ids },
        include: [{
          model: Recipe,
          as: 'recipe'
        }]
      });
    } else {
      return res.status(400).json({ error: 'Please provide meal_plan_id or meal_ids' });
    }

    // Aggregate ingredients
    const ingredientMap = new Map();
    
    for (const meal of meals) {
      if (meal.recipe && meal.recipe.ingredients) {
        for (const ingredient of meal.recipe.ingredients) {
          const key = ingredient.name?.toLowerCase() || ingredient;
          
          if (ingredientMap.has(key)) {
            const existing = ingredientMap.get(key);
            existing.quantity += (ingredient.quantity || 1);
          } else {
            ingredientMap.set(key, {
              name: ingredient.name || ingredient,
              quantity: ingredient.quantity || 1,
              unit: ingredient.unit || 'unit',
              category: categorizeIngredient(ingredient.name || ingredient)
            });
          }
        }
      }
    }

    // Convert to array and categorize
    const items = Array.from(ingredientMap.values());
    const categorizedItems = {};
    
    for (const item of items) {
      if (!categorizedItems[item.category]) {
        categorizedItems[item.category] = [];
      }
      categorizedItems[item.category].push(item);
    }

    // Create shopping list
    const shoppingList = await ShoppingList.create({
      user_id: req.user.id,
      name: `Shopping List - ${new Date().toLocaleDateString()}`,
      meal_plan_id,
      items: items
    });

    res.json({
      shopping_list: shoppingList,
      categorized_items: categorizedItems
    });
  } catch (err) {
    console.error('Error generating shopping list:', err);
    res.status(500).json({ error: 'Failed to generate shopping list' });
  }
};

exports.getShoppingLists = async (req, res) => {
  try {
    const shoppingLists = await ShoppingList.findAll({
      where: { user_id: req.user.id },
      order: [['createdAt', 'DESC']]
    });

    res.json(shoppingLists);
  } catch (err) {
    console.error('Error fetching shopping lists:', err);
    res.status(500).json({ error: 'Failed to fetch shopping lists' });
  }
};

exports.updateShoppingList = async (req, res) => {
  try {
    const { id } = req.params;
    const { items } = req.body;

    const shoppingList = await ShoppingList.findOne({
      where: { id, user_id: req.user.id }
    });
    
    if (!shoppingList) {
      return res.status(404).json({ error: 'Shopping list not found' });
    }

    await shoppingList.update({ items });
    res.json(shoppingList);
  } catch (err) {
    console.error('Error updating shopping list:', err);
    res.status(500).json({ error: 'Failed to update shopping list' });
  }
};

exports.deleteShoppingList = async (req, res) => {
  try {
    const result = await ShoppingList.destroy({
      where: { 
        id: req.params.id,
        user_id: req.user.id 
      }
    });

    if (result === 0) {
      return res.status(404).json({ error: 'Shopping list not found' });
    }

    res.json({ message: 'Shopping list deleted successfully' });
  } catch (err) {
    console.error('Error deleting shopping list:', err);
    res.status(500).json({ error: 'Failed to delete shopping list' });
  }
};

/**
 * Helper function to categorize ingredients
 */
function categorizeIngredient(ingredient) {
  const name = ingredient.toLowerCase();
  
  if (/milk|cheese|yogurt|butter|cream/.test(name)) return 'Dairy';
  if (/chicken|beef|pork|fish|salmon|tuna|shrimp/.test(name)) return 'Meat & Seafood';
  if (/apple|banana|orange|berry|grape|mango/.test(name)) return 'Fruits';
  if (/carrot|broccoli|spinach|tomato|onion|pepper/.test(name)) return 'Vegetables';
  if (/bread|rice|pasta|flour|cereal/.test(name)) return 'Grains';
  if (/oil|sauce|spice|salt|pepper|sugar/.test(name)) return 'Pantry';
  
  return 'Other';
}

module.exports = exports;