// api/controllers/mealPlanningController.js
// COMPLETE VERSION - AI generation fixed, versioning FULLY fixed, all features intact

const {
  DietaryPreferences,
  HealthProfile,
  Recipe,
  MealPlan,
  Meal,
  ShoppingList,
  MealPlanVersion,
  sequelize
} = require('../models');
const { Op } = require('sequelize');
const { v4: uuidv4 } = require('uuid');

// Initialize AI services with FIXED imports
let openAIClient = null;
let mealPlanGenerator = null;
let ragService = null;

try {
  openAIClient = require('../services/ai/openAIClient');
  console.log('✅ OpenAI client loaded successfully');
  console.log('  - Type:', typeof openAIClient);
  console.log('  - Has chat?', !!openAIClient?.chat);
} catch (error) {
  console.log('⚠️ OpenAI client not available:', error.message);
  openAIClient = null;
}

try {
  mealPlanGenerator = require('../services/ai/mealPlanGenerator');
  console.log('✅ Meal plan generator loaded successfully');
  console.log('  - Has sequentialMealPlanGeneration?', !!mealPlanGenerator?.sequentialMealPlanGeneration);
} catch (error) {
  console.log('⚠️ Meal plan generator not available:', error.message);
  mealPlanGenerator = null;
}

try {
  ragService = require('../services/ai/ragService');
  console.log('✅ RAG service loaded successfully');
} catch (error) {
  console.log('⚠️ RAG service not available:', error.message);
  ragService = null;
}

/**
 * Get dietary preferences
 */
