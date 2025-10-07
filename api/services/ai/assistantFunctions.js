const db = require('../../models');
const { 
  MealPlan, 
  Meal, 
  Recipe, 
  DietaryPreferences,
} = require('../../models');
const { Op } = require('sequelize');

/**
 * Function Definitions for OpenAI Function Calling
 */
const FUNCTION_DEFINITIONS = [
  {
    name: 'get_health_metrics',
    description: 'Retrieves user health metrics including BMI, weight, wellness score, activity level, and goals',
    parameters: {
      type: 'object',
      properties: {
        metric_type: {
          type: 'string',
          enum: ['bmi', 'weight', 'wellness_score', 'activity_level', 'goals', 'all'],
          description: 'The specific metric to retrieve or "all" for complete profile'
        },
        time_period: {
          type: 'string',
          enum: ['current', 'week', 'month', 'all_time'],
          description: 'Time period for historical data (for weight and wellness score)'
        }
      },
      required: ['metric_type']
    }
  },
  {
    name: 'get_meal_plan',
    description: 'Retrieves user meal plan for specific date or date range',
    parameters: {
      type: 'object',
      properties: {
        date: {
          type: 'string',
          description: 'Specific date in YYYY-MM-DD format, or "today", "tomorrow"'
        },
        range: {
          type: 'string',
          enum: ['day', 'week', 'month'],
          description: 'Range of meal plan to retrieve'
        }
      },
      required: ['date']
    }
  },
  {
    name: 'get_recipe_details',
    description: 'Retrieves complete recipe information including ingredients and preparation steps',
    parameters: {
      type: 'object',
      properties: {
        recipe_id: {
          type: 'integer',
          description: 'ID of the recipe to retrieve'
        },
        meal_type: {
          type: 'string',
          description: 'Meal type (breakfast, lunch, dinner, snack) to find recipe from current meal plan'
        },
        date: {
          type: 'string',
          description: 'Date for the meal (YYYY-MM-DD or "today")'
        }
      }
    }
  },
  {
    name: 'get_nutrition_analysis',
    description: 'Analyzes nutritional intake for a specific time period and compares to targets',
    parameters: {
      type: 'object',
      properties: {
        nutrient: {
          type: 'string',
          enum: ['calories', 'protein', 'carbs', 'fat', 'fiber', 'all'],
          description: 'Specific nutrient to analyze or "all" for complete analysis'
        },
        time_period: {
          type: 'string',
          enum: ['today', 'week', 'month'],
          description: 'Time period for analysis'
        }
      },
      required: ['nutrient', 'time_period']
    }
  },
  {
    name: 'get_weight_history',
    description: 'Get weight history and trends over time to track progress',
    parameters: {
      type: 'object',
      properties: {
        time_period: {
          type: 'string',
          enum: ['week', 'month', '3months', 'year', 'all'],
          description: 'Time period to retrieve weight history for'
        },
        include_analysis: {
          type: 'boolean',
          description: 'Whether to include trend analysis (default: true)'
        }
      },
      required: ['time_period']
    }
  },
  {
    name: 'get_progress_summary',
    description: 'Retrieves progress toward health goals including weight trends and activity tracking',
    parameters: {
      type: 'object',
      properties: {
        goal_type: {
          type: 'string',
          enum: ['weight', 'activity', 'wellness', 'all'],
          description: 'Type of progress to retrieve'
        },
        time_period: {
          type: 'string',
          enum: ['week', 'month', 'quarter', 'all_time'],
          description: 'Time period for progress analysis'
        }
      },
      required: ['goal_type']
    }
  },
  {
    name: 'get_chart_data',
    description: 'Retrieves data for visualizing health trends (weight, wellness score, nutrition)',
    parameters: {
      type: 'object',
      properties: {
        chart_type: {
          type: 'string',
          enum: ['weight_trend', 'wellness_trend', 'nutrition_comparison', 'macros_breakdown'],
          description: 'Type of chart data to retrieve'
        },
        time_period: {
          type: 'string',
          enum: ['week', 'month', 'quarter', 'year'],
          description: 'Time period for the chart'
        }
      },
      required: ['chart_type', 'time_period']
    }
  }
];

/**
 * Function Implementations
 */

