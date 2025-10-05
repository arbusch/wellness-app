// api/scripts/fetch-more-snacks.js
// Focused script to add more snack variety, especially vegan options

require('dotenv').config();
const axios = require('axios');
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

const SPOONACULAR_KEY = process.env.SPOONACULAR_API_KEY;

if (!SPOONACULAR_KEY) {
  console.error('❌ SPOONACULAR_API_KEY not found in .env file');
  process.exit(1);
}

// EXTENSIVE SNACK QUERIES - focusing on variety and vegan options
const SNACK_QUERIES = [
  // Vegan snacks
  { query: 'vegan energy balls', diet: 'vegan', maxCalories: 250, maxReadyTime: 15, count: 5 },
  { query: 'vegan protein bars', diet: 'vegan', maxCalories: 250, maxReadyTime: 10, count: 4 },
  { query: 'vegan smoothie bowl', diet: 'vegan', maxCalories: 300, maxReadyTime: 10, count: 4 },
  { query: 'vegan trail mix', diet: 'vegan', maxCalories: 200, maxReadyTime: 5, count: 4 },
  { query: 'vegan fruit salad', diet: 'vegan', maxCalories: 200, maxReadyTime: 10, count: 4 },
  { query: 'vegan chia pudding', diet: 'vegan', maxCalories: 250, maxReadyTime: 10, count: 4 },
  { query: 'vegan nice cream', diet: 'vegan', maxCalories: 200, maxReadyTime: 5, count: 3 },
  { query: 'vegan hummus', diet: 'vegan', maxCalories: 180, maxReadyTime: 10, count: 4 },
  { query: 'vegan guacamole', diet: 'vegan', maxCalories: 150, maxReadyTime: 10, count: 3 },
  { query: 'vegan salsa', diet: 'vegan', maxCalories: 100, maxReadyTime: 10, count: 3 },
  { query: 'roasted chickpeas', diet: 'vegan', maxCalories: 200, maxReadyTime: 30, count: 3 },
  { query: 'kale chips', diet: 'vegan', maxCalories: 150, maxReadyTime: 25, count: 3 },
  { query: 'vegan popcorn', diet: 'vegan', maxCalories: 150, maxReadyTime: 10, count: 3 },
  { query: 'date energy bites', diet: 'vegan', maxCalories: 200, maxReadyTime: 15, count: 3 },
  { query: 'vegan banana bread muffin', diet: 'vegan', maxCalories: 250, maxReadyTime: 30, count: 3 },
  
  // Fruit-based snacks
  { query: 'fruit kebabs', maxCalories: 150, maxReadyTime: 10, count: 3 },
  { query: 'apple slices peanut butter', maxCalories: 200, maxReadyTime: 5, count: 3 },
  { query: 'berry smoothie', maxCalories: 250, maxReadyTime: 5, count: 3 },
  { query: 'frozen fruit bars', maxCalories: 150, maxReadyTime: 5, count: 3 },
  { query: 'watermelon feta salad', maxCalories: 200, maxReadyTime: 10, count: 2 },
  
  // Veggie-based snacks
  { query: 'cucumber hummus', maxCalories: 150, maxReadyTime: 5, count: 3 },
  { query: 'carrot sticks dip', maxCalories: 150, maxReadyTime: 10, count: 3 },
  { query: 'caprese skewers', maxCalories: 200, maxReadyTime: 10, count: 3 },
  { query: 'stuffed cherry tomatoes', maxCalories: 150, maxReadyTime: 15, count: 2 },
  { query: 'veggie spring rolls', maxCalories: 200, maxReadyTime: 20, count: 3 },
  
  // Nut and seed snacks
  { query: 'almond butter balls', maxCalories: 200, maxReadyTime: 10, count: 3 },
  { query: 'sunflower seed crackers', maxCalories: 200, maxReadyTime: 20, count: 2 },
  { query: 'mixed nuts', maxCalories: 200, maxReadyTime: 5, count: 2 },
  { query: 'pumpkin seeds', maxCalories: 180, maxReadyTime: 20, count: 2 },
  
  // Protein snacks
  { query: 'edamame', maxCalories: 150, maxReadyTime: 10, count: 3 },
  { query: 'protein shake', maxCalories: 250, maxReadyTime: 5, count: 3 },
  { query: 'greek yogurt parfait', maxCalories: 250, maxReadyTime: 5, count: 3 },
  { query: 'cottage cheese fruit', maxCalories: 200, maxReadyTime: 5, count: 2 },
  { query: 'hard boiled eggs', maxCalories: 150, maxReadyTime: 15, count: 2 },
  
  // Quick grab snacks
  { query: 'rice cakes avocado', maxCalories: 200, maxReadyTime: 5, count: 3 },
  { query: 'granola', maxCalories: 200, maxReadyTime: 5, count: 2 },
  { query: 'protein muffins', maxCalories: 250, maxReadyTime: 30, count: 2 },
  { query: 'energy bars homemade', maxCalories: 250, maxReadyTime: 15, count: 3 },
  
  // Dips and spreads
  { query: 'tzatziki', maxCalories: 150, maxReadyTime: 10, count: 2 },
  { query: 'baba ganoush', maxCalories: 150, maxReadyTime: 15, count: 2 },
  { query: 'bean dip', maxCalories: 180, maxReadyTime: 10, count: 2 },
  
  // General snack categories
  { type: 'fingerfood', maxCalories: 250, maxReadyTime: 20, count: 5 },
  { type: 'snack', diet: 'vegetarian', maxCalories: 250, maxReadyTime: 20, count: 5 },
  { type: 'appetizer', maxCalories: 200, maxReadyTime: 20, count: 4 },
];

