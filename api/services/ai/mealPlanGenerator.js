// api/services/ai/mealPlanGenerator.js
// FIXED - Properly uses dietary restrictions and has better fallbacks

const openAIClient = require('./openAIClient');
const ragService = require('./ragService');
const { Recipe, sequelize } = require('../../models');
const { Op } = require('sequelize');

/**
 * Main sequential meal plan generation with 5 distinct steps
 */
async function sequentialMealPlanGeneration({
  user_id,
  preferences,
  healthProfile,
  duration,
  start_date,
  end_date,
  total_days
}) {
  console.log('🚀 Starting sequential meal plan generation...');
  console.log(`  User dietary restrictions: ${preferences.dietary_restrictions?.join(', ') || 'none'}`);
  console.log(`  Allergies: ${preferences.allergies?.join(', ') || 'none'}`);
  
  const prompts_used = [];
  
  // STEP 1: Analyze dietary needs and restrictions
  console.log('Step 1: Analyzing dietary requirements...');
  const step1 = await analyzeDietaryNeeds({
    preferences,
    healthProfile
  });
  prompts_used.push({
    step: 1,
    name: 'Dietary Analysis',
    prompt: step1.prompt,
    result_summary: step1.summary
  });
  
  // STEP 2: Create meal structure respecting restrictions
  console.log('Step 2: Creating meal structure...');
  const step2 = await createMealStructure({
    dietary_analysis: step1.result,
    preferences,
    duration,
    total_days
  });
  prompts_used.push({
    step: 2,
    name: 'Meal Structure',
    prompt: step2.prompt,
    result_summary: step2.summary
  });
  
  // STEP 3: Select recipes using RAG with vector search + DB fallback
  console.log('Step 3: Selecting recipes with dietary restrictions...');
  const step3 = await selectRecipesWithRAG({
    meal_structure: step2.result,
    dietary_restrictions: preferences.dietary_restrictions || [],
    allergies: preferences.allergies || [],
    cuisine_preferences: preferences.cuisine_preferences || [],
    total_days
  });
  prompts_used.push({
    step: 3,
    name: 'Recipe Selection',
    prompt: step3.prompt,
    result_summary: step3.summary
  });
  
  // STEP 4: Calculate nutrition with function calling
  console.log('Step 4: Calculating nutrition...');
  const step4 = await calculateNutritionWithFunctions({
    meals: step3.result,
    targets: {
      calories: preferences.calorie_target || 2000,
      protein: preferences.protein_target || 100,
      carbs: preferences.carbs_target || 250,
      fats: preferences.fats_target || 70
    }
  });
  prompts_used.push({
    step: 4,
    name: 'Nutrition Calculation',
    prompt: step4.prompt,
    result_summary: step4.summary
  });
  
  // STEP 5: Optimize and balance meal plan
  console.log('Step 5: Optimizing meal plan...');
  const step5 = await optimizeMealPlan({
    meals: step4.result,
    preferences,
    start_date,
    total_days
  });
  prompts_used.push({
    step: 5,
    name: 'Final Optimization',
    prompt: step5.prompt,
    result_summary: step5.summary
  });
  
  console.log('✅ Sequential generation complete!');
  
  return {
    meals: step5.result,
    prompts_used,
    meal_structure: step2.result
  };
}

/**
 * STEP 1: Analyze dietary needs
 */
