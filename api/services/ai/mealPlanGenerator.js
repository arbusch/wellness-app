// api/services/ai/mealPlanGenerator.js
const { Recipe } = require('../../models');
const { Op } = require('sequelize');
const openAIClient = require('./openAIclient');

/**
 * AI-Powered Sequential Meal Plan Generation
 * Uses OpenAI to create personalized meal plans based on user preferences
 */
async function sequentialMealPlanGeneration({
  user_id,
  preferences,
  healthProfile,
  duration,
  start_date,
  end_date
}) {
  const prompts_used = [];
  const usedRecipeIds = new Set();
  
  // Build user context for AI
  const userContext = {
    dietary_restrictions: preferences?.dietary_restrictions || [],
    allergies: preferences?.allergies || [],
    disliked_ingredients: preferences?.disliked_ingredients || [],
    cuisine_preferences: preferences?.cuisine_preferences || [],
    calorie_target: preferences?.calorie_target || 2000,
    protein_target: preferences?.protein_target || 50,
    carbs_target: preferences?.carbs_target || 250,
    fats_target: preferences?.fats_target || 65,
    meals_per_day: preferences?.meals_per_day || 3,
    snacks_per_day: preferences?.snacks_per_day || 0,
    health_goal: healthProfile?.goal_type || 'maintain',
    activity_level: healthProfile?.activity_level || 'moderate'
  };

  // STEP 1: Use AI to create meal plan strategy
  const strategyPrompt = `Create a ${duration} meal plan strategy for a user with these preferences:
- Dietary restrictions: ${userContext.dietary_restrictions.join(', ') || 'None'}
- Allergies: ${userContext.allergies.join(', ') || 'None'}
- Disliked ingredients: ${userContext.disliked_ingredients.join(', ') || 'None'}
- Preferred cuisines: ${userContext.cuisine_preferences.join(', ') || 'Any'}
- Daily calorie target: ${userContext.calorie_target} calories
- Macros: Protein ${userContext.protein_target}g, Carbs ${userContext.carbs_target}g, Fats ${userContext.fats_target}g
- Health goal: ${userContext.health_goal}
- Meals per day: ${userContext.meals_per_day}

Return a JSON object with:
{
  "meal_distribution": { "breakfast": percentage, "lunch": percentage, "dinner": percentage },
  "cuisine_rotation": ["cuisine1", "cuisine2", ...],
  "focus_nutrients": ["nutrient1", "nutrient2"],
  "meal_themes": {
    "breakfast": ["theme1", "theme2", ...],
    "lunch": ["theme1", "theme2", ...],
    "dinner": ["theme1", "theme2", ...]
  }
}`;

  let strategy;
  try {
    const strategyResponse = await openAIClient.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a professional nutritionist creating personalized meal plans." },
        { role: "user", content: strategyPrompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 500
    });
    
    strategy = JSON.parse(strategyResponse.choices[0].message.content);
    prompts_used.push({ step: 1, name: 'Strategy', result: strategy });
  } catch (error) {
    console.error('AI strategy generation failed, using defaults:', error.message);
    strategy = {
      meal_distribution: { breakfast: 0.25, lunch: 0.35, dinner: 0.4 },
      cuisine_rotation: userContext.cuisine_preferences.length > 0 ? userContext.cuisine_preferences : ["Italian", "Mexican", "Asian", "American"],
      focus_nutrients: ["protein", "fiber"],
      meal_themes: {
        breakfast: ["energizing", "protein-rich"],
        lunch: ["balanced", "satisfying"],
        dinner: ["hearty", "nutritious"]
      }
    };
  }

  // STEP 2: Generate actual meals using AI
  const meals = [];
  const dayCount = duration === 'daily' ? 1 : 7;
  const cuisines = strategy.cuisine_rotation || ["International"];
  
  for (let dayIndex = 0; dayIndex < dayCount; dayIndex++) {
    const currentDate = new Date(start_date);
    currentDate.setDate(currentDate.getDate() + dayIndex);
    const dailyCuisine = cuisines[dayIndex % cuisines.length];
    
    const dayMeals = [];
    
    // Generate each meal with AI
    for (const mealType of ['breakfast', 'lunch', 'dinner']) {
      const mealCalories = Math.round(userContext.calorie_target * (strategy.meal_distribution[mealType] || 0.33));
      const mealTheme = strategy.meal_themes[mealType]?.[dayIndex % strategy.meal_themes[mealType].length] || "healthy";
      
      // Try AI generation first
      let recipe = await generateAIMeal({
        mealType,
        calories: mealCalories,
        cuisine: mealType === 'breakfast' ? null : dailyCuisine,
        theme: mealTheme,
        userContext,
        usedRecipeIds,
        dayIndex
      });
      
      // If AI fails, try database
      if (!recipe) {
        recipe = await findDatabaseRecipe({
          mealType,
          cuisine: dailyCuisine,
          calories: mealCalories,
          usedRecipeIds,
          userContext
        });
      }
      
      // If still no recipe, create a simple one
      if (!recipe) {
        recipe = await createFallbackRecipe({
          mealType,
          calories: mealCalories,
          cuisine: dailyCuisine,
          dayIndex
        });
      }
      
      // Add recipe to used set
      if (recipe?.id) {
        usedRecipeIds.add(recipe.id);
      }
      
      // Calculate scheduled time
      const scheduledTime = new Date(currentDate);
      const timeMap = { breakfast: 7, lunch: 12, dinner: 18 };
      scheduledTime.setHours(timeMap[mealType], 0, 0, 0);
      
      dayMeals.push({
        meal_type: mealType,
        recipe_id: recipe.id,
        recipe_title: recipe.title,
        nutritional_info: recipe.nutritional_info,
        scheduled_time: scheduledTime.toISOString(),
        position: ['breakfast', 'lunch', 'dinner'].indexOf(mealType)
      });
    }
    
    meals.push({
      date: currentDate.toISOString().split('T')[0],
      meals: dayMeals
    });
  }

  return {
    meal_structure: {
      strategy,
      meals_per_day: userContext.meals_per_day,
      total_daily_calories: userContext.calorie_target
    },
    meals,
    prompts_used,
    nutritional_analysis: {
      daily_calories: userContext.calorie_target,
      unique_recipes: usedRecipeIds.size
    }
  };
}

