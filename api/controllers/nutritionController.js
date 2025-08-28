// api/controllers/nutritionController.js
const { 
  Meal, 
  MealPlan, 
  Recipe,
  DietaryPreferences,
  HealthProfile 
} = require('../models');
const { Op } = require('sequelize');
const openAIClient = require('../services/ai/openAIclient');

/**
 * Get daily nutritional intake
 */
exports.getDailyNutrition = async (req, res) => {
  try {
    const { date } = req.params;
    const targetDate = new Date(date);
    const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

    // Get user's dietary preferences for targets
    const preferences = await DietaryPreferences.findOne({
      where: { user_id: req.user.id }
    });

    // Get all meals for the day
    const meals = await Meal.findAll({
      include: [{
        model: MealPlan,
        as: 'meal_plan',
        where: { user_id: req.user.id }
      }, {
        model: Recipe,
        as: 'recipe'
      }],
      where: {
        scheduled_time: {
          [Op.between]: [startOfDay, endOfDay]
        }
      }
    });

    // Calculate totals
    const totals = {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0
    };

    const mealBreakdown = meals.map(meal => {
      const nutrition = meal.nutritional_info || meal.recipe?.nutritional_info || {};
      const servings = meal.servings_override || 1;
      
      const mealNutrition = {
        meal_id: meal.id,
        meal_type: meal.meal_type,
        recipe_title: meal.recipe?.title || meal.custom_meal?.title || 'Custom Meal',
        scheduled_time: meal.scheduled_time,
        is_completed: meal.is_completed,
        nutrition: {
          calories: (nutrition.calories || 0) * servings,
          protein: (nutrition.protein || 0) * servings,
          carbs: (nutrition.carbs || 0) * servings,
          fats: (nutrition.fats || 0) * servings
        }
      };

      // Add to totals
      totals.calories += mealNutrition.nutrition.calories;
      totals.protein += mealNutrition.nutrition.protein;
      totals.carbs += mealNutrition.nutrition.carbs;
      totals.fats += mealNutrition.nutrition.fats;

      return mealNutrition;
    });

    // Calculate percentages vs targets
    const targets = {
      calories: preferences?.calorie_target || 2000,
      protein: preferences?.protein_target || 50,
      carbs: preferences?.carbs_target || 250,
      fats: preferences?.fats_target || 65
    };

    const percentages = {
      calories: Math.round((totals.calories / targets.calories) * 100),
      protein: Math.round((totals.protein / targets.protein) * 100),
      carbs: Math.round((totals.carbs / targets.carbs) * 100),
      fats: Math.round((totals.fats / targets.fats) * 100)
    };

    // Calculate macro distribution
    const totalCalories = totals.calories || 1;
    const macroDistribution = {
      protein: Math.round(((totals.protein * 4) / totalCalories) * 100),
      carbs: Math.round(((totals.carbs * 4) / totalCalories) * 100),
      fats: Math.round(((totals.fats * 9) / totalCalories) * 100)
    };

    res.json({
      date: date,
      meals: mealBreakdown,
      totals,
      targets,
      percentages,
      macroDistribution,
      deficit_surplus: totals.calories - targets.calories
    });
  } catch (err) {
    console.error('Error fetching daily nutrition:', err);
    res.status(500).json({ error: 'Failed to fetch daily nutrition' });
  }
};

/**
 * Get weekly nutritional summary
 */