async function getHealthMetrics(userId, params) {
  try {
    const { metric_type = 'all', time_period = 'current' } = params;

    // Get user profile
    const profile = await db.HealthProfile.findOne({
      where: { user_id: userId },
      include: [{ model: db.User, attributes: ['email'] }]
    });

    if (!profile) {
      return {
        error: 'No health profile found. Please create a profile first.',
        data: null
      };
    }

    // Calculate BMI
    const bmi = profile.height_cm && profile.weight_kg
      ? (profile.weight_kg / Math.pow(profile.height_cm / 100, 2)).toFixed(1)
      : null;

    const result = {
      user_name: profile.User?.email?.split('@')[0] || 'User',
      current: {}
    };

    // Current metrics
    if (metric_type === 'all' || metric_type === 'weight') {
      result.current.weight_kg = profile.weight_kg;
    }

    if (metric_type === 'all' || metric_type === 'bmi') {
      result.current.bmi = bmi;
      result.current.bmi_category = getBMICategory(bmi);
    }

    if (metric_type === 'all' || metric_type === 'wellness_score') {
      result.current.wellness_score = profile.wellness_score;
    }

    if (metric_type === 'all' || metric_type === 'activity_level') {
      result.current.activity_level = profile.activity_level;
      result.current.activity_target_days = profile.activity_target_days;
    }

    if (metric_type === 'all' || metric_type === 'goals') {
      result.goals = {
        goal_type: profile.goal_type,
        target_value: profile.target_value,
        starting_weight_kg: profile.starting_weight_kg,
        current_weight_kg: profile.weight_kg
      };
    }

    // Historical data if requested
    if (time_period !== 'current' && (metric_type === 'weight' || metric_type === 'all')) {
      const days = time_period === 'week' ? 7 : time_period === 'month' ? 30 : 365;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const weightHistory = await db.WeightHistory.findAll({
        where: {
          user_id: userId,
          recorded_at: { [Op.gte]: startDate }
        },
        order: [['recorded_at', 'ASC']],
        attributes: ['weight_kg', 'recorded_at']
      });

      result.weight_history = weightHistory.map(w => ({
        weight_kg: w.weight_kg,
        date: w.recorded_at.toISOString().split('T')[0]
      }));
    }

    if (time_period !== 'current' && (metric_type === 'wellness_score' || metric_type === 'all')) {
      const days = time_period === 'week' ? 7 : time_period === 'month' ? 30 : 365;
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const wellnessHistory = await db.WellnessScoreHistory.findAll({
        where: {
          user_id: userId,
          recorded_at: { [Op.gte]: startDate }
        },
        order: [['recorded_at', 'ASC']],
        attributes: ['wellness_score', 'recorded_at']
      });

      result.wellness_history = wellnessHistory.map(w => ({
        score: w.wellness_score,
        date: w.recorded_at.toISOString().split('T')[0]
      }));
    }

    return { error: null, data: result };
  } catch (error) {
    console.error('getHealthMetrics error:', error);
    return { error: 'Failed to retrieve health metrics', data: null };
  }
}

async function getMealPlan(userId, params) {
  try {
    const { date, range = 'day' } = params;

    // Parse date
    let targetDate = new Date();
    if (date === 'today') {
      targetDate = new Date();
      targetDate.setHours(0, 0, 0, 0);
    } else if (date === 'tomorrow') {
      targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + 1);
      targetDate.setHours(0, 0, 0, 0);
    } else {
      targetDate = new Date(date);
      targetDate.setHours(0, 0, 0, 0);
    }

    const whereClause = {
      user_id: userId,
      is_active: true
    };

    // Get active meal plan
    const mealPlan = await MealPlan.findOne({
      where: whereClause,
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
      return {
        error: 'No active meal plan found. Please create a meal plan first.',
        data: null
      };
    }

    let meals = mealPlan.meals || [];
    
    if (range === 'day') {
      const startOfDay = new Date(targetDate);
      const endOfDay = new Date(targetDate);
      endOfDay.setDate(endOfDay.getDate() + 1);
      
      meals = meals.filter(m => {
        if (!m.scheduled_time) return false;
        const mealTime = new Date(m.scheduled_time);
        return mealTime >= startOfDay && mealTime < endOfDay;
      });
    } else if (range === 'week') {
      const weekStart = new Date(targetDate);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      
      meals = meals.filter(m => {
        if (!m.scheduled_time) return false;
        const mealDate = new Date(m.scheduled_time);
        return mealDate >= weekStart && mealDate < weekEnd;
      });
    }

    const result = {
      meal_plan_id: mealPlan.id,
      date_range: range,
      target_date: targetDate.toISOString().split('T')[0],
      meals: meals.map(m => ({
        meal_id: m.id,
        meal_type: m.meal_type,
        scheduled_time: m.scheduled_time,
        recipe: m.recipe ? {
          id: m.recipe.id,
          title: m.recipe.title,
          cuisine: m.recipe.cuisine,
          nutritional_info: m.recipe.nutritional_info
        } : null
      }))
    };

    return { error: null, data: result };
  } catch (error) {
    console.error('getMealPlan error:', error);
    return { error: 'Failed to retrieve meal plan', data: null };
  }
}

