// api/services/ai/ragService.js
const { Recipe, Ingredient, Sequelize } = require('../../models');
const { Op } = require('sequelize');
const openAIClient = require('./openAIclient');

/**
 * RAG Service for Recipe Retrieval and Generation
 * Implements vector similarity search and augmented generation
 */

/**
 * Generate embedding for text using OpenAI
 * Updated to use text-embedding-3-small which is more widely available
 */
async function generateEmbedding(text) {
  try {
    const response = await openAIClient.embeddings.create({
      model: "text-embedding-3-small", // Updated model - more widely available
      input: text,
    });
    
    return response.data[0].embedding;
  } catch (error) {
    console.error('Error generating embedding:', error);
    // Return null to fallback to non-vector search
    return null;
  }
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(vec1, vec2) {
  if (!vec1 || !vec2 || vec1.length !== vec2.length) return 0;
  
  let dotProduct = 0;
  let norm1 = 0;
  let norm2 = 0;
  
  for (let i = 0; i < vec1.length; i++) {
    dotProduct += vec1[i] * vec2[i];
    norm1 += vec1[i] * vec1[i];
    norm2 += vec2[i] * vec2[i];
  }
  
  return dotProduct / (Math.sqrt(norm1) * Math.sqrt(norm2));
}

/**
 * Find similar recipes using RAG with graceful fallback
 */
async function findSimilarRecipesRAG({
  meal_type,
  cuisine,
  calorie_range,
  dietary_restrictions,
  avoid_ingredients,
  limit = 5
}) {
  // Build where clause for database query
  const whereClause = {};
  
  if (meal_type) {
    whereClause.meal = meal_type;
  }
  
  if (cuisine) {
    whereClause.cuisine = cuisine;
  }
  
  if (dietary_restrictions?.length > 0) {
    whereClause.dietary_tags = {
      [Op.contains]: dietary_restrictions
    };
  }
  
  if (calorie_range) {
    // Use PostgreSQL CAST for JSONB field
    whereClause[Op.and] = [
      ...(whereClause[Op.and] || []),
      {
        [Op.and]: [
          { 
            [`nutritional_info.calories`]: { 
              [Op.ne]: null 
            }
          }
        ]
      }
    ];
    
    // Add calorie range check using raw SQL for JSONB
    whereClause[Op.and].push(
      Sequelize.literal(`CAST(("nutritional_info"->>'calories') AS DOUBLE PRECISION) BETWEEN ${calorie_range.min} AND ${calorie_range.max}`)
    );
  }
  
  // Try to use vector search if available
  let queryEmbedding = null;
  const searchText = `${meal_type} ${cuisine || ''} ${dietary_restrictions?.join(' ') || ''}`.trim();
  
  try {
    queryEmbedding = await generateEmbedding(searchText);
  } catch (error) {
    console.log('Falling back to non-vector search due to embedding error');
  }
  
  // Get candidate recipes
  const candidates = await Recipe.findAll({
    where: whereClause,
    limit: queryEmbedding ? limit * 3 : limit // Get more candidates if we'll rank by similarity
  });
  
  // If we have embeddings and candidates, rank by similarity
  if (queryEmbedding && candidates.length > 0 && candidates.some(r => r.embedding)) {
    const rankedCandidates = candidates
      .map(recipe => ({
        recipe,
        similarity: recipe.embedding && recipe.embedding.length === queryEmbedding.length
          ? cosineSimilarity(queryEmbedding, recipe.embedding) 
          : 0
      }))
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
    
    // Filter out recipes with avoided ingredients
    if (avoid_ingredients?.length > 0) {
      return rankedCandidates
        .filter(({ recipe }) => {
          const ingredientNames = recipe.ingredients.map(i => i.name?.toLowerCase() || '');
          return !avoid_ingredients.some(avoided => 
            ingredientNames.some(name => name.includes(avoided.toLowerCase()))
          );
        })
        .map(({ recipe }) => recipe);
    }
    
    return rankedCandidates.map(({ recipe }) => recipe);
  }
  
  // Fallback to non-vector search
  if (avoid_ingredients?.length > 0) {
    return candidates.filter(recipe => {
      const ingredientNames = recipe.ingredients.map(i => i.name?.toLowerCase() || '');
      return !avoid_ingredients.some(avoided => 
        ingredientNames.some(name => name.includes(avoided.toLowerCase()))
      );
    }).slice(0, limit);
  }
  
  return candidates.slice(0, limit);
}

/**
 * Augment prompt with retrieved recipes
 */
function augmentPromptWithRecipes(basePrompt, retrievedRecipes) {
  if (!retrievedRecipes || retrievedRecipes.length === 0) {
    return basePrompt;
  }
  
  let augmentedPrompt = basePrompt + '\n\nHere are some similar successful recipes for reference:\n\n';
  
  retrievedRecipes.forEach((recipe, index) => {
    augmentedPrompt += `Recipe ${index + 1}: ${recipe.title}\n`;
    augmentedPrompt += `- Cuisine: ${recipe.cuisine}\n`;
    augmentedPrompt += `- Calories: ${recipe.nutritional_info?.calories || 'N/A'}\n`;
    augmentedPrompt += `- Summary: ${recipe.summary}\n`;
    augmentedPrompt += `- Key Ingredients: ${recipe.ingredients.slice(0, 5).map(i => i.name).join(', ')}\n\n`;
  });
  
  augmentedPrompt += '\nUse these recipes as inspiration but create something unique that fits the specific requirements.';
  
  return augmentedPrompt;
}

/**
 * Generate recipe using RAG
 */
async function generateRecipeWithRAG({
  requirements,
  preferences,
  similarRecipes
}) {
  const basePrompt = `Create a recipe with these requirements:
    - Meal Type: ${requirements.meal_type}
    - Servings: ${requirements.servings || 2}
    - Dietary Restrictions: ${preferences.dietary_restrictions?.join(', ') || 'None'}
    - Avoid: ${[...(preferences.allergies || []), ...(preferences.disliked_ingredients || [])].join(', ') || 'None'}
    - Target Calories: ${requirements.calorie_target || 'Flexible'}
    - Cuisine Preference: ${requirements.cuisine || 'Any'}
  `;
  
  const augmentedPrompt = augmentPromptWithRecipes(basePrompt, similarRecipes);
  
  const completion = await openAIClient.chat.completions.create({
    model: process.env.OPENAI_MODEL || "gpt-4-turbo",
    messages: [
      { 
        role: "system", 
        content: "You are a professional chef creating recipes based on similar successful dishes. Generate recipes in valid JSON format with all measurements in grams or milliliters." 
      },
      { role: "user", content: augmentedPrompt }
    ],
    response_format: { type: "json_object" },
    temperature: 0.7
  });
  
  return JSON.parse(completion.choices[0].message.content);
}

/**
 * Update recipe embeddings in database (batch process)
 */
async function updateRecipeEmbeddings() {
  const recipes = await Recipe.findAll({
    where: {
      embedding: null
    },
    limit: 100 // Process in batches
  });
  
  for (const recipe of recipes) {
    const text = `${recipe.title} ${recipe.cuisine} ${recipe.summary} ${recipe.dietary_tags?.join(' ')}`;
    try {
      const embedding = await generateEmbedding(text);
      if (embedding) {
        await recipe.update({ embedding });
      }
    } catch (error) {
      console.log(`Skipping embedding for recipe ${recipe.id}`);
    }
    
    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log(`Updated embeddings for ${recipes.length} recipes`);
}

/**
 * Update ingredient embeddings
 */
async function updateIngredientEmbeddings() {
  const ingredients = await Ingredient.findAll({
    where: {
      embedding: null
    },
    limit: 100
  });
  
  for (const ingredient of ingredients) {
    const text = `${ingredient.label} ${ingredient.category}`;
    try {
      const embedding = await generateEmbedding(text);
      if (embedding) {
        await ingredient.update({ embedding });
      }
    } catch (error) {
      console.log(`Skipping embedding for ingredient ${ingredient.id}`);
    }
    
    // Rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log(`Updated embeddings for ${ingredients.length} ingredients`);
}

module.exports = {
  generateEmbedding,
  cosineSimilarity,
  findSimilarRecipesRAG,
  augmentPromptWithRecipes,
  generateRecipeWithRAG,
  updateRecipeEmbeddings,
  updateIngredientEmbeddings
};