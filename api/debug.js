// api/debug.js
// Run this with: node debug.js

const path = require('path');
const fs = require('fs');

console.log('🔍 Debugging Meal Planning Setup\n');

// Check directory structure
console.log('📁 Directory Structure:');
console.log('Current directory:', process.cwd());
console.log('Controllers exists?', fs.existsSync('./controllers'));
console.log('Src/controllers exists?', fs.existsSync('./src/controllers'));

// Check controller file
const controllerPaths = [
  './controllers/mealPlanningController.js',
  './src/controllers/mealPlanningController.js'
];

let controllerPath = null;
for (const p of controllerPaths) {
  if (fs.existsSync(p)) {
    controllerPath = p;
    console.log('✅ Controller found at:', p);
    break;
  }
}

if (!controllerPath) {
  console.log('❌ Controller not found!');
  process.exit(1);
}

// Check exports
try {
  const controller = require(controllerPath);
  console.log('\n📦 Controller exports:');
  const methods = Object.keys(controller);
  console.log('Total methods:', methods.length);
  console.log('Methods:', methods);
  
  // Check required methods
  const required = [
    'getPreferences',
    'createOrUpdatePreferences',
    'generateMealPlan',
    'getMealPlans',
    'searchRecipes',
    'getRecipeById',  // This one is often missing
    'generateCustomRecipe',
    'substituteIngredients',
    'adjustPortions',
    'updateMeal',
    'generateAlternatives',
    'regenerateMeal',
    'generateShoppingList',
    'getDailyNutrition',
    'generateNutritionalInsights'
  ];
  
  console.log('\n✔️ Checking required methods:');
  for (const method of required) {
    if (controller[method]) {
      console.log(`  ✅ ${method}`);
    } else {
      console.log(`  ❌ ${method} - MISSING!`);
    }
  }
} catch (err) {
  console.log('❌ Error loading controller:', err.message);
}

// Check routes file
console.log('\n📍 Checking routes:');
const routePath = './src/routes/mealPlanning.js';
if (fs.existsSync(routePath)) {
  const routeContent = fs.readFileSync(routePath, 'utf8');
  const match = routeContent.match(/require\(['"](.+?)['"].*mealPlanningController/);
  if (match) {
    console.log('Route imports from:', match[1]);
    
    // Check if path is correct
    const fromPath = path.dirname(routePath);
    const toPath = match[1];
    const resolvedPath = path.resolve(fromPath, toPath);
    console.log('Resolved path:', resolvedPath);
    console.log('File exists?', fs.existsSync(resolvedPath + '.js'));
  }
} else {
  console.log('Routes file not found at:', routePath);
}

// Check database
console.log('\n💾 Database check:');
const { sequelize } = require('./models');
sequelize.query('SELECT COUNT(*) as count FROM recipes')
  .then(([results]) => console.log('Recipes in DB:', results[0].count))
  .catch(err => console.log('Error checking recipes:', err.message));

sequelize.query('SELECT COUNT(*) as count FROM ingredients')
  .then(([results]) => console.log('Ingredients in DB:', results[0].count))
  .catch(err => console.log('Error checking ingredients:', err.message))
  .finally(() => sequelize.close());