async function getRecipeDetails(userId, params) {
  try {
    const { recipe_id, meal_type, date } = params;

    let recipe;

    if (recipe_id) {
      // Direct recipe lookup
      recipe = await Recipe.findByPk(recipe_id);
    } else if (meal_type) {
      // Find recipe from meal plan
      const targetDate = date === 'today' ? new Date() : new Date(date || new Date());
      targetDate.setHours(0, 0, 0, 0);
      
      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);

      const meal = await Meal.findOne({
        where: {
          meal_type: meal_type.toLowerCase(),
          scheduled_time: {
            [Op.gte]: targetDate,
            [Op.lt]: nextDay
          }
        },
        include: [
          {
            model: MealPlan,
            as: 'meal_plan',
            where: { user_id: userId, is_active: true },
            required: true
          },
          {
            model: Recipe,
            as: 'recipe'
          }
        ]
      });

      recipe = meal?.recipe;
    }

    if (!recipe) {
      return {
        error: 'Recipe not found',
        data: null
      };
    }

    // Parse ingredients if it's a JSON string
    let ingredients = recipe.ingredients;
    if (typeof ingredients === 'string') {
      try {
        ingredients = JSON.parse(ingredients);
      } catch (e) {
        ingredients = [];
      }
    }

    // Parse preparation steps if it's a JSON string
    let preparation = recipe.preparation;
    if (typeof preparation === 'string') {
      try {
        preparation = JSON.parse(preparation);
      } catch (e) {
        preparation = [];
      }
    }

    // Parse nutritional info if needed
    let nutritionalInfo = recipe.nutritional_info;
    if (typeof nutritionalInfo === 'string') {
      try {
        nutritionalInfo = JSON.parse(nutritionalInfo);
      } catch (e) {
        nutritionalInfo = {};
      }
    }

    const result = {
      id: recipe.id,
      title: recipe.title,
      summary: recipe.summary,
      cuisine: recipe.cuisine,
      difficulty_level: recipe.difficulty_level,
      time: recipe.time,
      servings: recipe.servings,
      preparation: preparation,
      nutrition: nutritionalInfo,
      ingredients: Array.isArray(ingredients) ? ingredients : []
    };

    return { error: null, data: result };
  } catch (error) {
    console.error('getRecipeDetails error:', error);
    return { error: 'Failed to retrieve recipe details', data: null };
  }
}