/**
 * Generate a meal using AI
 */
async function generateAIMeal({
  mealType,
  calories,
  cuisine,
  theme,
  userContext,
  usedRecipeIds,
  dayIndex
}) {
  try {
    const prompt = `Create a unique ${mealType} recipe with these requirements:
- Calories: approximately ${calories}
${cuisine ? `- Cuisine: ${cuisine}` : ''}
- Theme: ${theme}
- Must avoid: ${[...userContext.allergies, ...userContext.disliked_ingredients].join(', ') || 'Nothing'}
- Dietary restrictions: ${userContext.dietary_restrictions.join(', ') || 'None'}
- Day ${dayIndex + 1} of meal plan (ensure variety)

Return JSON with:
{
  "title": "Creative unique name",
  "summary": "Brief appetizing description",
  "ingredients": [{"name": "ingredient", "quantity": number, "unit": "unit"}],
  "preparation": ["step 1", "step 2", ...],
  "nutritional_info": {"calories": ${calories}, "protein": grams, "carbs": grams, "fats": grams},
  "time": minutes,
  "difficulty_level": "easy/medium/hard"
}`;

    const response = await openAIClient.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a creative chef. Create unique, varied recipes. Never repeat meal names or concepts." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.9, // High temperature for more variety
      max_tokens: 600
    });
    
    const recipeData = JSON.parse(response.choices[0].message.content);
    
    // Save to database
    const recipe = await Recipe.create({
      id: `ai_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: recipeData.title,
      meal: mealType,
      cuisine: cuisine || 'International',
      servings: 1,
      ingredients: recipeData.ingredients,
      summary: recipeData.summary,
      preparation: recipeData.preparation,
      nutritional_info: recipeData.nutritional_info,
      time: recipeData.time || 30,
      difficulty_level: recipeData.difficulty_level || 'medium',
      source: 'ai-generated',
      dietary_tags: userContext.dietary_restrictions
    });
    
    return recipe;
  } catch (error) {
    console.error('AI meal generation error:', error.message);
    return null;
  }
}

/**
 * Find a recipe from the database
 */
async function findDatabaseRecipe({
  mealType,
  cuisine,
  calories,
  usedRecipeIds,
  userContext
}) {
  try {
    const where = {
      meal: mealType,
      id: { [Op.notIn]: Array.from(usedRecipeIds) }
    };
    
    if (cuisine) {
      where.cuisine = cuisine;
    }
    
    // Add dietary restrictions
    if (userContext.dietary_restrictions?.length > 0) {
      where.dietary_tags = {
        [Op.contains]: userContext.dietary_restrictions
      };
    }
    
    const recipes = await Recipe.findAll({
      where,
      limit: 10,
      order: [['rating', 'DESC'], ['createdAt', 'DESC']]
    });
    
    // Filter for calories and allergens
    const suitable = recipes.filter(recipe => {
      // Check allergens
      if (userContext.allergies?.length > 0 && recipe.ingredients) {
        const hasAllergen = recipe.ingredients.some(ing =>
          userContext.allergies.some(allergen =>
            ing.name?.toLowerCase().includes(allergen.toLowerCase())
          )
        );
        if (hasAllergen) return false;
      }
      
      // Check calories (within 30% range)
      if (recipe.nutritional_info?.calories) {
        const cal = recipe.nutritional_info.calories;
        if (cal < calories * 0.7 || cal > calories * 1.3) {
          return false;
        }
      }
      
      return true;
    });
    
    return suitable[0] || null;
  } catch (error) {
    console.error('Database recipe search error:', error);
    return null;
  }
}

/**
 * Create a fallback recipe
 */
async function createFallbackRecipe({
  mealType,
  calories,
  cuisine,
  dayIndex
}) {
  const fallbackNames = {
    breakfast: ['Nutritious Morning Bowl', 'Energy Breakfast', 'Healthy Start', 'Power Morning Meal'],
    lunch: ['Balanced Midday Meal', 'Satisfying Lunch Bowl', 'Nourishing Lunch Plate', 'Energy Lunch'],
    dinner: ['Wholesome Evening Meal', 'Hearty Dinner Plate', 'Complete Dinner Bowl', 'Nutritious Dinner']
  };
  
  const names = fallbackNames[mealType] || ['Healthy Meal'];
  const title = `${cuisine ? cuisine + ' ' : ''}${names[dayIndex % names.length]}`;
  
  const recipe = await Recipe.create({
    id: `fallback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    title,
    meal: mealType,
    cuisine: cuisine || 'International',
    servings: 1,
    ingredients: [],
    summary: `A balanced ${mealType} option`,
    nutritional_info: {
      calories,
      protein: Math.round(calories * 0.3 / 4),
      carbs: Math.round(calories * 0.4 / 4),
      fats: Math.round(calories * 0.3 / 9)
    },
    time: 30,
    source: 'generated'
  });
  
  return recipe;
}