let apiCallCount = 0;
const MAX_CALLS = 150;

async function fetchRecipes(params, count) {
  if (apiCallCount >= MAX_CALLS) {
    console.log(`\n⚠️  Reached API limit (${MAX_CALLS} calls)`);
    return [];
  }

  try {
    const description = params.query || `${params.diet || ''} ${params.type || 'snack'}`;
    console.log(`\n🔍 Fetching ${count} "${description.trim()}" recipes...`);
    
    const apiParams = {
      apiKey: SPOONACULAR_KEY,
      number: count,
      addRecipeInformation: true,
      fillIngredients: true,
      addRecipeNutrition: true,
      instructionsRequired: true,
      minCalories: 30,
      sort: 'random',
      offset: Math.floor(Math.random() * 30)
    };
    
    if (params.query) apiParams.query = params.query;
    if (params.diet) apiParams.diet = params.diet;
    if (params.type) apiParams.type = params.type;
    if (params.maxCalories) apiParams.maxCalories = params.maxCalories;
    if (params.maxReadyTime) apiParams.maxReadyTime = params.maxReadyTime;
    
    const response = await axios.get('https://api.spoonacular.com/recipes/complexSearch', {
      params: apiParams
    });

    apiCallCount++;
    console.log(`  ✓ Retrieved ${response.data.results.length} recipes (API calls: ${apiCallCount}/${MAX_CALLS})`);
    
    return response.data.results;
  } catch (error) {
    console.error(`  ❌ Error:`, error.message);
    if (error.response?.status === 402) {
      console.error('  💳 API quota exceeded');
    }
    return [];
  }
}

function mapMealType(dishTypes, recipeName) {
  // Force snack classification for our queries
  const nameLower = recipeName.toLowerCase();
  const snackKeywords = [
    'ball', 'bite', 'bar', 'smoothie', 'trail mix', 'chip', 'popcorn',
    'hummus', 'dip', 'salsa', 'energy', 'protein', 'snack', 'parfait',
    'kebab', 'skewer', 'stick', 'cup'
  ];
  
  if (snackKeywords.some(kw => nameLower.includes(kw))) {
    return 'snack';
  }
  
  if (!dishTypes || dishTypes.length === 0) return 'snack';
  
  const type = dishTypes[0].toLowerCase();
  const mapping = {
    'snack': 'snack',
    'fingerfood': 'snack',
    'appetizer': 'snack',
    'dessert': 'snack',
    'beverage': 'snack',
    'drink': 'snack'
  };
  
  return mapping[type] || 'snack';
}

function mapCuisine(cuisines) {
  if (!cuisines || cuisines.length === 0) return 'International';
  
  const validCuisines = [
    'American', 'Italian', 'Mexican', 'Thai', 'Indian', 
    'Japanese', 'Mediterranean', 'French', 'Asian', 'Chinese'
  ];
  
  for (const cuisine of cuisines) {
    if (validCuisines.includes(cuisine)) return cuisine;
    if (cuisine === 'Chinese' || cuisine === 'Korean' || cuisine === 'Vietnamese') {
      return 'Asian';
    }
  }
  
  return cuisines[0] || 'International';
}

function extractDietaryTags(recipe) {
  const tags = [];
  
  if (recipe.vegan) {
    tags.push('vegan', 'dairy-free', 'plant-based');
  } else if (recipe.vegetarian) {
    tags.push('vegetarian');
  }
  
  if (recipe.glutenFree) tags.push('gluten-free');
  if (recipe.dairyFree && !recipe.vegan) tags.push('dairy-free');
  if (recipe.veryHealthy) tags.push('healthy');
  
  const nutrition = recipe.nutrition?.nutrients || [];
  const carbs = nutrition.find(n => n.name === 'Carbohydrates')?.amount || 0;
  const protein = nutrition.find(n => n.name === 'Protein')?.amount || 0;
  
  if (carbs < 20) tags.push('keto', 'low-carb');
  else if (carbs < 50) tags.push('low-carb');
  
  if (protein > 15) tags.push('high-protein');
  
  return [...new Set(tags)];
}