async function getNutritionAnalysis(userId, params) {
  try {
    const { nutrient = 'all', time_period = 'today' } = params;

    // Get user's targets from profile
    const profile = await db.HealthProfile.findOne({
      where: { user_id: userId },
    });

    if (!profile) {
      return {
        error: 'No health profile found',
        data: null
      };
    }

    // Get date range - for meal planning, look FORWARD not backward
    let startDate = new Date();
    let endDate = new Date();
    
    if (time_period === 'today') {
      startDate.setHours(0, 0, 0, 0);
      endDate.setHours(23, 59, 59, 999);
    } else if (time_period === 'week') {
      startDate.setHours(0, 0, 0, 0);
      endDate.setDate(endDate.getDate() + 7);
      endDate.setHours(23, 59, 59, 999);
    } else if (time_period === 'month') {
      startDate.setHours(0, 0, 0, 0);
      endDate.setDate(endDate.getDate() + 30);
      endDate.setHours(23, 59, 59, 999);
    }

    // Get meals in date range
    const meals = await Meal.findAll({
      where: {
        scheduled_time: {
          [Op.gte]: startDate,
          [Op.lte]: endDate
        }
      },
      include: [
        {
          model: MealPlan,
          as: 'meal_plan',
          where: { user_id: userId, is_active: true },
          required: true
        },
        {
          model: Recipe,
          as: 'recipe',
          attributes: ['nutritional_info']
        }
      ]
    });

    // Calculate totals
    let totalCalories = 0, totalProtein = 0, totalCarbs = 0, totalFat = 0, totalFiber = 0;

    meals.forEach(meal => {
      // Try meal's nutritional_info first, then recipe's
      let nutrition = null;
      
      if (meal.nutritional_info) {
        nutrition = typeof meal.nutritional_info === 'string' 
          ? JSON.parse(meal.nutritional_info) 
          : meal.nutritional_info;
      } else if (meal.recipe && meal.recipe.nutritional_info) {
        nutrition = typeof meal.recipe.nutritional_info === 'string'
          ? JSON.parse(meal.recipe.nutritional_info)
          : meal.recipe.nutritional_info;
      }
      
      if (nutrition) {
        totalCalories += nutrition.calories || 0;
        totalProtein += nutrition.protein || 0;
        totalCarbs += nutrition.carbs || 0;
        totalFat += nutrition.fats || 0;
      }
    });

    // Get user's dietary preferences
    const preferences = await DietaryPreferences.findOne({
      where: { user_id: userId }
    });

    // Daily targets
    const dailyCalorieTarget = preferences?.calorie_target || 2000;
    const dailyProteinTarget = preferences?.protein_target || 150;
    const dailyCarbsTarget = preferences?.carbs_target || 250;
    const dailyFatTarget = preferences?.fats_target || 70;

    // Calculate number of days in the period
    let daysInPeriod = 1;
    if (time_period === 'week') {
      daysInPeriod = 7;
    } else if (time_period === 'month') {
      daysInPeriod = 30;
    }

    // Multiply targets by days in period
    const calorieTarget = dailyCalorieTarget * daysInPeriod;
    const proteinTarget = dailyProteinTarget * daysInPeriod;
    const carbsTarget = dailyCarbsTarget * daysInPeriod;
    const fatTarget = dailyFatTarget * daysInPeriod;

    const result = {
      time_period,
      consumed: {},
      targets: {},
      analysis: {}
    };

    if (nutrient === 'all' || nutrient === 'calories') {
      result.consumed.calories = Math.round(totalCalories);
      result.targets.calories = calorieTarget;
      result.analysis.calories = {
        percentage: Math.round((totalCalories / calorieTarget) * 100),
        deficit_or_surplus: Math.round(totalCalories - calorieTarget),
        status: totalCalories < calorieTarget * 0.9 ? 'below target' : 
                totalCalories > calorieTarget * 1.1 ? 'above target' : 'on target'
      };
    }

    if (nutrient === 'all' || nutrient === 'protein') {
      result.consumed.protein_g = Math.round(totalProtein);
      result.targets.protein_g = proteinTarget;
      result.analysis.protein = {
        percentage: Math.round((totalProtein / proteinTarget) * 100),
        deficit_or_surplus: Math.round(totalProtein - proteinTarget),
        status: totalProtein < proteinTarget * 0.9 ? 'below target' : 
                totalProtein > proteinTarget * 1.1 ? 'above target' : 'on target'
      };
    }

    if (nutrient === 'all' || nutrient === 'carbs') {
      result.consumed.carbs_g = Math.round(totalCarbs);
      result.targets.carbs_g = carbsTarget;
      result.analysis.carbs = {
        percentage: Math.round((totalCarbs / carbsTarget) * 100),
        status: totalCarbs < carbsTarget * 0.9 ? 'below target' : 
                totalCarbs > carbsTarget * 1.1 ? 'above target' : 'on target'
      };
    }

    if (nutrient === 'all' || nutrient === 'fat') {
      result.consumed.fat_g = Math.round(totalFat);
      result.targets.fat_g = fatTarget;
      result.analysis.fat = {
        percentage: Math.round((totalFat / fatTarget) * 100),
        status: totalFat < fatTarget * 0.9 ? 'below target' : 
                totalFat > fatTarget * 1.1 ? 'above target' : 'on target'
      };
    }

    if (nutrient === 'all' || nutrient === 'fiber') {
      result.consumed.fiber_g = Math.round(totalFiber);
      result.targets.fiber_g = 25 * daysInPeriod;
    }

    return { error: null, data: result };
  } catch (error) {
    console.error('getNutritionAnalysis error:', error);
    return { error: 'Failed to analyze nutrition', data: null };
  }
}