module.exports = {
  sequentialMealPlanGeneration,
  generateAIMeal,
  findDatabaseRecipe,
  createFallbackRecipe
};// api/services/ai/mealPlanGenerator.js
const { Recipe } = require('../../models');
const { Op } = require('sequelize');
const openAIClient = require('./openAIclient');

/**
 * AI-Powered Sequential Meal Plan Generation
 * Uses OpenAI to create personalized meal plans based on user preferences
 */
async function sequentialMealPlanGeneration({
  user_id,
  preferences,
  healthProfile,
  duration,
  start_date,
  end_date
}) {
  const prompts_used = [];
  const usedRecipeIds = new Set();
  
  // Build user context for AI
  const userContext = {
    dietary_restrictions: preferences?.dietary_restrictions || [],
    allergies: preferences?.allergies || [],
    disliked_ingredients: preferences?.disliked_ingredients || [],
    cuisine_preferences: preferences?.cuisine_preferences || [],
    calorie_target: preferences?.calorie_target || 2000,
    protein_target: preferences?.protein_target || 50,
    carbs_target: preferences?.carbs_target || 250,
    fats_target: preferences?.fats_target || 65,
    meals_per_day: preferences?.meals_per_day || 3,
    snacks_per_day: preferences?.snacks_per_day || 0,
    health_goal: healthProfile?.goal_type || 'maintain',
    activity_level: healthProfile?.activity_level || 'moderate'
  };

  // STEP 1: Use AI to create meal plan strategy
  const strategyPrompt = `Create a ${duration} meal plan strategy for a user with these preferences:
- Dietary restrictions: ${userContext.dietary_restrictions.join(', ') || 'None'}
- Allergies: ${userContext.allergies.join(', ') || 'None'}
- Disliked ingredients: ${userContext.disliked_ingredients.join(', ') || 'None'}
- Preferred cuisines: ${userContext.cuisine_preferences.join(', ') || 'Any'}
- Daily calorie target: ${userContext.calorie_target} calories
- Macros: Protein ${userContext.protein_target}g, Carbs ${userContext.carbs_target}g, Fats ${userContext.fats_target}g
- Health goal: ${userContext.health_goal}
- Meals per day: ${userContext.meals_per_day}

Return a JSON object with:
{
  "meal_distribution": { "breakfast": percentage, "lunch": percentage, "dinner": percentage },
  "cuisine_rotation": ["cuisine1", "cuisine2", ...],
  "focus_nutrients": ["nutrient1", "nutrient2"],
  "meal_themes": {
    "breakfast": ["theme1", "theme2", ...],
    "lunch": ["theme1", "theme2", ...],
    "dinner": ["theme1", "theme2", ...]
  }
}`;

  let strategy;
  try {
    const strategyResponse = await openAIClient.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a professional nutritionist creating personalized meal plans." },
        { role: "user", content: strategyPrompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
      max_tokens: 500
    });
    
    strategy = JSON.parse(strategyResponse.choices[0].message.content);
    prompts_used.push({ step: 1, name: 'Strategy', result: strategy });
  } catch (error) {
    console.error('AI strategy generation failed, using defaults:', error.message);
    strategy = {
      meal_distribution: { breakfast: 0.25, lunch: 0.35, dinner: 0.4 },
      cuisine_rotation: userContext.cuisine_preferences.length > 0 ? userContext.cuisine_preferences : ["Italian", "Mexican", "Asian", "American"],
      focus_nutrients: ["protein", "fiber"],
      meal_themes: {
        breakfast: ["energizing", "protein-rich"],
        lunch: ["balanced", "satisfying"],
        dinner: ["hearty", "nutritious"]
      }
    };
  }

  // STEP 2: Generate actual meals using AI
  const meals = [];
  const dayCount = duration === 'daily' ? 1 : 7;
  const cuisines = strategy.cuisine_rotation || ["International"];
  
  for (let dayIndex = 0; dayIndex < dayCount; dayIndex++) {
    const currentDate = new Date(start_date);
    currentDate.setDate(currentDate.getDate() + dayIndex);
    const dailyCuisine = cuisines[dayIndex % cuisines.length];
    
    const dayMeals = [];
    
    // Generate each meal with AI
    for (const mealType of ['breakfast', 'lunch', 'dinner']) {
      const mealCalories = Math.round(userContext.calorie_target * (strategy.meal_distribution[mealType] || 0.33));
      const mealTheme = strategy.meal_themes[mealType]?.[dayIndex % strategy.meal_themes[mealType].length] || "healthy";
      
      // Try AI generation first
      let recipe = await generateAIMeal({
        mealType,
        calories: mealCalories,
        cuisine: mealType === 'breakfast' ? null : dailyCuisine,
        theme: mealTheme,
        userContext,
        usedRecipeIds,
        dayIndex
      });
      
      // If AI fails, try database
      if (!recipe) {
        recipe = await findDatabaseRecipe({
          mealType,
          cuisine: dailyCuisine,
          calories: mealCalories,
          usedRecipeIds,
          userContext
        });
      }
      
      // If still no recipe, create a simple one
      if (!recipe) {
        recipe = await createFallbackRecipe({
          mealType,
          calories: mealCalories,
          cuisine: dailyCuisine,
          dayIndex
        });
      }
      
      // Add recipe to used set
      if (recipe?.id) {
        usedRecipeIds.add(recipe.id);
      }
      
      // Calculate scheduled time
      const scheduledTime = new Date(currentDate);
      const timeMap = { breakfast: 7, lunch: 12, dinner: 18 };
      scheduledTime.setHours(timeMap[mealType], 0, 0, 0);
      
      dayMeals.push({
        meal_type: mealType,
        recipe_id: recipe.id,
        recipe_title: recipe.title,
        nutritional_info: recipe.nutritional_info,
        scheduled_time: scheduledTime.toISOString(),
        position: ['breakfast', 'lunch', 'dinner'].indexOf(mealType)
      });
    }
    
    meals.push({
      date: currentDate.toISOString().split('T')[0],
      meals: dayMeals
    });
  }

  return {
    meal_structure: {
      strategy,
      meals_per_day: userContext.meals_per_day,
      total_daily_calories: userContext.calorie_target
    },
    meals,
    prompts_used,
    nutritional_analysis: {
      daily_calories: userContext.calorie_target,
      unique_recipes: usedRecipeIds.size
    }
  };
}

