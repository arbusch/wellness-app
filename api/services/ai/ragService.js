// api/services/ai/ragService.js
// FIXED - Added missing searchRecipesWithRAG export

const { Recipe, Ingredient, sequelize } = require('../../models');
const { Op } = require('sequelize');

class RAGService {
  constructor() {
    this.embeddingCache = new Map();
  }

/**
 * Generate embeddings for recipe (simplified vector representation)
 */
generateEmbedding(recipe) {
  const features = [];
  
  const allDietaryTags = [
    'vegan', 'vegetarian', 'pescatarian', 'gluten-free', 'dairy-free',
    'keto', 'paleo', 'whole30', 'low-carb', 'low-fat', 'mediterranean',
    'diabetic-friendly', 'low-sodium', 'high-protein'
  ];
  
  // FIXED: Safely parse dietary_tags
  let dietaryTags = [];
  if (recipe.dietary_tags) {
    if (Array.isArray(recipe.dietary_tags)) {
      dietaryTags = recipe.dietary_tags;
    } else if (typeof recipe.dietary_tags === 'string') {
      try {
        dietaryTags = JSON.parse(recipe.dietary_tags);
      } catch (e) {
        console.warn('Failed to parse dietary_tags:', e);
        dietaryTags = [];
      }
    }
  }
  
  allDietaryTags.forEach(tag => {
    const hasDietaryTag = dietaryTags.includes(tag) ? 1 : 0;
    features.push(hasDietaryTag);
  });
  
  // FIXED: Safely parse nutritional_info
  let nutrition = {};
  if (recipe.nutritional_info) {
    if (typeof recipe.nutritional_info === 'string') {
      try {
        nutrition = JSON.parse(recipe.nutritional_info);
      } catch (e) {
        console.warn('Failed to parse nutritional_info:', e);
        nutrition = { calories: 0, protein: 0, carbs: 0, fats: 0 };
      }
    } else {
      nutrition = recipe.nutritional_info;
    }
  } else {
    nutrition = { calories: 0, protein: 0, carbs: 0, fats: 0 };
  }
  
  features.push((nutrition.calories || 0) / 1000);
  features.push((nutrition.protein || 0) / 100);
  features.push((nutrition.carbs || 0) / 100);
  features.push((nutrition.fats || 0) / 100);
  
  const cuisines = ['American', 'Italian', 'Mexican', 'Asian', 'Mediterranean', 
                   'Indian', 'Thai', 'Japanese', 'French', 'Greek'];
  cuisines.forEach(cuisine => {
    features.push(recipe.cuisine === cuisine ? 1 : 0);
  });
  
  const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
  mealTypes.forEach(meal => {
    features.push(recipe.meal === meal ? 1 : 0);
  });
  
  return features;
}

  /**
   * Calculate cosine similarity between two vectors
   */
  cosineSimilarity(vec1, vec2) {
    if (vec1.length !== vec2.length) return 0;
    
    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;
    
    for (let i = 0; i < vec1.length; i++) {
      dotProduct += vec1[i] * vec2[i];
      norm1 += vec1[i] * vec1[i];
      norm2 += vec2[i] * vec2[i];
    }
    
    if (norm1 === 0 || norm2 === 0) return 0;
    return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
  }

