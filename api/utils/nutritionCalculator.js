// api/utils/nutritionCalculator.js
// FUNCTION CALLING FOR NUTRITION CALCULATIONS

class NutritionCalculator {
  /**
   * Calculate total calories from macronutrients
   * Function calling implementation for AI
   */
  static calculateCalories(protein_g, carbs_g, fats_g) {
    // Standard calculation: 4 cal/g for protein and carbs, 9 cal/g for fats
    return Math.round(protein_g * 4 + carbs_g * 4 + fats_g * 9);
  }

  /**
   * Calculate macronutrient percentages
   */
  static calculateMacroPercentages(protein_g, carbs_g, fats_g) {
    const totalCalories = this.calculateCalories(protein_g, carbs_g, fats_g);
    
    if (totalCalories === 0) {
      return { protein: 0, carbs: 0, fats: 0 };
    }

    return {
      protein: Math.round((protein_g * 4 / totalCalories) * 100),
      carbs: Math.round((carbs_g * 4 / totalCalories) * 100),
      fats: Math.round((fats_g * 9 / totalCalories) * 100)
    };
  }

  /**
   * Calculate daily nutritional needs based on user profile
   */
  static calculateDailyNeeds(profile) {
    const { weight, height, age, gender, activity_level } = profile;
    
    // Calculate BMR using Mifflin-St Jeor equation
    let bmr;
    if (gender === 'male') {
      bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }

    // Apply activity multiplier
    const activityMultipliers = {
      sedentary: 1.2,
      light: 1.375,
      moderate: 1.55,
      active: 1.725,
      very_active: 1.9
    };

    const tdee = Math.round(bmr * (activityMultipliers[activity_level] || 1.55));

    // Calculate macro targets (balanced diet)
    return {
      calories: tdee,
      protein: Math.round(tdee * 0.25 / 4), // 25% from protein
      carbs: Math.round(tdee * 0.45 / 4),   // 45% from carbs
      fats: Math.round(tdee * 0.30 / 9)     // 30% from fats
    };
  }

  /**
   * Adjust portion sizes for recipes
   */
  static adjustPortions(nutritionalInfo, originalServings, newServings) {
    const multiplier = newServings / originalServings;
    
    return {
      calories: Math.round(nutritionalInfo.calories * multiplier),
      protein: Math.round(nutritionalInfo.protein * multiplier * 10) / 10,
      carbs: Math.round(nutritionalInfo.carbs * multiplier * 10) / 10,
      fats: Math.round(nutritionalInfo.fats * multiplier * 10) / 10
    };
  }

  /**
   * Calculate nutritional deficit/surplus
   */
  static calculateDeficitSurplus(consumed, target) {
    return {
      calories: consumed.calories - target.calories,
      protein: consumed.protein - target.protein,
      carbs: consumed.carbs - target.carbs,
      fats: consumed.fats - target.fats,
      status: consumed.calories < target.calories ? 'deficit' : 'surplus'
    };
  }
}

module.exports = NutritionCalculator;