function extractNutrition(recipe) {
  const nutrients = recipe.nutrition?.nutrients || [];
  
  return {
    calories: Math.round(nutrients.find(n => n.name === 'Calories')?.amount || 0),
    protein: Math.round(nutrients.find(n => n.name === 'Protein')?.amount || 0),
    carbs: Math.round(nutrients.find(n => n.name === 'Carbohydrates')?.amount || 0),
    fats: Math.round(nutrients.find(n => n.name === 'Fat')?.amount || 0)
  };
}

function normalizeUnit(unit) {
  const unitLower = (unit || '').toLowerCase();
  
  if (['cup', 'cups', 'c'].includes(unitLower)) return 'ml';
  if (['tablespoon', 'tablespoons', 'tbsp', 'tbs'].includes(unitLower)) return 'ml';
  if (['teaspoon', 'teaspoons', 'tsp'].includes(unitLower)) return 'ml';
  if (['ml', 'milliliter', 'milliliters'].includes(unitLower)) return 'ml';
  if (['l', 'liter', 'liters'].includes(unitLower)) return 'ml';
  
  if (['g', 'gram', 'grams', 'gr'].includes(unitLower)) return 'gram';
  if (['kg', 'kilogram', 'kilograms'].includes(unitLower)) return 'gram';
  if (['oz', 'ounce', 'ounces'].includes(unitLower)) return 'gram';
  if (['lb', 'pound', 'pounds', 'lbs'].includes(unitLower)) return 'gram';
  
  if (['piece', 'pieces', 'whole', 'clove', 'cloves', ''].includes(unitLower)) return 'piece';
  
  return 'gram';
}

function normalizeQuantity(amount, unit) {
  const unitLower = (unit || '').toLowerCase();
  
  if (['cup', 'cups', 'c'].includes(unitLower)) return Math.round(amount * 240);
  if (['tablespoon', 'tablespoons', 'tbsp', 'tbs'].includes(unitLower)) return Math.round(amount * 15);
  if (['teaspoon', 'teaspoons', 'tsp'].includes(unitLower)) return Math.round(amount * 5);
  if (['l', 'liter', 'liters'].includes(unitLower)) return Math.round(amount * 1000);
  
  if (['kg', 'kilogram', 'kilograms'].includes(unitLower)) return Math.round(amount * 1000);
  if (['oz', 'ounce', 'ounces'].includes(unitLower)) return Math.round(amount * 28.35);
  if (['lb', 'pound', 'pounds', 'lbs'].includes(unitLower)) return Math.round(amount * 453.6);
  
  return Math.round(amount * 10) / 10;
}

function extractIngredients(recipe) {
  if (!recipe.extendedIngredients) return [];
  
  return recipe.extendedIngredients
    .filter(ing => ing.amount > 0)
    .map(ing => ({
      name: ing.nameClean || ing.name,
      quantity: normalizeQuantity(ing.amount, ing.unit),
      unit: normalizeUnit(ing.unit)
    }));
}

function extractPreparation(recipe) {
  if (!recipe.analyzedInstructions || recipe.analyzedInstructions.length === 0) {
    return [];
  }
  
  const steps = recipe.analyzedInstructions[0].steps || [];
  
  return steps.map(step => ({
    step: step.number,
    description: step.step,
    ingredients: (step.ingredients || []).map(i => i.name)
  }));
}

function validateRecipe(recipe, ingredients, preparation, nutrition) {
  const errors = [];
  
  if (!recipe.title || recipe.title.length < 5) {
    errors.push('Invalid title');
  }
  
  if (ingredients.length < 2) {
    errors.push('Too few ingredients');
  }
  
  if (preparation.length < 1) {
    errors.push('No preparation steps');
  }
  
  // STRICT SNACK VALIDATION
  if (nutrition.calories > 350) {
    errors.push(`Too high in calories: ${nutrition.calories}`);
  }
  
  if (nutrition.calories < 30) {
    errors.push(`Too low in calories: ${nutrition.calories}`);
  }
  
  if (recipe.readyInMinutes > 45) {
    errors.push(`Prep time too long: ${recipe.readyInMinutes} min`);
  }
  
  if (ingredients.length > 15) {
    errors.push(`Too many ingredients: ${ingredients.length}`);
  }
  
  const title = recipe.title.toLowerCase();
  const mainCourseKeywords = [
    'casserole', 'lasagna', 'roast chicken', 'baked chicken',
    'pot roast', 'meatloaf', 'stuffed pepper', 'enchilada platter'
  ];
  
  if (mainCourseKeywords.some(kw => title.includes(kw))) {
    errors.push('Contains main course keywords');
  }
  
  return errors;
}