async function getWeightHistory(userId, params) {
  try {
    const { time_period = 'month', include_analysis = true } = params;

    // Get user's health profile for current weight
    const profile = await db.HealthProfile.findOne({
      where: { user_id: userId }
    });

    if (!profile) {
      return {
        error: 'No health profile found',
        data: null
      };
    }

    // Calculate date range
    const endDate = new Date();
    let startDate = new Date();
    
    switch (time_period) {
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
      case '3months':
        startDate.setMonth(startDate.getMonth() - 3);
        break;
      case 'year':
        startDate.setFullYear(startDate.getFullYear() - 1);
        break;
      case 'all':
        startDate = new Date(0);
        break;
      default:
        startDate.setMonth(startDate.getMonth() - 1);
    }

    // Get weight history from database - Only query columns that exist
    const weightHistory = await db.WeightHistory.findAll({
      where: {
        user_id: userId,
        createdAt: {
          [Op.gte]: startDate,
          [Op.lte]: endDate
        }
      },
      order: [['createdAt', 'ASC']],
      attributes: ['weight_kg', 'createdAt']  // ✅ Removed 'notes' - doesn't exist
    });

    // If no history, return current weight only
    if (weightHistory.length === 0) {
      return {
        error: null,
        data: {
          current_weight: profile.weight_kg,
          starting_weight: profile.starting_weight_kg,
          goal_weight: profile.target_value,
          history: [],
          message: 'No weight history recorded for this period. Start logging your weight to track progress!'
        }
      };
    }

    // Prepare history data
    const history = weightHistory.map(entry => ({
      weight: entry.weight_kg,
      date: entry.createdAt.toISOString().split('T')[0]
      // Removed notes since column doesn't exist
    }));

    const result = {
      current_weight: profile.weight_kg,
      starting_weight: profile.starting_weight_kg,
      goal_weight: profile.target_value,
      goal_type: profile.goal_type,
      time_period: time_period,
      history: history
    };

    // Add trend analysis if requested
    if (include_analysis && history.length > 1) {
      const firstWeight = history[0].weight;
      const lastWeight = history[history.length - 1].weight;
      const totalChange = lastWeight - firstWeight;
      const percentChange = ((totalChange / firstWeight) * 100).toFixed(1);
      
      const daysDiff = (new Date(history[history.length - 1].date) - new Date(history[0].date)) / (1000 * 60 * 60 * 24);
      const weeksDiff = daysDiff / 7;
      const avgWeeklyChange = weeksDiff > 0 ? (totalChange / weeksDiff).toFixed(2) : 0;

      let trend = 'stable';
      if (Math.abs(totalChange) < 0.5) {
        trend = 'stable';
      } else if (totalChange > 0) {
        trend = 'increasing';
      } else {
        trend = 'decreasing';
      }

      let progressPercent = null;
      if (profile.goal_type && profile.target_value && profile.starting_weight_kg) {
        const totalGoalChange = profile.target_value - profile.starting_weight_kg;
        const currentProgress = profile.weight_kg - profile.starting_weight_kg;
        progressPercent = totalGoalChange !== 0 
          ? Math.round((currentProgress / totalGoalChange) * 100)
          : 0;
      }

      result.analysis = {
        first_weight: firstWeight,
        last_weight: lastWeight,
        total_change: parseFloat(totalChange.toFixed(2)),
        percent_change: parseFloat(percentChange),
        average_weekly_change: parseFloat(avgWeeklyChange),
        trend: trend,
        data_points: history.length,
        progress_to_goal_percent: progressPercent
      };
    }

    return { error: null, data: result };
  } catch (error) {
    console.error('getWeightHistory error:', error);
    return { 
      error: 'Failed to retrieve weight history', 
      data: null 
    };
  }
}