/**
 * Generate a meal using AI
 */
async function generateAIMeal({
  mealType,
  calories,
  cuisine,
  theme,
  userContext,
  usedRecipeIds,
  dayIndex
}) {
  try {
    const prompt = `Create a unique ${mealType} recipe with these requirements:
- Calories: approximately ${calories}
${cuisine ? `- Cuisine: ${cuisine}` : ''}
- Theme: ${theme}
- Must avoid: ${[...userContext.allergies, ...userContext.disliked_ingredients].join(', ') || 'Nothing'}
- Dietary restrictions: ${userContext.dietary_restrictions.join(', ') || 'None'}
- Day ${dayIndex + 1} of meal plan (ensure variety)

Return JSON with:
{
  "title": "Creative unique name",
  "summary": "Brief appetizing description",
  "ingredients": [{"name": "ingredient", "quantity": number, "unit": "unit"}],
  "preparation": ["step 1", "step 2", ...],
  "nutritional_info": {"calories": ${calories}, "protein": grams, "carbs": grams, "fats": grams},
  "time": minutes,
  "difficulty_level": "easy/medium/hard"
}`;

    const response = await openAIClient.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-3.5-turbo",
      messages: [
        { role: "system", content: "You are a creative chef. Create unique, varied recipes. Never repeat meal names or concepts." },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.9, // High temperature for more variety
      max_tokens: 600
    });
    
    const recipeData = JSON.parse(response.choices[0].message.content);
    
    // Save to database
    const recipe = await Recipe.create({
      id: `ai_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      title: recipeData.title,
      meal: mealType,
      cuisine: cuisine || 'International',
      servings: 1,
      ingredients: recipeData.ingredients,
      summary: recipeData.summary,
      preparation: recipeData.preparation,
      nutritional_info: recipeData.nutritional_info,
      time: recipeData.time || 30,
      difficulty_level: recipeData.difficulty_level || 'medium',
      source: 'ai-generated',
      dietary_tags: userContext.dietary_restrictions
    });
    
    return recipe;
  } catch (error) {
    console.error('AI meal generation error:', error.message);
    return null;
  }
}

/**
 * Find a recipe from the database
 */
async function findDatabaseRecipe({
  mealType,
  cuisine,
  calories,
  usedRecipeIds,
  userContext
}) {
  try {
    const where = {
      meal: mealType,
      id: { [Op.notIn]: Array.from(usedRecipeIds) }
    };
    
    if (cuisine) {
      where.cuisine = cuisine;
    }
    
    // Add dietary restrictions
    if (userContext.dietary_restrictions?.length > 0) {
      where.dietary_tags = {
        [Op.contains]: userContext.dietary_restrictions
      };
    }
    
    const recipes = await Recipe.findAll({
      where,
      limit: 10,
      order: [['rating', 'DESC'], ['createdAt', 'DESC']]
    });
    
    // Filter for calories and allergens
    const suitable = recipes.filter(recipe => {
      // Check allergens
      if (userContext.allergies?.length > 0 && recipe.ingredients) {
        const hasAllergen = recipe.ingredients.some(ing =>
          userContext.allergies.some(allergen =>
            ing.name?.toLowerCase().includes(allergen.toLowerCase())
          )
        );
        if (hasAllergen) return false;
      }
      
      // Check calories (within 30% range)
      if (recipe.nutritional_info?.calories) {
        const cal = recipe.nutritional_info.calories;
        if (cal < calories * 0.7 || cal > calories * 1.3) {
          return false;
        }
      }
      
      return true;
    });
    
    return suitable[0] || null;
  } catch (error) {
    console.error('Database recipe search error:', error);
    return null;
  }
}

/**
 * Create a fallback recipe
 */
async function createFallbackRecipe({
  mealType,
  calories,
  cuisine,
  dayIndex
}) {
  const fallbackNames = {
    breakfast: ['Nutritious Morning Bowl', 'Energy Breakfast', 'Healthy Start', 'Power Morning Meal'],
    lunch: ['Balanced Midday Meal', 'Satisfying Lunch Bowl', 'Nourishing Lunch Plate', 'Energy Lunch'],
    dinner: ['Wholesome Evening Meal', 'Hearty Dinner Plate', 'Complete Dinner Bowl', 'Nutritious Dinner']
  };
  
  const names = fallbackNames[mealType] || ['Healthy Meal'];
  const title = `${cuisine ? cuisine + ' ' : ''}${names[dayIndex % names.length]}`;
  
  const recipe = await Recipe.create({
    id: `fallback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    title,
    meal: mealType,
    cuisine: cuisine || 'International',
    servings: 1,
    ingredients: [],
    summary: `A balanced ${mealType} option`,
    nutritional_info: {
      calories,
      protein: Math.round(calories * 0.3 / 4),
      carbs: Math.round(calories * 0.4 / 4),
      fats: Math.round(calories * 0.3 / 9)
    },
    time: 30,
    source: 'generated'
  });
  
  return recipe;
}

module.exports = {
  sequentialMealPlanGeneration,
  generateAIMeal,
  findDatabaseRecipe,
  createFallbackRecipe
};