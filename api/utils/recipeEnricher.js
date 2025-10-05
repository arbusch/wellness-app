// api/utils/recipeEnricher.js
// ENHANCE RECIPES WITH ADDITIONAL DATA

class RecipeEnricher {
  /**
   * Enrich recipe with calculated nutrition from ingredients
   */
  static async enrichWithNutrition(recipe, ingredientDatabase) {
    const ingredients = typeof recipe.ingredients === 'string' 
      ? JSON.parse(recipe.ingredients) 
      : recipe.ingredients;
    
    let totalNutrition = {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0
    };
    
    for (const ing of ingredients) {
      const ingredient = await ingredientDatabase.findByPk(ing.id);
      if (ingredient) {
        const factor = ing.quantity / 100; // Convert to per 100g basis
        totalNutrition.calories += ingredient.calories_per_100g * factor;
        totalNutrition.protein += ingredient.protein_per_100g * factor;
        totalNutrition.carbs += ingredient.carbs_per_100g * factor;
        totalNutrition.fats += ingredient.fats_per_100g * factor;
      }
    }
    
    // Adjust for servings
    const servings = recipe.servings || 1;
    return {
      calories: Math.round(totalNutrition.calories / servings),
      protein: Math.round(totalNutrition.protein / servings * 10) / 10,
      carbs: Math.round(totalNutrition.carbs / servings * 10) / 10,
      fats: Math.round(totalNutrition.fats / servings * 10) / 10
    };
  }

  /**
   * Add preparation time estimates
   */
  static estimatePreparationTime(recipe) {
    const steps = typeof recipe.preparation === 'string' 
      ? JSON.parse(recipe.preparation) 
      : recipe.preparation;
    
    // Base time estimates by meal type
    const baseTime = {
      breakfast: 15,
      lunch: 20,
      dinner: 30,
      snack: 10
    }[recipe.meal] || 20;
    
    // Add time based on complexity
    const stepTime = steps.length * 3;
    const difficultyMultiplier = {
      easy: 1,
      medium: 1.5,
      hard: 2
    }[recipe.difficulty_level] || 1;
    
    return Math.round(baseTime + stepTime * difficultyMultiplier);
  }

  /**
   * Generate smart tags for recipe
   */
  static generateTags(recipe) {
    const tags = new Set(recipe.dietary_tags || []);
    
    // Analyze ingredients for auto-tagging
    const ingredients = typeof recipe.ingredients === 'string' 
      ? JSON.parse(recipe.ingredients) 
      : recipe.ingredients;
    
    const ingredientNames = ingredients.map(i => i.name?.toLowerCase() || '').join(' ');
    
    // Auto-detect dietary tags
    if (!ingredientNames.includes('meat') && !ingredientNames.includes('chicken') && 
        !ingredientNames.includes('beef') && !ingredientNames.includes('pork')) {
      if (!ingredientNames.includes('dairy') && !ingredientNames.includes('milk') && 
          !ingredientNames.includes('cheese') && !ingredientNames.includes('egg')) {
        tags.add('vegan');
        tags.add('plant-based');
      } else {
        tags.add('vegetarian');
      }
    }
    
    if (!ingredientNames.includes('gluten') && !ingredientNames.includes('wheat') && 
        !ingredientNames.includes('flour')) {
      tags.add('gluten-free');
    }
    
    // Add meal-type specific tags
    if (recipe.meal === 'breakfast') {
      tags.add('morning');
    }
    
    // Add nutrition-based tags
    if (recipe.nutritional_info) {
      if (recipe.nutritional_info.calories < 300) tags.add('low-calorie');
      if (recipe.nutritional_info.protein > 30) tags.add('high-protein');
      if (recipe.nutritional_info.carbs < 20) tags.add('low-carb');
    }
    
    return Array.from(tags);
  }
}

module.exports = RecipeEnricher;