// api/seeders/20250918-seed-500-recipes.js
'use strict';

const { v4: uuidv4 } = require('uuid');

module.exports = {
  up: async (queryInterface, Sequelize) => {

    // Fetch existing ingredients from the database first (use label and unit)
    const ingredientsRaw = await queryInterface.sequelize.query(
      'SELECT label, unit FROM ingredients',
      { type: Sequelize.QueryTypes.SELECT }
    );

    // Helper arrays
    const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
    const cuisines = ['American', 'Italian', 'Mediterranean', 'Asian', 'Mexican', 'French'];
    const difficultyLevels = ['easy', 'medium', 'hard'];
    const dietaryTagsPool = ['vegetarian', 'vegan', 'gluten-free', 'low-carb', 'keto', 'paleo', 'healthy'];

    // Generate 500 recipes
    const recipes = [];

    for (let i = 1; i <= 500; i++) {

      const meal = mealTypes[Math.floor(Math.random() * mealTypes.length)];
      const cuisine = cuisines[Math.floor(Math.random() * cuisines.length)];
      const difficulty = difficultyLevels[Math.floor(Math.random() * difficultyLevels.length)];

      // Pick random ingredients for this recipe
      const ingredientsCount = 3 + Math.floor(Math.random() * 7); // 3 to 9 ingredients
      const ingredientsList = [];
      for (let j = 0; j < ingredientsCount; j++) {
        const ing = ingredientsRaw[Math.floor(Math.random() * ingredientsRaw.length)];
        ingredientsList.push({
          label: ing.label,
          quantity: +(1 + Math.random() * 4).toFixed(2),
          unit: ing.unit
        });
      }

      // Random dietary tags
      const tags = dietaryTagsPool.filter(() => Math.random() > 0.7);

      // Random preparation steps
      const preparation = ingredientsList.map((ing, idx) => ({
        step: idx + 1,
        description: `Prepare ${ing.quantity} ${ing.unit} of ${ing.label}.`
      }));

      // Random nutritional info
      const nutritional_info = {
        calories: 200 + Math.floor(Math.random() * 400),
        protein: 10 + Math.floor(Math.random() * 30),
        carbs: 20 + Math.floor(Math.random() * 50),
        fats: 5 + Math.floor(Math.random() * 20)
      };

      recipes.push({
        id: uuidv4(),
        title: `${meal.charAt(0).toUpperCase() + meal.slice(1)} Recipe ${i}`,
        cuisine,
        meal,
        servings: 1 + Math.floor(Math.random() * 4),
        ingredients: JSON.stringify(ingredientsList),
        summary: `Delicious ${meal} recipe number ${i}.`,
        time: 10 + Math.floor(Math.random() * 50),
        difficulty_level: difficulty,
        dietary_tags: JSON.stringify(tags),
        source: 'database',
        preparation: JSON.stringify(preparation),
        nutritional_info: JSON.stringify(nutritional_info),
        embedding: JSON.stringify(Array(384).fill(0).map(() => Math.random())),
        rating: +(3 + Math.random() * 2).toFixed(1),
        rating_count: Math.floor(Math.random() * 200),
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }

    await queryInterface.bulkInsert('recipes', recipes);
    console.log(`Successfully seeded ${recipes.length} recipes`);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('recipes', null, {});
  }
};