async function getProgressSummary(userId, params) {
  try {
    const { goal_type = 'all', time_period = 'month' } = params;

    const profile = await db.HealthProfile.findOne({
      where: { user_id: userId }
    });

    if (!profile) {
      return {
        error: 'No health profile found',
        data: null
      };
    }

    const result = {};

    // Calculate date range
    let startDate = new Date();
    if (time_period === 'week') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (time_period === 'month') {
      startDate.setDate(startDate.getDate() - 30);
    } else if (time_period === 'quarter') {
      startDate.setDate(startDate.getDate() - 90);
    } else {
      startDate = new Date(profile.createdAt);  // ✅ Changed from created_at
    }

    // Weight progress
    if (goal_type === 'all' || goal_type === 'weight') {
      const weightHistory = await db.WeightHistory.findAll({
        where: {
          user_id: userId,
          createdAt: { [Op.gte]: startDate }  // ✅ Changed from recorded_at
        },
        order: [['createdAt', 'ASC']]  // ✅ Changed from recorded_at
      });

      const startWeight = weightHistory[0]?.weight_kg || profile.starting_weight_kg;
      const currentWeight = profile.weight_kg;
      const targetWeight = profile.target_value;

      result.weight_progress = {
        starting_weight_kg: startWeight,
        current_weight_kg: currentWeight,
        target_weight_kg: targetWeight,
        change_kg: currentWeight - startWeight,
        remaining_kg: Math.abs(currentWeight - targetWeight),
        progress_percentage: Math.round(
          ((startWeight - currentWeight) / (startWeight - targetWeight)) * 100
        ),
        trend: weightHistory.length > 1 ? calculateTrend(weightHistory.map(w => w.weight_kg)) : 'stable'
      };
    }

    // Activity progress
    if (goal_type === 'all' || goal_type === 'activity') {
      const activities = await db.ActivityLog.findAll({
        where: {
          user_id: userId,
          date: { [Op.gte]: startDate }
        }
      });

      const activeDays = new Set(activities.map(a => {
        const dateStr = a.date instanceof Date ? a.date : new Date(a.date);
        return dateStr.toISOString().split('T')[0];
      })).size;
      const daysInPeriod = Math.ceil((new Date() - startDate) / (1000 * 60 * 60 * 24));

      result.activity_progress = {
        active_days: activeDays,
        total_days: daysInPeriod,
        target_days_per_week: profile.activity_target_days || 3,
        percentage: Math.round((activeDays / daysInPeriod) * 100),
        status: activeDays >= (profile.activity_target_days || 3) * (daysInPeriod / 7) ? 
                'on track' : 'below target'
      };
    }

    // Wellness progress
    if (goal_type === 'all' || goal_type === 'wellness') {
      const wellnessHistory = await db.WellnessScoreHistory.findAll({
        where: {
          user_id: userId,
          createdAt: { [Op.gte]: startDate }  // ✅ Changed from recorded_at
        },
        order: [['createdAt', 'ASC']]  // ✅ Changed from recorded_at
      });

      const startScore = wellnessHistory[0]?.wellness_score || 0;
      const currentScore = profile.wellness_score || 0;

      result.wellness_progress = {
        starting_score: startScore,
        current_score: currentScore,
        change: currentScore - startScore,
        trend: wellnessHistory.length > 1 ? 
               calculateTrend(wellnessHistory.map(w => w.wellness_score)) : 'stable'
      };
    }

    return { error: null, data: result };
  } catch (error) {
    console.error('getProgressSummary error:', error);
    return { error: 'Failed to retrieve progress summary', data: null };
  }
}