async function saveRecipe(recipe) {
  try {
    const ingredients = extractIngredients(recipe);
    const nutrition = extractNutrition(recipe);
    const preparation = extractPreparation(recipe);
    const dietaryTags = extractDietaryTags(recipe);
    const mealType = mapMealType(recipe.dishTypes, recipe.title);
    
    const validationErrors = validateRecipe(recipe, ingredients, preparation, nutrition);
    
    if (validationErrors.length > 0) {
      console.log(`  ⊘ Skipping "${recipe.title}": ${validationErrors.join(', ')}`);
      return false;
    }
    
    const existsQuery = 'SELECT id FROM recipes WHERE title = $1 LIMIT 1';
    const existsResult = await pool.query(existsQuery, [recipe.title]);
    
    if (existsResult.rows.length > 0) {
      console.log(`  ⊘ Duplicate: ${recipe.title}`);
      return false;
    }
    
    const summary = recipe.summary
      ? recipe.summary.replace(/<[^>]*>/g, '').substring(0, 500)
      : `A delicious ${mapCuisine(recipe.cuisines)} snack recipe.`;
    
    const query = `
      INSERT INTO recipes (
        id, title, cuisine, meal, servings, ingredients, summary, 
        time, difficulty_level, dietary_tags, nutritional_info, 
        source, img, preparation, rating, rating_count,
        "createdAt", "updatedAt"
      ) VALUES (
        gen_random_uuid(),
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
        NOW(), NOW()
      )
    `;
    
    const values = [
      recipe.title,
      mapCuisine(recipe.cuisines),
      mealType,
      recipe.servings || 1,
      JSON.stringify(ingredients),
      summary,
      recipe.readyInMinutes || 10,
      recipe.readyInMinutes > 30 ? 'medium' : 'easy',
      JSON.stringify(dietaryTags),
      JSON.stringify(nutrition),
      'spoonacular',
      recipe.image || null,
      JSON.stringify(preparation),
      recipe.spoonacularScore ? Math.min(5, recipe.spoonacularScore / 20) : 4.0,
      recipe.aggregateLikes || 50
    ];
    
    await pool.query(query, values);
    console.log(`  ✓ Saved: ${recipe.title} [${dietaryTags.join(', ')}] (${nutrition.calories} cal)`);
    return true;
  } catch (error) {
    console.error(`  ❌ Error saving ${recipe.title}:`, error.message);
    return false;
  }
}

async function main() {
  console.log('🥜 Snack Recipe Fetcher\n');
  
  const currentSnacks = await pool.query(
    "SELECT COUNT(*) as total FROM recipes WHERE meal = 'snack'"
  );
  const currentVeganSnacks = await pool.query(
    "SELECT COUNT(*) as total FROM recipes WHERE meal = 'snack' AND dietary_tags::jsonb ? 'vegan'"
  );
  
  console.log(`Current snacks in database: ${currentSnacks.rows[0].total}`);
  console.log(`Current vegan snacks: ${currentVeganSnacks.rows[0].total}\n`);
  
  let totalSaved = 0;
  let totalFetched = 0;
  let totalSkipped = 0;
  
  for (const query of SNACK_QUERIES) {
    if (apiCallCount >= MAX_CALLS) {
      console.log('\n⚠️  API limit reached. Stopping.');
      break;
    }
    
    const recipes = await fetchRecipes(query, query.count);
    totalFetched += recipes.length;
    
    for (const recipe of recipes) {
      const saved = await saveRecipe(recipe);
      if (saved) {
        totalSaved++;
      } else {
        totalSkipped++;
      }
      
      await new Promise(resolve => setTimeout(resolve, 150));
    }
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 Final Summary:');
  console.log(`  API calls used: ${apiCallCount}/${MAX_CALLS}`);
  console.log(`  Recipes fetched: ${totalFetched}`);
  console.log(`  Recipes saved: ${totalSaved}`);
  console.log(`  Recipes skipped: ${totalSkipped}`);
  
  const finalSnacks = await pool.query(
    "SELECT COUNT(*) as total FROM recipes WHERE meal = 'snack'"
  );
  const finalVeganSnacks = await pool.query(
    "SELECT COUNT(*) as total FROM recipes WHERE meal = 'snack' AND dietary_tags::jsonb ? 'vegan'"
  );
  
  console.log(`\n📊 Final Snack Counts:`);
  console.log(`  Total snacks: ${finalSnacks.rows[0].total}`);
  console.log(`  Vegan snacks: ${finalVeganSnacks.rows[0].total}`);
  console.log(`  New snacks added: ${parseInt(finalSnacks.rows[0].total) - parseInt(currentSnacks.rows[0].total)}`);
  console.log(`  New vegan snacks: ${parseInt(finalVeganSnacks.rows[0].total) - parseInt(currentVeganSnacks.rows[0].total)}\n`);
  
  await pool.end();
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});