exports.getWeeklyNutrition = async (req, res) => {
  try {
    const { start_date } = req.params;
    const startDate = new Date(start_date);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 7);

    const preferences = await DietaryPreferences.findOne({
      where: { user_id: req.user.id }
    });

    const meals = await Meal.findAll({
      include: [{
        model: MealPlan,
        as: 'meal_plan',
        where: { user_id: req.user.id }
      }, {
        model: Recipe,
        as: 'recipe'
      }],
      where: {
        scheduled_time: {
          [Op.between]: [startDate, endDate]
        }
      },
      order: [['scheduled_time', 'ASC']]
    });

    // Group by day
    const dailySummaries = {};
    
    for (let i = 0; i < 7; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(currentDate.getDate() + i);
      const dateStr = currentDate.toISOString().split('T')[0];
      
      dailySummaries[dateStr] = {
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
        meal_count: 0,
        completed_meals: 0
      };
    }

    meals.forEach(meal => {
      const dateStr = meal.scheduled_time.toISOString().split('T')[0];
      const nutrition = meal.nutritional_info || meal.recipe?.nutritional_info || {};
      const servings = meal.servings_override || 1;
      
      if (dailySummaries[dateStr]) {
        dailySummaries[dateStr].calories += (nutrition.calories || 0) * servings;
        dailySummaries[dateStr].protein += (nutrition.protein || 0) * servings;
        dailySummaries[dateStr].carbs += (nutrition.carbs || 0) * servings;
        dailySummaries[dateStr].fats += (nutrition.fats || 0) * servings;
        dailySummaries[dateStr].meal_count += 1;
        if (meal.is_completed) {
          dailySummaries[dateStr].completed_meals += 1;
        }
      }
    });

    // Calculate weekly averages
    const weeklyTotals = Object.values(dailySummaries).reduce((acc, day) => ({
      calories: acc.calories + day.calories,
      protein: acc.protein + day.protein,
      carbs: acc.carbs + day.carbs,
      fats: acc.fats + day.fats
    }), { calories: 0, protein: 0, carbs: 0, fats: 0 });

    const weeklyAverages = {
      calories: Math.round(weeklyTotals.calories / 7),
      protein: Math.round(weeklyTotals.protein / 7),
      carbs: Math.round(weeklyTotals.carbs / 7),
      fats: Math.round(weeklyTotals.fats / 7)
    };

    const targets = {
      calories: preferences?.calorie_target || 2000,
      protein: preferences?.protein_target || 50,
      carbs: preferences?.carbs_target || 250,
      fats: preferences?.fats_target || 65
    };

    res.json({
      week_start: start_date,
      daily_summaries: dailySummaries,
      weekly_totals: weeklyTotals,
      weekly_averages: weeklyAverages,
      targets,
      adherence_percentage: Math.round((meals.filter(m => m.is_completed).length / meals.length) * 100)
    });
  } catch (err) {
    console.error('Error fetching weekly nutrition:', err);
    res.status(500).json({ error: 'Failed to fetch weekly nutrition' });
  }
};

/**
 * Get nutrition trends over time
 */
exports.getNutritionTrends = async (req, res) => {
  try {
    const { period = '30days' } = req.query;
    
    let startDate = new Date();
    if (period === '7days') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === '30days') {
      startDate.setDate(startDate.getDate() - 30);
    } else if (period === '90days') {
      startDate.setDate(startDate.getDate() - 90);
    }

    const meals = await Meal.findAll({
      include: [{
        model: MealPlan,
        as: 'meal_plan',
        where: { user_id: req.user.id }
      }, {
        model: Recipe,
        as: 'recipe'
      }],
      where: {
        scheduled_time: {
          [Op.gte]: startDate
        }
      },
      order: [['scheduled_time', 'ASC']]
    });

    // Group by week for trends
    const weeklyData = {};
    
    meals.forEach(meal => {
      const weekStart = new Date(meal.scheduled_time);
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];
      
      if (!weeklyData[weekKey]) {
        weeklyData[weekKey] = {
          calories: [],
          protein: [],
          carbs: [],
          fats: []
        };
      }
      
      const nutrition = meal.nutritional_info || meal.recipe?.nutritional_info || {};
      const servings = meal.servings_override || 1;
      
      weeklyData[weekKey].calories.push((nutrition.calories || 0) * servings);
      weeklyData[weekKey].protein.push((nutrition.protein || 0) * servings);
      weeklyData[weekKey].carbs.push((nutrition.carbs || 0) * servings);
      weeklyData[weekKey].fats.push((nutrition.fats || 0) * servings);
    });

    // Calculate weekly averages
    const trends = Object.entries(weeklyData).map(([week, data]) => ({
      week,
      averages: {
        calories: Math.round(data.calories.reduce((a, b) => a + b, 0) / data.calories.length),
        protein: Math.round(data.protein.reduce((a, b) => a + b, 0) / data.protein.length),
        carbs: Math.round(data.carbs.reduce((a, b) => a + b, 0) / data.carbs.length),
        fats: Math.round(data.fats.reduce((a, b) => a + b, 0) / data.fats.length)
      }
    }));

    res.json({
      period,
      trends,
      summary: {
        trend_direction: calculateTrendDirection(trends),
        consistency_score: calculateConsistencyScore(weeklyData)
      }
    });
  } catch (err) {
    console.error('Error fetching nutrition trends:', err);
    res.status(500).json({ error: 'Failed to fetch nutrition trends' });
  }
};