async function getChartData(userId, params) {
  try {
    const { chart_type, time_period = 'month' } = params;

    const days = time_period === 'week' ? 7 : 
                 time_period === 'month' ? 30 : 
                 time_period === 'quarter' ? 90 : 365;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    let result = {};

    if (chart_type === 'weight_trend') {
      const weightData = await db.WeightHistory.findAll({
        where: {
          user_id: userId,
          createdAt: { [Op.gte]: startDate }  // ✅ Changed from recorded_at
        },
        order: [['createdAt', 'ASC']],  // ✅ Changed from recorded_at
        attributes: ['weight_kg', 'createdAt']  // ✅ Changed from recorded_at
      });

      result = {
        chart_type: 'weight_trend',
        data: weightData.map(w => ({
          date: w.createdAt.toISOString().split('T')[0],  // ✅ Changed from recorded_at
          weight_kg: w.weight_kg
        })),
        trend_description: describeTrend(weightData.map(w => w.weight_kg))
      };
    } else if (chart_type === 'wellness_trend') {
      const wellnessData = await db.WellnessScoreHistory.findAll({
        where: {
          user_id: userId,
          createdAt: { [Op.gte]: startDate }  // ✅ Changed from recorded_at
        },
        order: [['createdAt', 'ASC']],  // ✅ Changed from recorded_at
        attributes: ['wellness_score', 'createdAt']  // ✅ Changed from recorded_at
      });

      result = {
        chart_type: 'wellness_trend',
        data: wellnessData.map(w => ({
          date: w.createdAt.toISOString().split('T')[0],  // ✅ Changed from recorded_at
          score: w.wellness_score
        })),
        trend_description: describeTrend(wellnessData.map(w => w.wellness_score))
      };
    } else if (chart_type === 'nutrition_comparison' || chart_type === 'macros_breakdown') {
      // Get recent nutrition data from meal plan
      const nutritionResult = await getNutritionAnalysis(userId, { 
        nutrient: 'all', 
        time_period: 'week' 
      });

      if (nutritionResult.error) {
        return nutritionResult;
      }

      result = {
        chart_type,
        data: nutritionResult.data
      };
    }

    return { error: null, data: result };
  } catch (error) {
    console.error('getChartData error:', error);
    return { error: 'Failed to retrieve chart data', data: null };
  }
}

// Helper functions
function getBMICategory(bmi) {
  if (!bmi) return 'unknown';
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

function calculateTrend(values) {
  if (values.length < 2) return 'stable';
  const first = values[0];
  const last = values[values.length - 1];
  const change = ((last - first) / first) * 100;
  
  if (Math.abs(change) < 2) return 'stable';
  return change > 0 ? 'increasing' : 'decreasing';
}

function describeTrend(values) {
  if (values.length < 2) return 'Insufficient data for trend analysis';
  
  const first = values[0];
  const last = values[values.length - 1];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  
  const trend = calculateTrend(values);
  const change = last - first;
  const changePercent = ((change / first) * 100).toFixed(1);
  
  let description = `Over the period, values ${trend === 'increasing' ? 'increased' : trend === 'decreasing' ? 'decreased' : 'remained stable'}`;
  
  if (trend !== 'stable') {
    description += ` by ${Math.abs(change).toFixed(1)} (${Math.abs(changePercent)}%)`;
  }
  
  description += `. Range: ${min.toFixed(1)} - ${max.toFixed(1)}, Average: ${avg.toFixed(1)}`;
  
  return description;
}

/**
 * Execute function by name
 */
async function executeFunction(functionName, userId, args) {
  try {
    // Validate parameters
    const functionDef = FUNCTION_DEFINITIONS.find(f => f.name === functionName);
    if (!functionDef) {
      return { error: `Unknown function: ${functionName}`, data: null };
    }

    // Execute the appropriate function
    switch (functionName) {
      case 'get_health_metrics':
        return await getHealthMetrics(userId, args);
      case 'get_meal_plan':
        return await getMealPlan(userId, args);
      case 'get_recipe_details':
        return await getRecipeDetails(userId, args);
      case 'get_nutrition_analysis':
        return await getNutritionAnalysis(userId, args);
      case 'get_weight_history':
        return await getWeightHistory(userId, args);
      case 'get_progress_summary':
        return await getProgressSummary(userId, args);
      case 'get_chart_data':
        return await getChartData(userId, args);
      default:
        return { error: 'Function not implemented', data: null };
    }
  } catch (error) {
    console.error(`Function execution error (${functionName}):`, error);
    return { error: `Failed to execute ${functionName}`, data: null };
  }
}

module.exports = {
  FUNCTION_DEFINITIONS,
  executeFunction
};