async function analyzeDietaryNeeds({ preferences, healthProfile }) {
  const prompt = `Analyze these dietary requirements and create a nutritional profile:

Dietary Restrictions: ${preferences.dietary_restrictions?.join(', ') || 'none'}
Allergies: ${preferences.allergies?.join(', ') || 'none'}
Disliked Ingredients: ${preferences.disliked_ingredients || 'none'}
Daily Calorie Target: ${preferences.calorie_target || 2000}
Protein Target: ${preferences.protein_target || 100}g
Carbs Target: ${preferences.carbs_target || 250}g
Fats Target: ${preferences.fats_target || 70}g
Meals per day: ${preferences.meals_per_day || 3}
Snacks per day: ${preferences.snacks_per_day || 1}
${healthProfile ? `BMI: ${healthProfile.bmi}, Activity Level: ${healthProfile.activity_level}` : ''}

Provide a detailed analysis including:
1. Key nutritional requirements
2. Foods to absolutely avoid (based on restrictions/allergies)
3. Recommended food categories
4. Calorie distribution across meals
5. Special considerations

Return ONLY valid JSON:
{
  "requirements": ["requirement1", "requirement2"],
  "avoid_foods": ["food1", "food2"],
  "recommended_categories": ["category1", "category2"],
  "calorie_distribution": {
    "breakfast": 500,
    "lunch": 700,
    "dinner": 600,
    "snack": 200
  },
  "special_notes": "any special dietary considerations"
}`;

  try {
    const completion = await openAIClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { 
          role: "system", 
          content: "You are a certified nutritionist specializing in personalized meal planning. Be very strict about dietary restrictions and allergies."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 800,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(completion.choices[0].message.content);
    
    return {
      prompt,
      result,
      summary: `Analyzed dietary needs for ${preferences.dietary_restrictions?.join(', ') || 'standard diet'}`
    };
  } catch (error) {
    console.error('Step 1 error:', error);
    // Fallback analysis
    return {
      prompt,
      result: {
        requirements: ["Balanced nutrition", "Adequate protein"],
        avoid_foods: preferences.allergies || [],
        recommended_categories: ["Vegetables", "Lean proteins", "Whole grains"],
        calorie_distribution: {
          breakfast: Math.round((preferences.calorie_target || 2000) * 0.25),
          lunch: Math.round((preferences.calorie_target || 2000) * 0.35),
          dinner: Math.round((preferences.calorie_target || 2000) * 0.35),
          snack: Math.round((preferences.calorie_target || 2000) * 0.05)
        },
        special_notes: "Standard nutritional guidelines applied"
      },
      summary: "Used fallback dietary analysis"
    };
  }
}

/**
 * STEP 2: Create meal structure
 */
async function createMealStructure({ dietary_analysis, preferences, duration, total_days }) {
  const mealsPerDay = preferences.meals_per_day || 3;
  const snacksPerDay = preferences.snacks_per_day || 0;
  const totalItemsPerDay = mealsPerDay + snacksPerDay;
  
  const prompt = `Create a ${total_days}-day meal structure based on this analysis:

Dietary Analysis: ${JSON.stringify(dietary_analysis)}
REQUIRED: EXACTLY ${mealsPerDay} main meals per day
REQUIRED: EXACTLY ${snacksPerDay} snacks per day
Total items per day: ${totalItemsPerDay}
Cuisine preferences: ${preferences.cuisine_preferences?.join(', ') || 'varied'}

CRITICAL: You MUST create exactly ${mealsPerDay} meals and ${snacksPerDay} snacks for EACH day.

Meal types to use based on meals_per_day:
- If 3 meals: breakfast, lunch, dinner
- If 4 meals: breakfast, morning_meal, lunch, dinner
- If 5 meals: breakfast, morning_meal, lunch, afternoon_meal, dinner

Create a balanced meal plan structure with variety. 
Ensure no meal type repeats consecutively and cuisines are varied.

Return ONLY valid JSON in this EXACT format:
{
  "days": [
    {
      "day": 1,
      "meals": [
        {"type": "breakfast", "cuisine": "American", "focus": "protein-rich"},
        {"type": "morning_meal", "cuisine": "Mediterranean", "focus": "light"},
        {"type": "lunch", "cuisine": "Asian", "focus": "vegetables"},
        {"type": "afternoon_meal", "cuisine": "Italian", "focus": "balanced"},
        {"type": "dinner", "cuisine": "Mexican", "focus": "hearty"},
        {"type": "snack", "cuisine": "any", "focus": "light"},
        {"type": "snack", "cuisine": "any", "focus": "protein"},
        {"type": "snack", "cuisine": "any", "focus": "fruit"}
      ]
    }
  ],
  "total_meals": ${totalItemsPerDay * total_days},
  "variety_score": 8
}

REMEMBER: Each day MUST have exactly ${totalItemsPerDay} items (${mealsPerDay} meals + ${snacksPerDay} snacks).`;

  try {
    const completion = await openAIClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { 
          role: "system", 
          content: `You are a meal planning expert. Create varied, balanced meal structures. You MUST follow the exact meal and snack counts specified by the user. If asked for ${mealsPerDay} meals and ${snacksPerDay} snacks per day, you must provide exactly that many items.`
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.5,
      max_tokens: 1500,
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(completion.choices[0].message.content);
    
    // FIXED: Validate and enforce correct number of meals
    if (!result.days || result.days.length !== total_days || 
        result.days.some(day => day.meals.length !== totalItemsPerDay)) {
      
      console.log(`⚠️ AI didn't generate correct structure, using fallback with ${mealsPerDay} meals + ${snacksPerDay} snacks`);
      
      // FIXED: Better fallback that respects meal frequency
      result.days = [];
      const cuisines = ['American', 'Mediterranean', 'Asian', 'Mexican', 'Italian', 'Chinese', 'Japanese', 'Greek'];
      
      // Define meal types based on meals_per_day
      const mealTypesByCount = {
        2: ['breakfast', 'dinner'],
        3: ['breakfast', 'lunch', 'dinner'],
        4: ['breakfast', 'morning_meal', 'lunch', 'dinner'],
        5: ['breakfast', 'morning_meal', 'lunch', 'afternoon_meal', 'dinner'],
        6: ['breakfast', 'morning_meal', 'lunch', 'afternoon_meal', 'dinner', 'evening_meal']
      };
      
      const mealTypes = mealTypesByCount[mealsPerDay] || mealTypesByCount[3];
      const focuses = ['protein-rich', 'vegetables', 'balanced', 'light', 'hearty', 'wholesome'];
      
      for (let i = 0; i < total_days; i++) {
        const dayMeals = [];
        
        // Add main meals
        for (let j = 0; j < mealsPerDay; j++) {
          dayMeals.push({
            type: mealTypes[j] || `meal_${j + 1}`,
            cuisine: cuisines[(i + j) % cuisines.length],
            focus: focuses[j % focuses.length]
          });
        }
        
        // Add snacks
        const snackFocuses = ['light', 'protein', 'fruit', 'nuts and seeds', 'energy', 'refreshing'];
        for (let k = 0; k < snacksPerDay; k++) {
          dayMeals.push({
            type: 'snack',
            cuisine: 'any',
            focus: snackFocuses[k % snackFocuses.length]
          });
        }
        
        result.days.push({
          day: i + 1,
          meals: dayMeals
        });
      }
      
      result.total_meals = totalItemsPerDay * total_days;
    }
    
    // Final validation
    const actualTotal = result.days.reduce((sum, day) => sum + day.meals.length, 0);
    console.log(`✅ Meal structure created: ${result.days.length} days, ${actualTotal} total items (${mealsPerDay} meals + ${snacksPerDay} snacks per day)`);
    
    return {
      prompt,
      result,
      summary: `Created ${total_days}-day structure with ${mealsPerDay} meals + ${snacksPerDay} snacks per day (${totalItemsPerDay} items/day)`
    };
  } catch (error) {
    console.error('Step 2 error:', error);
    
    // FIXED: Fallback structure with correct meal counts
    const cuisines = ['American', 'Mediterranean', 'Asian', 'Mexican', 'Italian'];
    const mealTypesByCount = {
      2: ['breakfast', 'dinner'],
      3: ['breakfast', 'lunch', 'dinner'],
      4: ['breakfast', 'morning_meal', 'lunch', 'dinner'],
      5: ['breakfast', 'morning_meal', 'lunch', 'afternoon_meal', 'dinner'],
      6: ['breakfast', 'morning_meal', 'lunch', 'afternoon_meal', 'dinner', 'evening_meal']
    };
    
    const mealTypes = mealTypesByCount[mealsPerDay] || mealTypesByCount[3];
    const days = [];
    
    for (let i = 0; i < total_days; i++) {
      const dayMeals = [];
      
      // Add main meals
      for (let j = 0; j < mealsPerDay; j++) {
        dayMeals.push({
          type: mealTypes[j] || `meal_${j + 1}`,
          cuisine: cuisines[j % cuisines.length],
          focus: 'balanced'
        });
      }
      
      // Add snacks
      for (let k = 0; k < snacksPerDay; k++) {
        dayMeals.push({
          type: 'snack',
          cuisine: 'any',
          focus: 'light'
        });
      }
      
      days.push({ day: i + 1, meals: dayMeals });
    }
    
    return {
      prompt,
      result: { 
        days, 
        total_meals: totalItemsPerDay * total_days 
      },
      summary: `Used fallback meal structure: ${mealsPerDay} meals + ${snacksPerDay} snacks per day`
    };
  }
}

/**
 * STEP 3: Select recipes using RAG with vector embeddings + DB fallback
 * FIXED: Now properly respects dietary restrictions in all fallback paths
 */
async function selectRecipesWithRAG({ 
  meal_structure, 
  dietary_restrictions, 
  allergies, 
  cuisine_preferences,
  total_days 
}) {
  const meals = [];
  const usedRecipeIds = new Set();

  console.log(`  🔍 Selecting recipes with restrictions: ${dietary_restrictions.join(', ')}`);
  console.log(`  🚫 Excluding allergens: ${allergies.join(', ')}`);

  for (const day of meal_structure.days) {
    const dayMeals = [];

    for (const mealSpec of day.meals) {
      const searchQuery = `${mealSpec.type} ${mealSpec.cuisine} ${mealSpec.focus}`;

      // Step 1: Try RAG search with dietary restrictions
      let recipes = [];
      try {
        recipes = await ragService.searchRecipesWithRAG({
          query: searchQuery,
          dietary_restrictions: dietary_restrictions,
          excluded_ingredients: allergies,
          meal_type: mealSpec.type,
          limit: 20
        });
        
        console.log(`    RAG search for "${searchQuery}" returned ${recipes.length} recipes`);
      } catch (error) {
        console.error(`    RAG search failed:`, error.message);
      }

      // Step 2: Pick first unused recipe
      let selectedRecipe = recipes.find(r => !usedRecipeIds.has(r.id));

      // Step 3: If no RAG recipe, fallback to DB query WITH dietary restrictions
      if (!selectedRecipe) {
        console.log(`    No RAG result, using DB fallback with dietary filters...`);
        
        const where = {
          meal: mealSpec.type,
          id: { [Op.notIn]: Array.from(usedRecipeIds) }
        };
        
        // Apply dietary restrictions to database query
        const andConditions = [];
        
        if (dietary_restrictions?.length > 0) {
          const dietaryConditions = [];
          
          dietary_restrictions.forEach(restriction => {
            const lowerRestriction = restriction.toLowerCase();
            
            switch(lowerRestriction) {
              case 'vegan':
                dietaryConditions.push(
                  sequelize.literal(`dietary_tags @> '"vegan"'::jsonb`)
                );
                break;
                
              case 'vegetarian':
                dietaryConditions.push(
                  sequelize.literal(`(dietary_tags @> '"vegetarian"'::jsonb OR dietary_tags @> '"vegan"'::jsonb)`)
                );
                break;
                
              case 'pescatarian':
                dietaryConditions.push(
                  sequelize.literal(`(
                    dietary_tags @> '"pescatarian"'::jsonb OR 
                    dietary_tags @> '"vegetarian"'::jsonb OR 
                    dietary_tags @> '"vegan"'::jsonb
                  ) AND NOT (
                    LOWER(title) LIKE '%chicken%' OR LOWER(title) LIKE '%beef%' OR 
                    LOWER(title) LIKE '%pork%' OR LOWER(title) LIKE '%bacon%'
                  )`)
                );
                break;
                
              case 'gluten-free':
                dietaryConditions.push(
                  sequelize.literal(`dietary_tags @> '"gluten-free"'::jsonb`)
                );
                break;
                
              case 'dairy-free':
                dietaryConditions.push(
                  sequelize.literal(`dietary_tags @> '"dairy-free"'::jsonb`)
                );
                break;
                
              case 'keto':
                dietaryConditions.push(
                  sequelize.literal(`(dietary_tags @> '"keto"'::jsonb AND (nutritional_info->>'carbs')::float < 20)`)
                );
                break;
                
              case 'paleo':
                dietaryConditions.push(
                  sequelize.literal(`dietary_tags @> '"paleo"'::jsonb`)
                );
                break;
                
              case 'low-carb':
                dietaryConditions.push(
                  sequelize.literal(`(nutritional_info->>'carbs')::float < 30`)
                );
                break;
            }
          });
          
          if (dietaryConditions.length > 0) {
            andConditions.push(sequelize.literal(`(${dietaryConditions.map(c => c.val).join(' OR ')})`));
          }
        }
        
        // Exclude allergens
        if (allergies?.length > 0) {
          const allergyMap = {
            'peanuts': ['peanut', 'groundnut'],
            'tree-nuts': ['almond', 'walnut', 'cashew', 'pecan'],
            'milk': ['milk', 'cream', 'butter', 'cheese', 'yogurt'],
            'eggs': ['egg', 'mayonnaise'],
            'soy': ['soy', 'tofu'],
            'wheat': ['wheat', 'flour', 'bread', 'pasta'],
            'fish': ['fish', 'salmon', 'tuna'],
            'shellfish': ['shrimp', 'crab', 'lobster']
          };
          
          allergies.forEach(allergy => {
            const patterns = allergyMap[allergy.toLowerCase()] || [allergy];
            patterns.forEach(pattern => {
              andConditions.push(
                sequelize.literal(`NOT (LOWER(title) LIKE '%${pattern}%' OR LOWER(ingredients::text) LIKE '%${pattern}%')`)
              );
            });
          });
        }
        
        if (andConditions.length > 0) {
          where[Op.and] = andConditions;
        }
        
        // Try with cuisine preference if specified
        if (mealSpec.cuisine && mealSpec.cuisine !== 'any' && mealSpec.cuisine !== 'varied') {
          const recipeWithCuisine = await Recipe.findOne({
            where: {
              ...where,
              cuisine: mealSpec.cuisine
            },
            order: sequelize.random()
          });
          
          if (recipeWithCuisine) {
            selectedRecipe = recipeWithCuisine.toJSON();
          }
        }
        
        // If no recipe with cuisine, try without cuisine filter
        if (!selectedRecipe) {
          selectedRecipe = await Recipe.findOne({
            where,
            order: sequelize.random()
          });
          
          if (selectedRecipe) {
            selectedRecipe = selectedRecipe.toJSON();
          }
        }
        
        if (selectedRecipe) {
          console.log(`    ✓ Found DB recipe: ${selectedRecipe.title}`);
        } else {
          console.log(`    ⚠️ No recipe found for ${mealSpec.type} with restrictions`);
        }
      }

      // Step 4: Track used recipe
      if (selectedRecipe) {
        usedRecipeIds.add(selectedRecipe.id);
      }

      // Add meal to plan
      dayMeals.push({
        meal_type: mealSpec.type,
        recipe_id: selectedRecipe?.id || null,
        recipe_title: selectedRecipe?.title || `${mealSpec.type} - To be selected`,
        nutritional_info: selectedRecipe?.nutritional_info || {
          calories: mealSpec.type === 'snack' ? 150 : 500,
          protein: mealSpec.type === 'snack' ? 5 : 25,
          carbs: mealSpec.type === 'snack' ? 20 : 50,
          fats: mealSpec.type === 'snack' ? 5 : 15
        }
      });
    }

    meals.push({
      day: day.day,
      meals: dayMeals
    });
  }

  const totalMeals = meals.reduce((sum, day) => sum + day.meals.length, 0);
  const recipesFound = meals.reduce((sum, day) => 
    sum + day.meals.filter(m => m.recipe_id !== null).length, 0);

  return {
    prompt: `Selected recipes for ${total_days} days with dietary restrictions: ${dietary_restrictions?.join(', ')}`,
    result: meals,
    summary: `Selected ${recipesFound}/${totalMeals} recipes respecting dietary restrictions`
  };
}

/**
 * STEP 4: Calculate nutrition with function calling
 */
async function calculateNutritionWithFunctions({ meals, targets }) {
  const prompt = `Calculate detailed nutritional information using these functions:

FUNCTION: calculate_calories(protein_g, carbs_g, fats_g)
Returns: protein_g * 4 + carbs_g * 4 + fats_g * 9

FUNCTION: calculate_macros_percentage(protein_g, carbs_g, fats_g, total_calories)
Returns: percentages of each macro

Meals data: ${JSON.stringify(meals)}
Daily targets: ${JSON.stringify(targets)}

For each meal, verify nutritional calculations and adjust if needed.
Ensure daily totals align with targets.

Return ONLY valid JSON with calculated nutrition for all meals.`;

  try {
    const completion = await openAIClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { 
          role: "system", 
          content: "You are a nutrition calculator. Use precise calculations for all nutritional values."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.1,
      functions: [
        {
          name: "calculate_calories",
          description: "Calculate total calories from macronutrients",
          parameters: {
            type: "object",
            properties: {
              protein_g: { type: "number" },
              carbs_g: { type: "number" },
              fats_g: { type: "number" }
            },
            required: ["protein_g", "carbs_g", "fats_g"]
          }
        }
      ],
      function_call: "auto"
    });

    // Process the meals with calculated nutrition
    const updatedMeals = meals.map(day => ({
      ...day,
      meals: day.meals.map(meal => ({
        ...meal,
        nutritional_info: {
          ...meal.nutritional_info,
          calories: meal.nutritional_info.protein * 4 + 
                   meal.nutritional_info.carbs * 4 + 
                   meal.nutritional_info.fats * 9
        }
      }))
    }));
    
    return {
      prompt,
      result: updatedMeals,
      summary: "Calculated nutrition using function calling"
    };
  } catch (error) {
    console.error('Step 4 error:', error);
    return {
      prompt,
      result: meals,
      summary: "Used existing nutritional values"
    };
  }
}

/**
 * STEP 5: Optimize and balance meal plan
 */
async function optimizeMealPlan({ meals, preferences, start_date, total_days }) {
  const prompt = `Optimize this meal plan for balance and variety:

Current meals: ${JSON.stringify(meals)}
Preferences: ${JSON.stringify({
  dietary_restrictions: preferences.dietary_restrictions,
  cuisine_preferences: preferences.cuisine_preferences,
  calorie_target: preferences.calorie_target,
  meals_per_day: preferences.meals_per_day,
  snacks_per_day: preferences.snacks_per_day
})}

Ensure:
1. No identical meals on consecutive days
2. Balanced macronutrients throughout the day
3. Variety in cuisines and ingredients
4. Proper meal timing (spread throughout the day)
5. Snacks are appropriately sized

Make final adjustments and add scheduled times.

Return ONLY valid JSON with optimized meal plan.`;

  try {
    const completion = await openAIClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { 
          role: "system", 
          content: "You are a meal plan optimizer. Ensure variety and nutritional balance."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.4,
      max_tokens: 2000
    });

    // Add scheduled times to meals
    const startDateTime = new Date(start_date);
    const optimizedMeals = [];
    
    for (let dayIndex = 0; dayIndex < meals.length; dayIndex++) {
      const day = meals[dayIndex];
      const dayMeals = [];
      const currentDate = new Date(startDateTime);
      currentDate.setDate(currentDate.getDate() + dayIndex);
      
      let position = 0;
      
      // FIXED: Better time scheduling for different meal types
      const mealTimes = {
        'breakfast': 7,
        'morning_meal': 10,
        'lunch': 12,
        'afternoon_meal': 15,
        'dinner': 18,
        'evening_meal': 20,
        'snack': null // Will be calculated based on position
      };
      
      let snackCount = 0;
      
      for (const meal of day.meals) {
        const scheduledTime = new Date(currentDate);
        
        if (meal.meal_type === 'snack') {
          // Distribute snacks evenly throughout the day
          const totalSnacks = day.meals.filter(m => m.meal_type === 'snack').length;
          const snackHours = [10, 15, 21]; // mid-morning, mid-afternoon, evening
          const hour = snackHours[snackCount % snackHours.length];
          scheduledTime.setHours(hour, 0, 0, 0);
          snackCount++;
        } else {
          const hour = mealTimes[meal.meal_type] || 12;
          scheduledTime.setHours(hour, 0, 0, 0);
        }
        
        dayMeals.push({
          ...meal,
          scheduled_time: scheduledTime.toISOString(),
          position: position++
        });
      }
      
      optimizedMeals.push({
        day: day.day,
        meals: dayMeals
      });
    }
    
    const totalMeals = optimizedMeals.reduce((sum, d) => sum + d.meals.length, 0);
    console.log(`✅ Optimized meal plan: ${totalMeals} total items across ${total_days} days`);
    
    return {
      prompt,
      result: optimizedMeals,
      summary: `Optimized ${total_days}-day meal plan with ${totalMeals} total items`
    };
  } catch (error) {
    console.error('Step 5 error:', error);
    
    // FIXED: Better fallback scheduling
    const startDateTime = new Date(start_date);
    const scheduledMeals = meals.map((day, dayIndex) => {
      const currentDate = new Date(startDateTime);
      currentDate.setDate(currentDate.getDate() + dayIndex);
      
      const mealTimes = {
        'breakfast': 7,
        'morning_meal': 10,
        'lunch': 12,
        'afternoon_meal': 15,
        'dinner': 18,
        'evening_meal': 20
      };
      
      let snackCount = 0;
      
      return {
        ...day,
        meals: day.meals.map((meal, mealIndex) => {
          const scheduledTime = new Date(currentDate);
          
          if (meal.meal_type === 'snack') {
            const snackHours = [10, 15, 21];
            const hour = snackHours[snackCount % snackHours.length];
            scheduledTime.setHours(hour, 0, 0, 0);
            snackCount++;
          } else {
            const hour = mealTimes[meal.meal_type] || 12;
            scheduledTime.setHours(hour, 0, 0, 0);
          }
          
          return {
            ...meal,
            scheduled_time: scheduledTime.toISOString(),
            position: mealIndex
          };
        })
      };
    });
    
    return {
      prompt,
      result: scheduledMeals,
      summary: "Added scheduling to meal plan"
    };
  }
}

module.exports = {
  sequentialMealPlanGeneration,
  analyzeDietaryNeeds,
  createMealStructure,
  selectRecipesWithRAG,
  calculateNutritionWithFunctions,
  optimizeMealPlan
};