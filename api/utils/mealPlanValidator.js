// api/utils/mealPlanValidator.js
// VALIDATION FOR DIETARY RESTRICTIONS

class MealPlanValidator {
  /**
   * Validate recipe against dietary restrictions
   */
  static validateRecipe(recipe, restrictions) {
    const errors = [];
    const recipeTags = recipe.dietary_tags || [];
    
    // Check vegan restriction
    if (restrictions.includes('vegan')) {
      if (!recipeTags.includes('vegan')) {
        errors.push('Recipe is not vegan');
      }
    }
    
    // Check vegetarian restriction
    if (restrictions.includes('vegetarian')) {
      if (!recipeTags.includes('vegetarian') && !recipeTags.includes('vegan')) {
        errors.push('Recipe is not vegetarian');
      }
    }
    
    // Check gluten-free restriction
    if (restrictions.includes('gluten-free')) {
      if (!recipeTags.includes('gluten-free')) {
        errors.push('Recipe contains gluten');
      }
    }
    
    // Check dairy-free restriction
    if (restrictions.includes('dairy-free')) {
      if (!recipeTags.includes('dairy-free') && !recipeTags.includes('vegan')) {
        errors.push('Recipe contains dairy');
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Check for allergens in recipe
   */
  static checkAllergens(recipe, allergies) {
    const foundAllergens = [];
    const ingredients = typeof recipe.ingredients === 'string' 
      ? JSON.parse(recipe.ingredients) 
      : recipe.ingredients;
    
    for (const allergy of allergies) {
      const allergyLower = allergy.toLowerCase();
      
      for (const ingredient of ingredients) {
        const ingredientName = (ingredient.name || '').toLowerCase();
        
        // Check for direct matches and common variations
        if (ingredientName.includes(allergyLower) ||
            (allergyLower === 'milk' && (ingredientName.includes('dairy') || 
             ingredientName.includes('cheese') || ingredientName.includes('yogurt'))) ||
            (allergyLower === 'tree-nuts' && (ingredientName.includes('almond') || 
             ingredientName.includes('walnut') || ingredientName.includes('cashew'))) ||
            (allergyLower === 'wheat' && (ingredientName.includes('flour') || 
             ingredientName.includes('bread') || ingredientName.includes('pasta')))) {
          foundAllergens.push(allergy);
          break;
        }
      }
    }
    
    return {
      hasAllergens: foundAllergens.length > 0,
      allergens: foundAllergens
    };
  }

  /**
   * Validate meal plan completeness
   */
  static validateMealPlan(mealPlan, preferences) {
    const errors = [];
    const expectedDays = mealPlan.duration === 'weekly' ? 7 : 1;
    const expectedMealsPerDay = (preferences.meals_per_day || 3) + (preferences.snacks_per_day || 0);
    const expectedTotalMeals = expectedDays * expectedMealsPerDay;
    
    // Check day count
    const startDate = new Date(mealPlan.start_date);
    const endDate = new Date(mealPlan.end_date);
    const actualDays = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
    
    if (actualDays !== expectedDays) {
      errors.push(`Expected ${expectedDays} days but got ${actualDays}`);
    }
    
    // Check meal count
    const actualMeals = mealPlan.meals?.length || 0;
    if (actualMeals !== expectedTotalMeals) {
      errors.push(`Expected ${expectedTotalMeals} meals but got ${actualMeals}`);
    }
    
    // Check meal distribution
    const mealsByDay = {};
    mealPlan.meals?.forEach(meal => {
      const date = new Date(meal.scheduled_time).toDateString();
      mealsByDay[date] = (mealsByDay[date] || 0) + 1;
    });
    
    for (const [date, count] of Object.entries(mealsByDay)) {
      if (count !== expectedMealsPerDay) {
        errors.push(`${date} has ${count} meals instead of ${expectedMealsPerDay}`);
      }
    }
    
    return {
      isValid: errors.length === 0,
      errors,
      stats: {
        expectedDays,
        actualDays,
        expectedMeals: expectedTotalMeals,
        actualMeals,
        mealsByDay
      }
    };
  }
}

module.exports = MealPlanValidator;