/**
 * AI-powered nutritional analysis
 */
exports.analyzeNutrition = async (req, res) => {
  try {
    const { period = '7days' } = req.body;
    
    // Get recent nutrition data
    const nutritionData = await getNutritionDataForPeriod(req.user.id, period);
    
    // Get user's health profile and preferences
    const [healthProfile, preferences] = await Promise.all([
      HealthProfile.findOne({ where: { user_id: req.user.id } }),
      DietaryPreferences.findOne({ where: { user_id: req.user.id } })
    ]);

    // Generate AI analysis
    const prompt = `
      Analyze this user's nutritional intake and provide personalized insights.
      
      Health Profile:
      - Goal: ${healthProfile?.goal_type || 'maintenance'}
      - Current Weight: ${healthProfile?.weight_kg}kg
      - Target Weight: ${healthProfile?.target_value}kg
      
      Nutritional Targets:
      - Calories: ${preferences?.calorie_target || 2000}kcal
      - Protein: ${preferences?.protein_target}g
      - Carbs: ${preferences?.carbs_target}g
      - Fats: ${preferences?.fats_target}g
      
      Recent Intake (${period}):
      ${JSON.stringify(nutritionData, null, 2)}
      
      Provide analysis in JSON format:
      {
        "summary": "brief overview of nutritional status",
        "achievements": ["positive aspects of their nutrition"],
        "concerns": ["areas needing improvement"],
        "recommendations": [
          {
            "category": "category name",
            "suggestion": "specific actionable advice",
            "impact": "expected benefit"
          }
        ],
        "meal_timing_analysis": "analysis of meal distribution",
        "macro_balance_score": number (0-100),
        "adherence_score": number (0-100)
      }
    `;

    const completion = await openAIClient.chat.completions.create({
      model: "gpt-4-turbo",
      messages: [
        { 
          role: "system", 
          content: "You are a clinical nutritionist providing evidence-based nutritional analysis and recommendations." 
        },
        { role: "user", content: prompt }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    const analysis = JSON.parse(completion.choices[0].message.content);

    res.json({
      analysis,
      period,
      generated_at: new Date().toISOString()
    });
  } catch (err) {
    console.error('Error analyzing nutrition:', err);
    res.status(500).json({ error: 'Failed to analyze nutrition' });
  }
};

/**
 * Helper functions
 */
function calculateTrendDirection(trends) {
  if (trends.length < 2) return 'insufficient_data';
  
  const firstWeek = trends[0].averages.calories;
  const lastWeek = trends[trends.length - 1].averages.calories;
  
  const change = ((lastWeek - firstWeek) / firstWeek) * 100;
  
  if (change > 5) return 'increasing';
  if (change < -5) return 'decreasing';
  return 'stable';
}

function calculateConsistencyScore(weeklyData) {
  const dailyCalories = Object.values(weeklyData).flatMap(week => week.calories);
  if (dailyCalories.length === 0) return 0;
  
  const mean = dailyCalories.reduce((a, b) => a + b, 0) / dailyCalories.length;
  const variance = dailyCalories.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / dailyCalories.length;
  const stdDev = Math.sqrt(variance);
  const coefficientOfVariation = (stdDev / mean) * 100;
  
  // Lower CV means more consistency
  return Math.max(0, Math.min(100, 100 - coefficientOfVariation));
}

async function getNutritionDataForPeriod(userId, period) {
  const startDate = new Date();
  if (period === '7days') {
    startDate.setDate(startDate.getDate() - 7);
  } else if (period === '30days') {
    startDate.setDate(startDate.getDate() - 30);
  }

  const meals = await Meal.findAll({
    include: [{
      model: MealPlan,
      as: 'meal_plan',
      where: { user_id: userId }
    }, {
      model: Recipe,
      as: 'recipe'
    }],
    where: {
      scheduled_time: {
        [Op.gte]: startDate
      }
    }
  });

  return meals.map(meal => {
    const nutrition = meal.nutritional_info || meal.recipe?.nutritional_info || {};
    return {
      date: meal.scheduled_time,
      meal_type: meal.meal_type,
      nutrition
    };
  });
}