exports.getPreferences = async (req, res) => {
  try {
    const preferences = await DietaryPreferences.findOne({
      where: { user_id: req.user.id }
    });
    
    if (!preferences) {
      return res.json({
        dietary_restrictions: [],
        allergies: [],
        disliked_ingredients: [],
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

/**
 * Create or update preferences
 */
exports.createOrUpdatePreferences = async (req, res) => {
  try {
    console.log('Received preferences data:', req.body);
    
    let preferences = await DietaryPreferences.findOne({
      where: { user_id: req.user.id }
    });
    
    const cleanData = {
      dietary_restrictions: Array.isArray(req.body.dietary_restrictions) 
        ? req.body.dietary_restrictions.filter(item => item && item.trim())
        : [],
      allergies: Array.isArray(req.body.allergies) 
        ? req.body.allergies.filter(item => item && item.trim())
        : [],
      cuisine_preferences: Array.isArray(req.body.cuisine_preferences) 
        ? req.body.cuisine_preferences.filter(item => item && item.trim())
        : [],
      disliked_ingredients: Array.isArray(req.body.disliked_ingredients)
        ? req.body.disliked_ingredients.filter(item => item && item.trim())
        : (typeof req.body.disliked_ingredients === 'string' && req.body.disliked_ingredients 
            ? req.body.disliked_ingredients.split(',').map(s => s.trim()).filter(s => s)
            : []),
      calorie_target: parseInt(req.body.calorie_target) || 2000,
      protein_target: parseFloat(req.body.protein_target) || 100,
      carbs_target: parseFloat(req.body.carbs_target) || 250,
      fats_target: parseFloat(req.body.fats_target) || 70,
      meals_per_day: parseInt(req.body.meals_per_day) || 3,
      snacks_per_day: parseInt(req.body.snacks_per_day) || 0
    };
    
    if (preferences) {
      await preferences.update(cleanData);
    } else {
      preferences = await DietaryPreferences.create({
        user_id: req.user.id,
        ...cleanData
      });
    }
    
    res.json(preferences);
  } catch (err) {
    console.error('Error saving preferences:', err);
    res.status(500).json({ 
      error: 'Failed to save preferences',
      details: err.message
    });
  }
};

/**
 * Generate meal plan - FIXED with proper versioning
 */
exports.generateMealPlan = async (req, res) => {
  try {
    const { 
      duration = 'weekly', 
      start_date = new Date().toISOString(),
      use_ai = false
    } = req.body;

    console.log('🍽️ Generating meal plan:', { 
      duration, 
      start_date, 
      use_ai,
      openAIClient_available: !!openAIClient,
      mealPlanGenerator_available: !!mealPlanGenerator
    });

    const [preferences, healthProfile] = await Promise.all([
      DietaryPreferences.findOne({ where: { user_id: req.user.id } }),
      HealthProfile.findOne({ where: { user_id: req.user.id } })
    ]);

    if (!preferences) {
      return res.status(400).json({ 
        error: 'Please set up your dietary preferences first' 
      });
    }

    console.log('User dietary restrictions:', preferences.dietary_restrictions);

    // FIXED: Check for existing active plan to version it
    const existingPlan = await MealPlan.findOne({
      where: { 
        user_id: req.user.id, 
        is_active: true 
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

    const isUpdatingExistingPlan = !!existingPlan;
    let currentVersion = 1;
    
    if (existingPlan) {
      currentVersion = existingPlan.version || 1;
      
      // FIXED: Only create version if there are meals to save
      if (existingPlan.meals && existingPlan.meals.length > 0) {
        await createMealPlanVersion(
          existingPlan, 
          `Version ${currentVersion} - saved before regeneration`
        );
        console.log(`📦 Saved version ${currentVersion} before regenerating`);
      } else {
        console.log(`⚠️ Skipping version save - no meals in existing plan`);
      }
    }

    // FIXED: Check if AI is requested AND available, then use proper AI generation
    if (use_ai) {
      if (!openAIClient || !mealPlanGenerator) {
        console.log('⚠️ AI requested but not available, using standard generation');
        console.log('  - openAIClient:', !!openAIClient);
        console.log('  - mealPlanGenerator:', !!mealPlanGenerator);
      } else {
        try {
          console.log('🤖 Starting AI meal plan generation...');
          
          const startDate = new Date(start_date);
          startDate.setHours(0, 0, 0, 0);
          const days = duration === 'daily' ? 1 : 7;
          const endDate = new Date(startDate);
          endDate.setDate(endDate.getDate() + days - 1);
          
          const mealStructure = {
            meals_per_day: preferences.meals_per_day || 3,
            snacks_per_day: preferences.snacks_per_day || 0,
            total_meals: (preferences.meals_per_day || 3) + (preferences.snacks_per_day || 0)
          };
          
          console.log('📊 Calling sequentialMealPlanGeneration with structure:', mealStructure);
          
          const generationResult = await mealPlanGenerator.sequentialMealPlanGeneration({
            user_id: req.user.id,
            preferences,
            healthProfile,
            duration,
            start_date: startDate,
            end_date: endDate,
            total_days: days,
            meal_structure: mealStructure
          });
          
          console.log('✅ Sequential generation completed');
          console.log('📊 Generated meals count:', generationResult.meals.length);
          
          const expectedMealsPerDay = mealStructure.total_meals;
          const actualMealsGenerated = generationResult.meals.reduce((sum, day) => sum + day.meals.length, 0);
          
          if (actualMealsGenerated < expectedMealsPerDay * days) {
            console.log(`⚠️ Warning: Expected ${expectedMealsPerDay * days} meals, got ${actualMealsGenerated}`);
            throw new Error('Insufficient meals generated by AI');
          }
          
          let mealPlan;
          
          // FIXED: Update existing plan or create new one with proper versioning
          if (isUpdatingExistingPlan) {
            await existingPlan.update({
              name: `AI-Generated ${duration === 'daily' ? 'Daily' : 'Weekly'} Plan - ${startDate.toLocaleDateString()}`,
              duration,
              start_date: startDate,
              end_date: endDate,
              version: currentVersion + 1,
              meal_structure: mealStructure,
              generation_prompts: generationResult.prompts_used,
              nutritional_summary: {
                average_calories: preferences.calorie_target || 2000,
                average_protein: preferences.protein_target || 100,
                average_carbs: preferences.carbs_target || 250,
                average_fats: preferences.fats_target || 70
              }
            });
            
            mealPlan = existingPlan;
            
            await Meal.destroy({
              where: { meal_plan_id: mealPlan.id }
            });
            
            console.log(`♻️ Updated existing meal plan to version ${currentVersion + 1}`);
          } else {
            await MealPlan.update(
              { is_active: false },
              { where: { user_id: req.user.id, is_active: true } }
            );
            
            mealPlan = await MealPlan.create({
              user_id: req.user.id,
              name: `AI-Generated ${duration === 'daily' ? 'Daily' : 'Weekly'} Plan - ${startDate.toLocaleDateString()}`,
              duration,
              start_date: startDate,
              end_date: endDate,
              version: 1,
              is_active: true,
              meal_structure: mealStructure,
              generation_prompts: generationResult.prompts_used,
              nutritional_summary: {
                average_calories: preferences.calorie_target || 2000,
                average_protein: preferences.protein_target || 100,
                average_carbs: preferences.carbs_target || 250,
                average_fats: preferences.fats_target || 70
              }
            });
            
            console.log('💾 Created new meal plan:', mealPlan.id);
          }
          
          const createdMeals = [];
          for (const dayData of generationResult.meals) {
            for (const mealData of dayData.meals) {
              const meal = await Meal.create({
                meal_plan_id: mealPlan.id,
                recipe_id: mealData.recipe_id,
                meal_type: mealData.meal_type,
                scheduled_time: mealData.scheduled_time,
                day_of_week: new Date(mealData.scheduled_time).getDay(),
                position: mealData.position,
                nutritional_info: mealData.nutritional_info,
                is_completed: false
              });
              createdMeals.push(meal);
            }
          }
          
          console.log(`✅ Created ${createdMeals.length} meals`);
          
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
          
          // FIXED: Only create version if meals were generated
          if (createdMeals.length > 0) {
            await createMealPlanVersion(
              completeMealPlan, 
              `AI-generated ${duration} plan - Version ${mealPlan.version}`
            );
          }
          
          console.log('🎉 AI Meal Plan Generation Complete!');
          
          return res.json({
            success: true,
            mealPlan: completeMealPlan,
            mealsGenerated: createdMeals.length,
            method: 'ai',
            version: mealPlan.version,
            ai_metadata: {
              model: "gpt-3.5-turbo",
              sequential_steps: generationResult.prompts_used.length,
              generation_method: 'sequential_prompting'
            }
          });
          
        } catch (aiError) {
          console.error('⚠️ AI generation failed:', aiError.message);
          console.log('Falling back to standard generation...');
        }
      }
    }
    
    // Standard generation (non-AI) - FIXED with versioning
    const startDate = new Date(start_date);
    startDate.setHours(0, 0, 0, 0);
    
    const days = duration === 'daily' ? 1 : 7;
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + days - 1);

    let mealPlan;
    
    if (isUpdatingExistingPlan) {
      await existingPlan.update({
        name: `${duration === 'daily' ? 'Daily' : 'Weekly'} Plan - ${startDate.toLocaleDateString()}`,
        duration,
        start_date: startDate,
        end_date: endDate,
        version: currentVersion + 1,
        meal_structure: {
          meals_per_day: preferences.meals_per_day,
          snacks_per_day: preferences.snacks_per_day
        },
        nutritional_summary: {
          average_calories: preferences.calorie_target,
          average_protein: preferences.protein_target,
          average_carbs: preferences.carbs_target,
          average_fats: preferences.fats_target
        }
      });
      
      mealPlan = existingPlan;
      
      await Meal.destroy({
        where: { meal_plan_id: mealPlan.id }
      });
      
      console.log(`♻️ Updated existing meal plan to version ${currentVersion + 1}`);
    } else {
      await MealPlan.update(
        { is_active: false },
        { where: { user_id: req.user.id, is_active: true } }
      );

      mealPlan = await MealPlan.create({
        user_id: req.user.id,
        name: `${duration === 'daily' ? 'Daily' : 'Weekly'} Plan - ${startDate.toLocaleDateString()}`,
        duration,
        start_date: startDate,
        end_date: endDate,
        version: 1,
        meal_structure: {
          meals_per_day: preferences.meals_per_day,
          snacks_per_day: preferences.snacks_per_day
        },
        nutritional_summary: {
          average_calories: preferences.calorie_target,
          average_protein: preferences.protein_target,
          average_carbs: preferences.carbs_target,
          average_fats: preferences.fats_target
        },
        is_active: true
      });
      
      console.log('💾 Created new meal plan:', mealPlan.id);
    }

    const generatedMeals = [];
    const usedRecipeIds = new Set();
    
    for (let day = 0; day < days; day++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(currentDate.getDate() + day);
      
      const mealDistribution = getMealDistribution(preferences.meals_per_day);
      
      for (const { type: mealType, time: mealHour } of mealDistribution) {
        const mealTime = new Date(currentDate);
        mealTime.setHours(mealHour, 0, 0, 0);
        
        const recipe = await findRecipeForMealType(
          mealType, 
          preferences, 
          usedRecipeIds,
          healthProfile
        );
        
        if (recipe) {
          console.log(`  ✓ ${mealType}: ${recipe.title}`);
          const meal = await Meal.create({
            meal_plan_id: mealPlan.id,
            recipe_id: recipe.id,
            meal_type: mealType,
            scheduled_time: mealTime,
            day_of_week: mealTime.getDay(),
            position: generatedMeals.length,
            nutritional_info: parseNutritionalInfo(recipe.nutritional_info),
            is_completed: false
          });
          
          generatedMeals.push(meal);
          usedRecipeIds.add(recipe.id);
        }
      }
      
      const snackTimes = [10, 15, 20];
      for (let s = 0; s < preferences.snacks_per_day && s < 3; s++) {
        const snackTime = new Date(currentDate);
        snackTime.setHours(snackTimes[s], 0, 0, 0);
        
        const snackRecipe = await findRecipeForMealType(
          'snack', 
          preferences, 
          usedRecipeIds,
          healthProfile
        );
        
        if (snackRecipe) {
          const snack = await Meal.create({
            meal_plan_id: mealPlan.id,
            recipe_id: snackRecipe.id,
            meal_type: 'snack',
            scheduled_time: snackTime,
            day_of_week: snackTime.getDay(),
            position: generatedMeals.length,
            nutritional_info: parseNutritionalInfo(snackRecipe.nutritional_info),
            is_completed: false
          });
          
          generatedMeals.push(snack);
          usedRecipeIds.add(snackRecipe.id);
        }
      }
    }

    console.log(`✅ Generated ${generatedMeals.length} meals`);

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

    // FIXED: Only create version if meals were actually generated
    if (generatedMeals.length > 0) {
      await createMealPlanVersion(
        completeMealPlan, 
        `Standard ${duration} plan - Version ${mealPlan.version}`
      );
    } else {
      console.log('⚠️ No meals generated, skipping version creation');
    }

    res.json({
      success: true,
      mealPlan: completeMealPlan,
      mealsGenerated: generatedMeals.length,
      method: 'standard',
      version: mealPlan.version,
      warning: generatedMeals.length === 0 ? 'No recipes found matching your dietary restrictions. Please adjust your preferences or add recipes to the database.' : null
    });

  } catch (err) {
    console.error('Error generating meal plan:', err);
    console.error('Stack:', err.stack);
    res.status(500).json({ 
      error: 'Failed to generate meal plan',
      details: err.message
    });
  }
};

/**
 * Get meal plans
 */
exports.getMealPlans = async (req, res) => {
  try {
    const { active_only } = req.query;
    
    const where = { user_id: req.user.id };
    if (active_only === 'true') {
      where.is_active = true;
    }

    const mealPlans = await MealPlan.findAll({
      where,
      order: [['updatedAt', 'DESC']],  // FIXED: Changed from createdAt to updatedAt
      include: [{
        model: Meal,
        as: 'meals',
        include: [{ 
          model: Recipe, 
          as: 'recipe'
        }]
      }]
    });
    
    res.json(mealPlans);
  } catch (err) {
    console.error('Error fetching meal plans:', err);
    res.status(500).json({ error: 'Failed to fetch meal plans' });
  }
};

/**
 * Get meal plan versions
 */
exports.getPlanVersions = async (req, res) => {
  try {
    const { id } = req.params;
    
    const mealPlan = await MealPlan.findOne({
      where: { 
        id,
        user_id: req.user.id 
      }
    });
    
    if (!mealPlan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }
    
    const versions = await MealPlanVersion.findAll({
      where: { meal_plan_id: id },
      order: [['version', 'DESC']]
    });
    
    res.json(versions);
  } catch (err) {
    console.error('Error fetching versions:', err);
    res.status(500).json({ error: 'Failed to fetch versions' });
  }
};

/**
 * Restore meal plan version - FULLY FIXED (no duplicate version errors)
 */
exports.restoreMealPlanVersion = async (req, res) => {
  let transaction;
  
  try {
    const { planId, versionId } = req.params;
    
    transaction = await sequelize.transaction();
    
    const mealPlan = await MealPlan.findOne({
      where: { 
        id: planId,
        user_id: req.user.id 
      },
      transaction
    });
    
    if (!mealPlan) {
      await transaction.rollback();
      return res.status(404).json({ error: 'Meal plan not found' });
    }
    
    const version = await MealPlanVersion.findByPk(versionId, { transaction });
    
    if (!version || version.meal_plan_id !== planId) {
      await transaction.rollback();
      return res.status(404).json({ error: 'Version not found' });
    }
    
    // FIXED: Get the NEXT available version number to avoid duplicates
    const highestVersion = await MealPlanVersion.findOne({
      where: { meal_plan_id: planId },
      order: [['version', 'DESC']],
      transaction
    });
    
    const nextVersionNumber = highestVersion ? highestVersion.version + 1 : 1;
    
    // Save current state with NEXT version number before restoring
    const currentMeals = await Meal.findAll({
      where: { meal_plan_id: planId },
      include: [{ model: Recipe, as: 'recipe' }],
      transaction
    });
    
    await MealPlanVersion.create({
      meal_plan_id: planId,
      version: nextVersionNumber, // FIXED: Use next available version
      data: {
        name: mealPlan.name,
        duration: mealPlan.duration,
        start_date: mealPlan.start_date,
        end_date: mealPlan.end_date,
        meal_structure: mealPlan.meal_structure,
        nutritional_summary: mealPlan.nutritional_summary,
        meals: currentMeals.map(m => m.toJSON())
      },
      description: `Auto-saved before restoring to version ${version.version}`,
      created_at: new Date()
    }, { transaction });
    
    // Delete current meals
    await Meal.destroy({
      where: { meal_plan_id: planId },
      transaction
    });
    
    const versionData = version.data;
    
    // Restore meals from version
    if (versionData.meals && Array.isArray(versionData.meals)) {
      for (const mealData of versionData.meals) {
        await Meal.create({
          meal_plan_id: planId,
          recipe_id: mealData.recipe_id,
          meal_type: mealData.meal_type,
          scheduled_time: mealData.scheduled_time,
          day_of_week: mealData.day_of_week,
          position: mealData.position,
          nutritional_info: mealData.nutritional_info,
          custom_meal: mealData.custom_meal,
          is_completed: false
        }, { transaction });
      }
    }
    
    // FIXED: Don't increment version again - we already saved with nextVersionNumber
    await mealPlan.update({
      name: versionData.name || mealPlan.name,
      meal_structure: versionData.meal_structure || mealPlan.meal_structure,
      nutritional_summary: versionData.nutritional_summary || mealPlan.nutritional_summary
      // Removed version increment to prevent conflicts
    }, { transaction });
    
    await transaction.commit();
    
    const updatedPlan = await MealPlan.findByPk(planId, {
      include: [{
        model: Meal,
        as: 'meals',
        include: [{
          model: Recipe,
          as: 'recipe'
        }]
      }]
    });
    
    res.json({
      success: true,
      mealPlan: updatedPlan,
      message: `Restored to version ${version.version}`
    });
    
  } catch (err) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error('Error rolling back transaction:', rollbackError);
      }
    }
    console.error('Error restoring version:', err);
    res.status(500).json({ 
      error: 'Failed to restore version',
      details: err.message 
    });
  }
};

/**
 * Swap meals
 */
exports.swapMeals = async (req, res) => {
  let transaction;
  
  try {
    const { meal1_id, meal2_id } = req.body;
    
    transaction = await sequelize.transaction();
    
    const [meal1, meal2] = await Promise.all([
      Meal.findByPk(meal1_id, { transaction }),
      Meal.findByPk(meal2_id, { transaction })
    ]);
    
    if (!meal1 || !meal2) {
      if (transaction) await transaction.rollback();
      return res.status(404).json({ error: 'One or both meals not found' });
    }
    
    const [plan1, plan2] = await Promise.all([
      MealPlan.findByPk(meal1.meal_plan_id, { transaction }),
      MealPlan.findByPk(meal2.meal_plan_id, { transaction })
    ]);
    
    if (!plan1 || !plan2) {
      if (transaction) await transaction.rollback();
      return res.status(404).json({ error: 'Meal plan not found' });
    }
    
    if (plan1.user_id !== req.user.id || plan2.user_id !== req.user.id) {
      if (transaction) await transaction.rollback();
      return res.status(403).json({ error: 'Unauthorized' });
    }
    
    if (plan1.id === plan2.id) {
      await createMealPlanVersion(plan1, 'Before meal swap', transaction);
    }
    
    const temp = {
      recipe_id: meal1.recipe_id,
      nutritional_info: meal1.nutritional_info,
      custom_meal: meal1.custom_meal
    };
    
    await meal1.update({
      recipe_id: meal2.recipe_id,
      nutritional_info: meal2.nutritional_info,
      custom_meal: meal2.custom_meal
    }, { transaction });
    
    await meal2.update({
      recipe_id: temp.recipe_id,
      nutritional_info: temp.nutritional_info,
      custom_meal: temp.custom_meal
    }, { transaction });
    
    await transaction.commit();
    
    const updatedPlan = await MealPlan.findByPk(plan1.id, {
      include: [{
        model: Meal,
        as: 'meals',
        include: [{
          model: Recipe,
          as: 'recipe'
        }]
      }]
    });
    
    res.json({ 
      success: true, 
      message: 'Meals swapped successfully',
      mealPlan: updatedPlan
    });
    
  } catch (err) {
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error('Rollback error:', rollbackError);
      }
    }
    console.error('Error swapping meals:', err);
    res.status(500).json({ 
      error: 'Failed to swap meals',
      details: err.message 
    });
  }
};

/**
 * Add custom meal - FIXED to return complete meal plan and validate dates
 */
exports.addCustomMeal = async (req, res) => {
  try {
    const { 
      meal_plan_id,
      custom_meal_data,
      meal_type,
      scheduled_time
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
    
    // FIXED: Validate that scheduled_time is within meal plan date range
    const scheduledDate = new Date(scheduled_time);
    const planStartDate = new Date(mealPlan.start_date);
    const planEndDate = new Date(mealPlan.end_date);
    
    // Normalize dates to compare just the date part (ignore time)
    scheduledDate.setHours(0, 0, 0, 0);
    planStartDate.setHours(0, 0, 0, 0);
    planEndDate.setHours(0, 0, 0, 0);
    
    if (scheduledDate < planStartDate || scheduledDate > planEndDate) {
      return res.status(400).json({ 
        error: 'Custom meal date is outside meal plan range',
        details: {
          scheduled_date: scheduledDate.toISOString().split('T')[0],
          plan_start: planStartDate.toISOString().split('T')[0],
          plan_end: planEndDate.toISOString().split('T')[0],
          plan_duration: mealPlan.duration,
          suggestion: mealPlan.duration === 'daily' 
            ? 'Please regenerate a weekly meal plan or schedule the meal for today.'
            : 'Please schedule the meal within the current meal plan dates.'
        }
      });
    }
    
    await createMealPlanVersion(mealPlan, 'Before adding custom meal');
    
    const meal = await Meal.create({
      meal_plan_id,
      recipe_id: null,
      custom_meal: custom_meal_data,
      meal_type,
      scheduled_time: new Date(scheduled_time),
      day_of_week: new Date(scheduled_time).getDay(),
      position: 999,
      nutritional_info: custom_meal_data.nutritional_info || {
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0
      },
      is_completed: false
    });
    
    // FIXED: Return the complete updated meal plan like swapMeals does
    const updatedMealPlan = await MealPlan.findByPk(meal_plan_id, {
      include: [{
        model: Meal,
        as: 'meals',
        include: [{
          model: Recipe,
          as: 'recipe'
        }]
      }]
    });
    
    res.json({ 
      success: true, 
      meal,
      mealPlan: updatedMealPlan  // FIXED: Return complete plan
    });
    
  } catch (err) {
    console.error('Error adding custom meal:', err);
    res.status(500).json({ error: 'Failed to add custom meal' });
  }
};

/**
 * Search recipes
 */
exports.searchRecipes = async (req, res) => {
  try {
    const { query, meal_type, dietary_tags, max_calories, limit = 20 } = req.query;
    const where = {};
    
    if (query) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${query}%` } },
        { cuisine: { [Op.iLike]: `%${query}%` } },
        { summary: { [Op.iLike]: `%${query}%` } }
      ];
    }
    
    if (meal_type) {
      where.meal = meal_type;
    }
    
    if (dietary_tags) {
      const tags = Array.isArray(dietary_tags) ? dietary_tags : dietary_tags.split(',');
      where.dietary_tags = { [Op.contains]: tags };
    }
    
    if (max_calories) {
      where[sequelize.literal(`(nutritional_info->>'calories')::int`)] = {
        [Op.lte]: parseInt(max_calories)
      };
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

/**
 * Get recipe by ID
 */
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

/**
 * Substitute ingredients
 */
exports.substituteIngredients = async (req, res) => {
  try {
    const { recipe_id, ingredient_name, dietary_restrictions, allergies } = req.body;
    
    const recipe = await Recipe.findByPk(recipe_id);
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    
    if (ragService) {
      try {
        const substitutes = await ragService.findIngredientSubstitutes(
          ingredient_name,
          dietary_restrictions || [],
          allergies || []
        );
        
        if (substitutes && substitutes.length > 0) {
          return res.json({ 
            substitutes,
            method: 'rag_based'
          });
        }
      } catch (error) {
        console.log('RAG service failed, using fallback');
      }
    }
    
    const commonSubs = {
      'butter': [
        { name: 'coconut oil', ratio: '1:1', notes: 'Use for baking and cooking' },
        { name: 'olive oil', ratio: '3/4:1', notes: 'Best for savory dishes' }
      ],
      'milk': [
        { name: 'almond milk', ratio: '1:1', notes: 'Lower calorie option' },
        { name: 'oat milk', ratio: '1:1', notes: 'Creamier texture' }
      ],
      'eggs': [
        { name: 'flax eggs', ratio: '1:1', notes: '1 tbsp ground flax + 3 tbsp water per egg' },
        { name: 'applesauce', ratio: '1/4 cup:1 egg', notes: 'For baking' }
      ],
      'flour': [
        { name: 'almond flour', ratio: '1:1', notes: 'Gluten-free, adds moisture' },
        { name: 'coconut flour', ratio: '1/4:1', notes: 'Very absorbent' }
      ],
      'sugar': [
        { name: 'honey', ratio: '3/4:1', notes: 'Natural sweetener' },
        { name: 'stevia', ratio: '1 tsp:1 cup', notes: 'Zero calorie' }
      ]
    };
    
    const lowerIngredient = ingredient_name.toLowerCase().trim();
    let substitutes = [];
    
    for (const [key, subs] of Object.entries(commonSubs)) {
      if (lowerIngredient.includes(key) || key.includes(lowerIngredient)) {
        substitutes = subs;
        break;
      }
    }
    
    if (substitutes.length === 0) {
      substitutes = [{
        name: 'No specific substitute found',
        ratio: 'varies',
        notes: `Try searching online for "${ingredient_name} substitute"`
      }];
    }
    
    res.json({ 
      substitutes,
      method: 'fallback',
      ingredient_searched: ingredient_name
    });
    
  } catch (err) {
    console.error('Error finding substitutes:', err);
    res.status(500).json({ error: 'Failed to find substitutes' });
  }
};

/**
 * Adjust portions
 */
exports.adjustPortions = async (req, res) => {
  try {
    const { recipe_id, new_servings } = req.body;
    
    const recipe = await Recipe.findByPk(recipe_id);
    if (!recipe) {
      return res.status(404).json({ error: 'Recipe not found' });
    }
    
    const original_servings = recipe.servings;
    const ratio = new_servings / original_servings;
    
    const adjustedIngredients = recipe.ingredients.map(ing => ({
      ...ing,
      quantity: Math.round(ing.quantity * ratio * 10) / 10
    }));
    
    const adjustedNutrition = {
      calories: Math.round(recipe.nutritional_info.calories * ratio),
      protein: Math.round(recipe.nutritional_info.protein * ratio),
      carbs: Math.round(recipe.nutritional_info.carbs * ratio),
      fats: Math.round(recipe.nutritional_info.fats * ratio)
    };
    
    res.json({
      original_servings,
      new_servings,
      ratio,
      adjusted_ingredients: adjustedIngredients,
      adjusted_nutrition: adjustedNutrition,
      adjusted_time: recipe.time
    });
    
  } catch (err) {
    console.error('Error adjusting portions:', err);
    res.status(500).json({ error: 'Failed to adjust portions' });
  }
};

/**
 * Update meal
 */
exports.updateMeal = async (req, res) => {
  try {
    const meal = await Meal.findByPk(req.params.id);
    
    if (!meal) {
      return res.status(404).json({ error: 'Meal not found' });
    }
    
    await meal.update(req.body);
    
    const updatedMeal = await Meal.findByPk(meal.id, {
      include: [{ model: Recipe, as: 'recipe' }]
    });
    
    res.json(updatedMeal);
  } catch (err) {
    console.error('Error updating meal:', err);
    res.status(500).json({ error: 'Failed to update meal' });
  }
};

/**
 * Generate alternatives
 */
exports.generateAlternatives = async (req, res) => {
  try {
    const meal = await Meal.findByPk(req.params.id);
    
    if (!meal) {
      return res.status(404).json({ error: 'Meal not found' });
    }
    
    const mealPlan = await MealPlan.findByPk(meal.meal_plan_id);
    const preferences = await DietaryPreferences.findOne({
      where: { user_id: mealPlan.user_id }
    });
    
    const whereClause = {
      meal: meal.meal_type,
      id: { [Op.ne]: meal.recipe_id }
    };
    
    let alternatives;
    
    if (preferences?.dietary_restrictions?.length > 0) {
      const orConditions = preferences.dietary_restrictions.map(tag => ({
        dietary_tags: { [Op.contains]: [tag] }
      }));
      
      alternatives = await Recipe.findAll({
        where: {
          ...whereClause,
          [Op.or]: orConditions
        },
        limit: 5,
        order: [['rating', 'DESC']]
      });
    }
    
    if (!alternatives || alternatives.length === 0) {
      alternatives = await Recipe.findAll({
        where: whereClause,
        limit: 5,
        order: [['rating', 'DESC']]
      });
    }
    
    res.json({ alternatives });
  } catch (err) {
    console.error('Error generating alternatives:', err);
    res.status(500).json({ error: 'Failed to generate alternatives' });
  }
};

/**
 * Regenerate meal
 */
exports.regenerateMeal = async (req, res) => {
  try {
    const meal = await Meal.findByPk(req.params.id);
    
    if (!meal) {
      return res.status(404).json({ error: 'Meal not found' });
    }
    
    const mealPlan = await MealPlan.findByPk(meal.meal_plan_id);
    const preferences = await DietaryPreferences.findOne({
      where: { user_id: mealPlan.user_id }
    });
    const healthProfile = await HealthProfile.findOne({
      where: { user_id: mealPlan.user_id }
    });
    
    const usedRecipeIds = new Set([meal.recipe_id]);
    const newRecipe = await findRecipeForMealType(
      meal.meal_type,
      preferences,
      usedRecipeIds,
      healthProfile
    );
    
    if (!newRecipe) {
      return res.status(404).json({ error: 'No alternative recipe found' });
    }
    
    await meal.update({
      recipe_id: newRecipe.id,
      nutritional_info: parseNutritionalInfo(newRecipe.nutritional_info)
    });
    
    const updatedMeal = await Meal.findByPk(meal.id, {
      include: [{ model: Recipe, as: 'recipe' }]
    });
    
    res.json({
      success: true,
      meal: updatedMeal
    });
  } catch (err) {
    console.error('Error regenerating meal:', err);
    res.status(500).json({ error: 'Failed to regenerate meal' });
  }
};

/**
 * Generate shopping list
 */
exports.generateShoppingList = async (req, res) => {
  try {
    const { meal_plan_id } = req.body;
    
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
          as: 'recipe'
        }]
      }]
    });

    if (!mealPlan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }

    const ingredientMap = new Map();
    
    for (const meal of mealPlan.meals || []) {
      let ingredients = [];
      
      if (meal.recipe?.ingredients) {
        try {
          ingredients = typeof meal.recipe.ingredients === 'string'
            ? JSON.parse(meal.recipe.ingredients)
            : meal.recipe.ingredients;
        } catch (e) {
          console.error('Parse error:', e);
        }
      }
      
      for (const ing of ingredients) {
        if (!ing.name) continue;
        
        const key = ing.name.toLowerCase();
        
        if (ingredientMap.has(key)) {
          const existing = ingredientMap.get(key);
          existing.quantity += parseFloat(ing.quantity) || 0;
        } else {
          ingredientMap.set(key, {
            name: ing.name,
            quantity: parseFloat(ing.quantity) || 0,
            unit: ing.unit || 'units',
            category: categorizeIngredient(ing.name),
            checked: false
          });
        }
      }
    }

    const items = Array.from(ingredientMap.values());
    const categorizedItems = {};
    
    for (const item of items) {
      if (!categorizedItems[item.category]) {
        categorizedItems[item.category] = [];
      }
      categorizedItems[item.category].push(item);
    }
    
    res.json({
      id: `temp-${Date.now()}`,
      meal_plan_id,
      name: `Shopping List - ${mealPlan.name}`,
      items,
      categorized_items: categorizedItems,
      total_items: items.length
    });
    
  } catch (err) {
    console.error('Error generating shopping list:', err);
    res.status(500).json({ error: 'Failed to generate shopping list' });
  }
};

/**
 * Get daily nutrition
 */
exports.getDailyNutrition = async (req, res) => {
  try {
    const { date } = req.params;
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);
    
    const mealPlans = await MealPlan.findAll({
      where: { 
        user_id: req.user.id,
        is_active: true
      },
      attributes: ['id']
    });

    if (!mealPlans.length) {
      return res.json({
        date: date,
        totals: { calories: 0, protein: 0, carbs: 0, fats: 0 },
        targets: {
          calories: 2000,
          protein: 100,
          carbs: 250,
          fats: 70
        },
        meals: [],
        adherence: { calories: 0, protein: 0, carbs: 0, fats: 0 }
      });
    }

    const meals = await Meal.findAll({
      where: {
        meal_plan_id: { 
          [Op.in]: mealPlans.map(mp => mp.id) 
        },
        scheduled_time: {
          [Op.gte]: targetDate,
          [Op.lt]: nextDay
        }
      },
      include: [{
        model: Recipe,
        as: 'recipe'
      }]
    });
    
    let totalNutrition = {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0
    };
    
    const mealBreakdown = [];
    
    for (const meal of meals) {
      let nutrition = parseNutritionalInfo(
        meal.nutritional_info || meal.recipe?.nutritional_info
      );
      
      if (nutrition) {
        totalNutrition.calories += nutrition.calories || 0;
        totalNutrition.protein += nutrition.protein || 0;
        totalNutrition.carbs += nutrition.carbs || 0;
        totalNutrition.fats += nutrition.fats || 0;
        
        mealBreakdown.push({
          meal_type: meal.meal_type,
          recipe_name: meal.recipe?.title || 'Custom meal',
          nutrition,
          scheduled_time: meal.scheduled_time
        });
      }
    }
    
    const preferences = await DietaryPreferences.findOne({
      where: { user_id: req.user.id }
    });
    
    const targets = {
      calories: preferences?.calorie_target || 2000,
      protein: preferences?.protein_target || 100,
      carbs: preferences?.carbs_target || 250,
      fats: preferences?.fats_target || 70
    };
    
    res.json({
      date: date,
      totals: totalNutrition,
      targets,
      meals: mealBreakdown,
      adherence: {
        calories: targets.calories > 0 ? Math.round((totalNutrition.calories / targets.calories) * 100) : 0,
        protein: targets.protein > 0 ? Math.round((totalNutrition.protein / targets.protein) * 100) : 0,
        carbs: targets.carbs > 0 ? Math.round((totalNutrition.carbs / targets.carbs) * 100) : 0,
        fats: targets.fats > 0 ? Math.round((totalNutrition.fats / targets.fats) * 100) : 0
      }
    });
  } catch (err) {
    console.error('Error fetching daily nutrition:', err);
    res.status(500).json({ error: 'Failed to fetch nutrition data' });
  }
};

/**
 * Generate nutritional insights
 */
exports.generateNutritionalInsights = async (req, res) => {
  try {
    const { date_range = 7 } = req.query;
    
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - date_range);
    
    const mealPlans = await MealPlan.findAll({
      where: {
        user_id: req.user.id,
        start_date: {
          [Op.between]: [startDate, endDate]
        }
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
    
    let totalNutrition = {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0,
      meal_count: 0
    };
    
    mealPlans.forEach(plan => {
      plan.meals.forEach(meal => {
        const nutrition = parseNutritionalInfo(meal.nutritional_info || meal.recipe?.nutritional_info);
        if (nutrition) {
          totalNutrition.calories += nutrition.calories || 0;
          totalNutrition.protein += nutrition.protein || 0;
          totalNutrition.carbs += nutrition.carbs || 0;
          totalNutrition.fats += nutrition.fats || 0;
          totalNutrition.meal_count++;
        }
      });
    });
    
    res.json({
      date_range,
      nutritional_summary: totalNutrition,
      daily_averages: totalNutrition.meal_count > 0 ? {
        calories: Math.round(totalNutrition.calories / date_range),
        protein: Math.round(totalNutrition.protein / date_range),
        carbs: Math.round(totalNutrition.carbs / date_range),
        fats: Math.round(totalNutrition.fats / date_range)
      } : null
    });
  } catch (err) {
    console.error('Error generating insights:', err);
    res.status(500).json({ error: 'Failed to generate insights' });
  }
};

/**
 * Generate custom recipe using AI - FIXED with more variety
 */
exports.generateCustomRecipe = async (req, res) => {
  try {
    const { preferences, meal_type, cuisine, dietary_restrictions } = req.body;
    
    if (!openAIClient) {
      return res.status(503).json({ 
        error: 'AI service not configured. Please set OPENAI_API_KEY in environment.' 
      });
    }
    
    const recipeData = await exports.generateCustomRecipeInternal({
      meal_type,
      cuisine,
      dietary_restrictions,
      preferences
    });
    
    if (!recipeData) {
      return res.status(500).json({ error: 'Failed to generate recipe' });
    }
    
    const recipe = await Recipe.create({
      ...recipeData,
      id: uuidv4(),
      source: 'ai_generated',
      rating: 4.0,
      rating_count: 0
    });
    
    res.json({
      success: true,
      recipe,
      ai_metadata: {
        model: "gpt-3.5-turbo",
        generation_type: ragService ? 'rag_augmented' : 'direct'
      }
    });
    
  } catch (error) {
    console.error('Error generating AI recipe:', error);
    res.status(500).json({ 
      error: 'Failed to generate recipe',
      details: error.message 
    });
  }
};

/**
 * Internal function to generate recipe with AI - FIXED for variety and user preferences
 */
exports.generateCustomRecipeInternal = async ({ meal_type, cuisine, dietary_restrictions, preferences }) => {
  if (!openAIClient) {
    console.error('OpenAI client not available');
    return null;
  }
  
  try {
    // FIXED: Add variety through randomization
    const diverseCuisines = ['Italian', 'Mexican', 'Thai', 'Japanese', 'Indian', 'Greek', 'French', 'Korean', 'Vietnamese', 'Middle Eastern', 'Spanish', 'Moroccan'];
    const cookingMethods = ['grilled', 'roasted', 'steamed', 'sautéed', 'baked', 'stir-fried', 'braised', 'poached', 'pan-seared', 'sous vide'];
    const proteinTypes = ['chicken', 'fish', 'tofu', 'tempeh', 'beans', 'lentils', 'eggs', 'shrimp', 'salmon', 'turkey', 'chickpeas', 'seitan'];
    const vegetables = ['broccoli', 'spinach', 'bell peppers', 'tomatoes', 'eggplant', 'cauliflower', 'asparagus', 'mushrooms', 'bok choy', 'kale'];
    
    // FIXED: Priority order for cuisine selection:
    // 1. User's cuisine preferences (randomly select from their list)
    // 2. Explicitly requested cuisine parameter
    // 3. Fallback to diverse cuisines list
    let randomCuisine;
    if (preferences?.cuisine_preferences && preferences.cuisine_preferences.length > 0) {
      // Randomly select from user's preferred cuisines
      randomCuisine = preferences.cuisine_preferences[
        Math.floor(Math.random() * preferences.cuisine_preferences.length)
      ];
      console.log(`🍳 Selected cuisine from user preferences: ${randomCuisine}`);
    } else if (cuisine) {
      // Use explicitly requested cuisine
      randomCuisine = cuisine;
      console.log(`🍳 Using requested cuisine: ${randomCuisine}`);
    } else {
      // Fallback to diverse cuisines
      randomCuisine = diverseCuisines[Math.floor(Math.random() * diverseCuisines.length)];
      console.log(`🍳 Using random diverse cuisine: ${randomCuisine}`);
    }
    
    const randomMethod = cookingMethods[Math.floor(Math.random() * cookingMethods.length)];
    const randomProtein = proteinTypes[Math.floor(Math.random() * proteinTypes.length)];
    const randomVegetable = vegetables[Math.floor(Math.random() * vegetables.length)];
    
    // FIXED: Filter proteins based on dietary restrictions
    let filteredProteinTypes = [...proteinTypes];
    if (dietary_restrictions || preferences?.dietary_restrictions) {
      const restrictions = dietary_restrictions || preferences?.dietary_restrictions || [];
      
      if (restrictions.includes('vegan')) {
        filteredProteinTypes = ['tofu', 'tempeh', 'beans', 'lentils', 'chickpeas', 'seitan'];
      } else if (restrictions.includes('vegetarian')) {
        filteredProteinTypes = ['tofu', 'tempeh', 'beans', 'lentils', 'eggs', 'chickpeas', 'seitan'];
      } else if (restrictions.includes('pescatarian')) {
        filteredProteinTypes = ['fish', 'shrimp', 'salmon', 'tofu', 'tempeh', 'beans', 'lentils', 'eggs'];
      }
    }
    
    const finalProtein = filteredProteinTypes[Math.floor(Math.random() * filteredProteinTypes.length)];
    
    console.log(`🎲 Recipe generation params: ${randomCuisine} | ${randomMethod} | ${finalProtein} | ${randomVegetable}`);
    
    // Use RAG if available
    let fewShotExamples = [];
    if (ragService) {
      try {
        const retrievedRecipes = await ragService.retrieveRelevantRecipes(
          { meal_type, cuisine: randomCuisine },
          preferences || { dietary_restrictions },
          2
        );
        
        fewShotExamples = retrievedRecipes.map(r => ({
          title: r.recipe.title,
          cooking_method: 'varied'
        }));
      } catch (ragError) {
        console.log('RAG retrieval failed, continuing without examples');
      }
    }
    
    const systemPrompt = `You are an innovative chef who creates diverse, creative recipes from various cuisines. Avoid repetitive dishes. Each recipe should be unique with varied cooking methods, ingredients, and flavor profiles. NEVER create generic stir-fries unless specifically requested.

Return ONLY valid JSON matching this exact structure:
{
  "title": "Creative and specific dish name (NOT generic like 'X Stir-Fry')",
  "cuisine": "${randomCuisine}",
  "meal": "${meal_type}",
  "servings": 2,
  "ingredients": [{"name": "Ingredient", "quantity": "100", "unit": "grams"}],
  "summary": "Engaging 2-sentence description",
  "time": 30,
  "difficulty_level": "easy",
  "dietary_tags": ["tag1"],
  "nutritional_info": {"calories": 400, "protein": 25, "carbs": 40, "fats": 15},
  "preparation": ["Step 1 with details", "Step 2 with details"],
  "img": "/images/recipe.jpg"
}`;
    
    const userPrompt = `Create a unique and creative ${meal_type} recipe with these STRICT requirements:

- Cuisine: ${randomCuisine}
- Cooking method: ${randomMethod} (use this method, NOT stir-frying)
- Main protein/base: ${finalProtein}
- Feature vegetable: ${randomVegetable}
- Dietary restrictions: ${(dietary_restrictions || preferences?.dietary_restrictions || []).join(', ') || 'none'}
- Must be DIFFERENT from typical stir-fries or basic preparations
- Include 6-10 diverse ingredients
- Use interesting spices and flavor combinations specific to ${randomCuisine}
- Total calories: ${meal_type === 'snack' ? '150-250' : '300-500'}

CREATIVE GUIDELINES:
- Avoid generic dish names like "X Stir-Fry" or "Simple X"
- Use interesting cooking techniques specific to ${randomCuisine} cuisine
- Combine unexpected ingredients that complement each other
- Include fresh herbs and aromatic elements
- Make it restaurant-quality, not basic home cooking
${fewShotExamples.length > 0 ? `- Be different from: ${fewShotExamples.map(e => e.title).join(', ')}` : ''}

The recipe MUST use ${randomMethod} as the primary cooking method and feature ${randomVegetable}.`;
    
    const completion = await openAIClient.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.9,
      top_p: 0.95,
      max_tokens: 1500,
      response_format: { type: "json_object" }
    });
    
    const generatedRecipe = JSON.parse(completion.choices[0].message.content);
    return generatedRecipe;
    
  } catch (error) {
    console.error('Error in recipe generation:', error);
    return null;
  }
};


/**
 * Clear all version history for a meal plan
 */
exports.clearMealPlanVersions = async (req, res) => {
  try {
    const { planId } = req.params;
    
    // Verify the meal plan belongs to the user
    const mealPlan = await MealPlan.findOne({
      where: { 
        id: planId,
        user_id: req.user.id 
      }
    });
    
    if (!mealPlan) {
      return res.status(404).json({ error: 'Meal plan not found' });
    }
    
    // Delete all versions for this meal plan
    const deletedCount = await MealPlanVersion.destroy({
      where: { meal_plan_id: planId }
    });
    
    console.log(`🗑️ Cleared ${deletedCount} versions for meal plan ${planId}`);
    
    res.json({
      success: true,
      message: `Cleared ${deletedCount} version${deletedCount !== 1 ? 's' : ''}`,
      deletedCount
    });
    
  } catch (err) {
    console.error('Error clearing version history:', err);
    res.status(500).json({ 
      error: 'Failed to clear version history',
      details: err.message 
    });
  }
};

// ==================== HELPER FUNCTIONS ====================

async function createMealPlanVersion(mealPlan, description, transaction = null) {
  if (!MealPlanVersion) {
    console.log('MealPlanVersion model not available');
    return;
  }
  
  try {
    // FIXED: Always get the highest existing version to avoid duplicates
    const highestVersion = await MealPlanVersion.findOne({
      where: { meal_plan_id: mealPlan.id },
      order: [['version', 'DESC']],
      transaction
    });
    
    const nextVersion = highestVersion ? highestVersion.version + 1 : 1;
    
    const meals = await Meal.findAll({
      where: { meal_plan_id: mealPlan.id },
      include: [{ model: Recipe, as: 'recipe' }],
      transaction
    });
    
    const versionData = {
      name: mealPlan.name,
      duration: mealPlan.duration,
      start_date: mealPlan.start_date,
      end_date: mealPlan.end_date,
      meal_structure: mealPlan.meal_structure,
      nutritional_summary: mealPlan.nutritional_summary,
      meals: meals.map(m => ({
        recipe_id: m.recipe_id,
        meal_type: m.meal_type,
        scheduled_time: m.scheduled_time,
        day_of_week: m.day_of_week,
        position: m.position,
        nutritional_info: m.nutritional_info,
        custom_meal: m.custom_meal,
        is_completed: m.is_completed
      }))
    };
    
    await MealPlanVersion.create({
      meal_plan_id: mealPlan.id,
      version: nextVersion,
      data: versionData,
      description,
      created_at: new Date()
    }, { transaction });
    
    console.log(`✅ Created version ${nextVersion} for meal plan ${mealPlan.id}`);
    
  } catch (error) {
    console.error('Error creating meal plan version:', error);
    // Don't throw - versioning failure shouldn't break the main operation
  }
}

async function findRecipeForMealType(mealType, preferences, usedRecipeIds, healthProfile) {
  try {
    const where = {
      meal: mealType
    };
    
    if (usedRecipeIds && usedRecipeIds.size > 0) {
      where.id = { [Op.notIn]: Array.from(usedRecipeIds) };
    }
    
    const andConditions = [];
    
    if (preferences?.dietary_restrictions?.length > 0) {
      const dietaryConditions = [];
      
      preferences.dietary_restrictions.forEach(restriction => {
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
                (
                  dietary_tags @> '"pescatarian"'::jsonb
                  OR dietary_tags @> '"vegetarian"'::jsonb
                  OR dietary_tags @> '"vegan"'::jsonb
                  OR LOWER(title) LIKE '%fish%'
                  OR LOWER(title) LIKE '%salmon%'
                  OR LOWER(title) LIKE '%tuna%'
                  OR LOWER(title) LIKE '%shrimp%'
                  OR LOWER(title) LIKE '%crab%'
                  OR LOWER(title) LIKE '%lobster%'
                  OR LOWER(title) LIKE '%seafood%'
                )
                AND NOT (
                  LOWER(title) LIKE '%chicken%'
                  OR LOWER(title) LIKE '%beef%'
                  OR LOWER(title) LIKE '%pork%'
                  OR LOWER(title) LIKE '%bacon%'
                  OR LOWER(title) LIKE '%turkey%'
                  OR LOWER(title) LIKE '%lamb%'
                  OR LOWER(title) LIKE '%sausage%'
                  OR LOWER(title) LIKE '%ham%'
                  OR LOWER(title) LIKE '%steak%'
                  OR LOWER(title) LIKE '%ribs%'
                  OR LOWER(title) LIKE '%meatball%'
                  OR LOWER(title) LIKE '%pulled pork%'
                  OR LOWER(title) LIKE '%carnitas%'
                  OR LOWER(title) LIKE '%bbq%'
                  OR LOWER(title) LIKE '%buffalo%'
                  OR LOWER(title) LIKE '%philly%'
                )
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
    
    if (preferences?.allergies?.length > 0) {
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
      
      preferences.allergies.forEach(allergy => {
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
    
    let targetRecipes = [];
    
    if (preferences?.cuisine_preferences?.length > 0) {
      const cuisineRecipes = await Recipe.findAll({
        where: {
          ...where,
          cuisine: { [Op.in]: preferences.cuisine_preferences }
        },
        order: sequelize.random(),
        limit: 10
      });
      
      if (cuisineRecipes.length > 0) {
        targetRecipes = cuisineRecipes;
      }
    }
    
    if (targetRecipes.length === 0) {
      targetRecipes = await Recipe.findAll({
        where,
        order: sequelize.random(),
        limit: 20
      });
    }
    
    if (targetRecipes.length === 0) {
      console.log(`❌ No recipes found for ${mealType} with dietary restrictions: ${preferences?.dietary_restrictions}`);
      return null;
    }
    
    return targetRecipes.length > 0 ? selectBestRecipe(targetRecipes, preferences, healthProfile) : null;
    
  } catch (error) {
    console.error('Error finding recipe:', error);
    return null;
  }
}

function selectBestRecipe(recipes, preferences, healthProfile) {
  if (!recipes || recipes.length === 0) return null;
  if (recipes.length === 1) return recipes[0];
  
  const targetCalories = preferences?.calorie_target || 2000;
  const targetProtein = preferences?.protein_target || 100;
  const mealsPerDay = preferences?.meals_per_day || 3;
  const perMealCalories = targetCalories / mealsPerDay;
  const perMealProtein = targetProtein / mealsPerDay;
  
  let bestRecipe = recipes[0];
  let bestScore = -1;
  
  recipes.forEach(recipe => {
    const nutrition = parseNutritionalInfo(recipe.nutritional_info);
    if (!nutrition) return;
    
    const calorieScore = 100 - Math.abs(nutrition.calories - perMealCalories) / perMealCalories * 100;
    const proteinScore = 100 - Math.abs(nutrition.protein - perMealProtein) / perMealProtein * 100;
    
    const totalScore = (calorieScore + proteinScore) / 2;
    
    if (totalScore > bestScore) {
      bestScore = totalScore;
      bestRecipe = recipe;
    }
  });
  
  return bestRecipe;
}

function getMealDistribution(mealsPerDay) {
  const distributions = {
    2: [
      { type: 'breakfast', time: 9 },
      { type: 'dinner', time: 18 }
    ],
    3: [
      { type: 'breakfast', time: 8 },
      { type: 'lunch', time: 12 },
      { type: 'dinner', time: 18 }
    ],
    4: [
      { type: 'breakfast', time: 7 },
      { type: 'breakfast', time: 10 },
      { type: 'lunch', time: 14 },
      { type: 'dinner', time: 19 }
    ],
    5: [
      { type: 'breakfast', time: 7 },
      { type: 'breakfast', time: 10 },
      { type: 'lunch', time: 13 },
      { type: 'lunch', time: 16 },
      { type: 'dinner', time: 19 }
    ]
  };
  
  return distributions[mealsPerDay] || distributions[3];
}

function parseNutritionalInfo(info) {
  if (!info) return null;
  if (typeof info === 'string') {
    try {
      return JSON.parse(info);
    } catch {
      return null;
    }
  }
  return info;
}

function categorizeIngredient(name) {
  const lowerName = name.toLowerCase();
  
  if (/chicken|beef|pork|fish|salmon|tuna|turkey|lamb|shrimp|tofu|eggs?/.test(lowerName)) {
    return 'proteins';
  }
  if (/milk|cheese|yogurt|butter|cream/.test(lowerName)) {
    return 'dairy';
  }
  if (/apple|banana|orange|berry|fruit|lemon/.test(lowerName)) {
    return 'fruits';
  }
  if (/lettuce|tomato|onion|pepper|carrot|broccoli|spinach|vegetable/.test(lowerName)) {
    return 'vegetables';
  }
  if (/bread|pasta|rice|flour|cereal|oats|quinoa/.test(lowerName)) {
    return 'grains';
  }
  if (/oil|vinegar|salt|pepper|spice|sauce|sugar/.test(lowerName)) {
    return 'pantry';
  }
  if (/almond|walnut|cashew|peanut|nut/.test(lowerName)) {
    return 'nuts';
  }
  return 'other';
}

module.exports = exports;