  /**
   * NEW: Search recipes with RAG - respects dietary restrictions
   */
  async searchRecipesWithRAG({ 
    query, 
    dietary_restrictions = [], 
    excluded_ingredients = [], 
    limit = 10,
    meal_type = null 
  }) {
    try {
      console.log(`🔍 RAG Search: "${query}" with restrictions: ${dietary_restrictions.join(', ')}`);
      
      // Build where clause with dietary restrictions
      const where = {};
      
      // Filter by meal type if specified
      if (meal_type) {
        where.meal = meal_type;
      }
      
      // Apply dietary restrictions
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
                  dietary_tags @> '"vegan"'::jsonb OR
                  LOWER(title) LIKE '%fish%' OR LOWER(title) LIKE '%salmon%'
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
      
      // Exclude allergenic ingredients
      if (excluded_ingredients?.length > 0) {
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
        
        excluded_ingredients.forEach(allergy => {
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
      
      // Get candidate recipes
      const candidateRecipes = await Recipe.findAll({
        where,
        limit: Math.min(limit * 5, 100) // Get more candidates for ranking
      });
      
      console.log(`  Found ${candidateRecipes.length} candidate recipes`);
      
      if (candidateRecipes.length === 0) {
        return [];
      }
      
      // Generate query embedding
      const queryEmbedding = this.generateQueryEmbedding({ query, meal_type }, { dietary_restrictions });
      
      // Rank recipes by relevance
      const rankedRecipes = candidateRecipes.map(recipe => {
        const recipeEmbedding = this.generateEmbedding(recipe);
        const relevanceScore = this.cosineSimilarity(queryEmbedding, recipeEmbedding);
        
        return {
          ...recipe.toJSON(),
          id: recipe.id,
          _id: recipe.id, // For compatibility
          relevance_score: relevanceScore
        };
      });
      
      // Sort by relevance
      rankedRecipes.sort((a, b) => b.relevance_score - a.relevance_score);
      
      const topResults = rankedRecipes.slice(0, limit);
      console.log(`  Returning top ${topResults.length} recipes`);
      
      return topResults;
      
    } catch (error) {
      console.error('❌ RAG search error:', error);
      return [];
    }
  }

  /**
   * Generate query embedding based on user preferences
   */
  generateQueryEmbedding(userQuery, preferences) {
    const features = [];
    
    const allDietaryTags = [
      'vegan', 'vegetarian', 'pescatarian', 'gluten-free', 'dairy-free',
      'keto', 'paleo', 'whole30', 'low-carb', 'low-fat', 'mediterranean',
      'diabetic-friendly', 'low-sodium', 'high-protein'
    ];
    
    allDietaryTags.forEach(tag => {
      const hasPreference = preferences?.dietary_restrictions?.includes(tag) ? 1 : 0;
      features.push(hasPreference);
    });
    
    features.push((preferences?.calorie_target || 500) / 1000);
    features.push((preferences?.protein_target || 30) / 100);
    features.push((preferences?.carbs_target || 50) / 100);
    features.push((preferences?.fats_target || 20) / 100);
    
    const cuisines = ['American', 'Italian', 'Mexican', 'Asian', 'Mediterranean', 
                     'Indian', 'Thai', 'Japanese', 'French', 'Greek'];
    cuisines.forEach(cuisine => {
      const hasCuisine = preferences?.cuisine_preferences?.includes(cuisine) ? 1 : 0;
      features.push(hasCuisine);
    });
    
    const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
    mealTypes.forEach(meal => {
      features.push(userQuery.meal_type === meal ? 1 : 0);
    });
    
    return features;
  }

  /**
   * Retrieve relevant recipes based on user query
   */
  async retrieveRelevantRecipes(userQuery, preferences, limit = 10) {
    try {
      const where = {};
      
      if (userQuery.meal_type) {
        where.meal = userQuery.meal_type;
      }
      
      if (preferences?.cuisine_preferences?.length > 0) {
        where.cuisine = { [Op.in]: preferences.cuisine_preferences };
      }
      
      const candidateRecipes = await Recipe.findAll({
        where,
        limit: 100
      });
      
      const queryEmbedding = this.generateQueryEmbedding(userQuery, preferences);
      
      const rankedRecipes = candidateRecipes.map(recipe => {
        const recipeEmbedding = this.generateEmbedding(recipe);
        const relevanceScore = this.cosineSimilarity(queryEmbedding, recipeEmbedding);
        
        return {
          recipe,
          relevanceScore
        };
      });
      
      rankedRecipes.sort((a, b) => b.relevanceScore - a.relevanceScore);
      
      return rankedRecipes.slice(0, limit).map(item => ({
        id: item.recipe.id,
        title: item.recipe.title,
        relevance_score: item.relevanceScore,
        recipe: item.recipe
      }));
      
    } catch (error) {
      console.error('Error retrieving recipes:', error);
      return [];
    }
  }

  /**
   * Ingredient substitution using RAG
   */
  async findIngredientSubstitutes(originalIngredient, dietary_restrictions, allergies) {
    try {
      const original = await Ingredient.findOne({
        where: {
          label: { [Op.iLike]: `%${originalIngredient}%` }
        }
      });
      
      if (!original) {
        return this.getFallbackSubstitutes(originalIngredient);
      }
      
      const where = {
        category: original.category,
        id: { [Op.ne]: original.id }
      };
      
      if (allergies?.length > 0) {
        const excludePatterns = [];
        allergies.forEach(allergy => {
          excludePatterns.push({ label: { [Op.notILike]: `%${allergy}%` } });
        });
        where[Op.and] = excludePatterns;
      }
      
      const candidates = await Ingredient.findAll({
        where,
        limit: 20
      });
      
      const rankedSubstitutes = candidates.map(candidate => {
        const origNutrition = original.nutrition;
        const candNutrition = candidate.nutrition;
        
        const calorieDiff = Math.abs(origNutrition.calories - candNutrition.calories);
        const proteinDiff = Math.abs(origNutrition.protein - candNutrition.protein);
        const carbDiff = Math.abs(origNutrition.carbs - candNutrition.carbs);
        const fatDiff = Math.abs(origNutrition.fats - candNutrition.fats);
        
        const similarity = 1 / (1 + calorieDiff/100 + proteinDiff/10 + carbDiff/10 + fatDiff/10);
        
        return {
          name: candidate.label,
          quantity_ratio: '1:1',
          notes: `Similar nutritional profile to ${originalIngredient}`,
          nutritional_impact: `${candNutrition.calories} cal, ${candNutrition.protein}g protein`,
          similarity_score: similarity
        };
      });
      
      rankedSubstitutes.sort((a, b) => b.similarity_score - a.similarity_score);
      
      return rankedSubstitutes.slice(0, 5);
      
    } catch (error) {
      console.error('Error finding substitutes:', error);
      return this.getFallbackSubstitutes(originalIngredient);
    }
  }

  /**
   * Fallback substitutes when database lookup fails
   */
  getFallbackSubstitutes(ingredient) {
    const commonSubs = {
      'butter': [
        { name: 'coconut oil', quantity_ratio: '1:1', notes: 'For baking and cooking' },
        { name: 'olive oil', quantity_ratio: '3/4:1', notes: 'Best for savory dishes' }
      ],
      'milk': [
        { name: 'almond milk', quantity_ratio: '1:1', notes: 'Lower calorie option' },
        { name: 'oat milk', quantity_ratio: '1:1', notes: 'Creamier texture' }
      ],
      'eggs': [
        { name: 'flax eggs', quantity_ratio: '1:1', notes: '1 tbsp ground flax + 3 tbsp water per egg' },
        { name: 'applesauce', quantity_ratio: '1/4 cup:1 egg', notes: 'For baking' }
      ],
      'flour': [
        { name: 'almond flour', quantity_ratio: '1:1', notes: 'Gluten-free' },
        { name: 'coconut flour', quantity_ratio: '1/4:1', notes: 'Very absorbent' }
      ]
    };
    
    const lowerIngredient = ingredient.toLowerCase().trim();
    
    for (const [key, subs] of Object.entries(commonSubs)) {
      if (lowerIngredient.includes(key) || key.includes(lowerIngredient)) {
        return subs;
      }
    }
    
    return [{
      name: 'No specific substitute found',
      quantity_ratio: 'varies',
      notes: `Try searching online for "${ingredient} substitute"`
    }];
  }
}

// Export both the class instance and the searchRecipesWithRAG function
const ragServiceInstance = new RAGService();

module.exports = ragServiceInstance;
module.exports.searchRecipesWithRAG = ragServiceInstance.searchRecipesWithRAG.bind(ragServiceInstance);