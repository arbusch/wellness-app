// ~/wellness-app/api/seeders/20250826000001-seed-ingredients-recipes.js
'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Check if ingredients already exist
    const existingIngredients = await queryInterface.sequelize.query(
      'SELECT COUNT(*) as count FROM ingredients',
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    if (existingIngredients[0].count > 0) {
      console.log('Ingredients already exist, skipping ingredient seeding');
    } else {
      // Seed ingredients
      const ingredients = [
        // Vegetables
        { id: 'ing_1', label: 'tomato', unit: 'gram', quantity: 100, nutrition: {calories: 18, carbs: 3.9, protein: 0.9, fats: 0.2}, category: 'vegetables' },
        { id: 'ing_2', label: 'onion', unit: 'gram', quantity: 100, nutrition: {calories: 40, carbs: 9.3, protein: 1.1, fats: 0.1}, category: 'vegetables' },
        { id: 'ing_3', label: 'garlic', unit: 'gram', quantity: 100, nutrition: {calories: 149, carbs: 33, protein: 6.4, fats: 0.5}, category: 'vegetables' },
        { id: 'ing_4', label: 'bell pepper', unit: 'gram', quantity: 100, nutrition: {calories: 31, carbs: 6, protein: 1, fats: 0.3}, category: 'vegetables' },
        { id: 'ing_5', label: 'carrot', unit: 'gram', quantity: 100, nutrition: {calories: 41, carbs: 10, protein: 0.9, fats: 0.2}, category: 'vegetables' },
        { id: 'ing_6', label: 'broccoli', unit: 'gram', quantity: 100, nutrition: {calories: 34, carbs: 7, protein: 2.8, fats: 0.4}, category: 'vegetables' },
        { id: 'ing_7', label: 'spinach', unit: 'gram', quantity: 100, nutrition: {calories: 23, carbs: 3.6, protein: 2.9, fats: 0.4}, category: 'vegetables' },
        { id: 'ing_8', label: 'cucumber', unit: 'gram', quantity: 100, nutrition: {calories: 16, carbs: 3.6, protein: 0.7, fats: 0.1}, category: 'vegetables' },
        { id: 'ing_9', label: 'zucchini', unit: 'gram', quantity: 100, nutrition: {calories: 17, carbs: 3.1, protein: 1.2, fats: 0.3}, category: 'vegetables' },
        { id: 'ing_10', label: 'mushroom', unit: 'gram', quantity: 100, nutrition: {calories: 22, carbs: 3.3, protein: 3.1, fats: 0.3}, category: 'vegetables' },
        
        // Proteins
        { id: 'ing_11', label: 'chicken breast', unit: 'gram', quantity: 100, nutrition: {calories: 165, carbs: 0, protein: 31, fats: 3.6}, category: 'proteins' },
        { id: 'ing_12', label: 'ground beef', unit: 'gram', quantity: 100, nutrition: {calories: 254, carbs: 0, protein: 26, fats: 17}, category: 'proteins' },
        { id: 'ing_13', label: 'salmon', unit: 'gram', quantity: 100, nutrition: {calories: 208, carbs: 0, protein: 20, fats: 13}, category: 'proteins' },
        { id: 'ing_14', label: 'tuna', unit: 'gram', quantity: 100, nutrition: {calories: 132, carbs: 0, protein: 28, fats: 1.3}, category: 'proteins' },
        { id: 'ing_15', label: 'eggs', unit: 'gram', quantity: 100, nutrition: {calories: 155, carbs: 1.1, protein: 13, fats: 11}, category: 'proteins' },
        { id: 'ing_16', label: 'tofu', unit: 'gram', quantity: 100, nutrition: {calories: 76, carbs: 1.9, protein: 8, fats: 4.8}, category: 'proteins' },
        { id: 'ing_17', label: 'black beans', unit: 'gram', quantity: 100, nutrition: {calories: 339, carbs: 63, protein: 21, fats: 0.9}, category: 'proteins' },
        { id: 'ing_18', label: 'chickpeas', unit: 'gram', quantity: 100, nutrition: {calories: 364, carbs: 61, protein: 19, fats: 6}, category: 'proteins' },
        { id: 'ing_19', label: 'lentils', unit: 'gram', quantity: 100, nutrition: {calories: 353, carbs: 60, protein: 26, fats: 1.1}, category: 'proteins' },
        { id: 'ing_20', label: 'greek yogurt', unit: 'gram', quantity: 100, nutrition: {calories: 59, carbs: 3.6, protein: 10, fats: 0.4}, category: 'proteins' },
        
        // Grains
        { id: 'ing_21', label: 'white rice', unit: 'gram', quantity: 100, nutrition: {calories: 370, carbs: 81, protein: 6.2, fats: 0.6}, category: 'grains' },
        { id: 'ing_22', label: 'brown rice', unit: 'gram', quantity: 100, nutrition: {calories: 362, carbs: 76, protein: 7.5, fats: 2.7}, category: 'grains' },
        { id: 'ing_23', label: 'quinoa', unit: 'gram', quantity: 100, nutrition: {calories: 368, carbs: 64, protein: 14, fats: 6.1}, category: 'grains' },
        { id: 'ing_24', label: 'pasta', unit: 'gram', quantity: 100, nutrition: {calories: 371, carbs: 75, protein: 13, fats: 1.5}, category: 'grains' },
        { id: 'ing_25', label: 'bread', unit: 'gram', quantity: 100, nutrition: {calories: 265, carbs: 49, protein: 9, fats: 3.2}, category: 'grains' },
        { id: 'ing_26', label: 'oats', unit: 'gram', quantity: 100, nutrition: {calories: 389, carbs: 66, protein: 17, fats: 6.9}, category: 'grains' },
        
        // Dairy
        { id: 'ing_27', label: 'milk', unit: 'gram', quantity: 100, nutrition: {calories: 42, carbs: 5, protein: 3.4, fats: 1}, category: 'dairy' },
        { id: 'ing_28', label: 'cheddar cheese', unit: 'gram', quantity: 100, nutrition: {calories: 402, carbs: 1.3, protein: 25, fats: 33}, category: 'dairy' },
        { id: 'ing_29', label: 'mozzarella', unit: 'gram', quantity: 100, nutrition: {calories: 280, carbs: 2.2, protein: 28, fats: 17}, category: 'dairy' },
        { id: 'ing_30', label: 'butter', unit: 'gram', quantity: 100, nutrition: {calories: 717, carbs: 0.1, protein: 0.9, fats: 81}, category: 'dairy' },
        
        // Fruits
        { id: 'ing_31', label: 'apple', unit: 'gram', quantity: 100, nutrition: {calories: 52, carbs: 14, protein: 0.3, fats: 0.2}, category: 'fruits' },
        { id: 'ing_32', label: 'banana', unit: 'gram', quantity: 100, nutrition: {calories: 89, carbs: 23, protein: 1.1, fats: 0.3}, category: 'fruits' },
        { id: 'ing_33', label: 'orange', unit: 'gram', quantity: 100, nutrition: {calories: 47, carbs: 12, protein: 0.9, fats: 0.1}, category: 'fruits' },
        { id: 'ing_34', label: 'strawberries', unit: 'gram', quantity: 100, nutrition: {calories: 32, carbs: 7.7, protein: 0.7, fats: 0.3}, category: 'fruits' },
        { id: 'ing_35', label: 'blueberries', unit: 'gram', quantity: 100, nutrition: {calories: 57, carbs: 14, protein: 0.7, fats: 0.3}, category: 'fruits' }
      ];

      // Add timestamps
      const now = new Date();
      const ingredientsWithTimestamps = ingredients.map(ing => ({
        ...ing,
        nutrition: JSON.stringify(ing.nutrition), // Ensure nutrition is stored as JSONB
        embedding: null,
        createdAt: now,
        updatedAt: now
      }));

      await queryInterface.bulkInsert('ingredients', ingredientsWithTimestamps);
      console.log('Ingredients seeded successfully');
    }

    // Check if recipes already exist
    const existingRecipes = await queryInterface.sequelize.query(
      'SELECT COUNT(*) as count FROM recipes',
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    if (existingRecipes[0].count > 0) {
      console.log('Recipes already exist, skipping recipe seeding');
    } else {
      // Seed recipes with correct schema
      const recipes = [
        {
          id: 'rec_1',
          title: 'Grilled Chicken Salad',  // Changed from 'name' to 'title'
          cuisine: 'Mediterranean',
          meal: 'lunch',
          servings: 2,
          ingredients: [  // JSONB array of ingredient objects
            { name: 'chicken breast', quantity: 200, unit: 'g' },
            { name: 'tomato', quantity: 100, unit: 'g' },
            { name: 'cucumber', quantity: 50, unit: 'g' },
            { name: 'spinach', quantity: 50, unit: 'g' }
          ],
          summary: 'Healthy grilled chicken with fresh vegetables',
          time: 30,
          difficulty_level: 'easy',
          dietary_tags: ['healthy', 'protein', 'low-carb'],
          source: 'rag-database',
          img: null,
          preparation: [
            'Grill chicken breast for 6-7 minutes per side',
            'Chop vegetables',
            'Mix all ingredients in a bowl',
            'Add dressing and serve'
          ],
          nutritional_info: {
            calories: 320,
            carbs: 12,
            protein: 35,
            fats: 15
          }
        },
        {
          id: 'rec_2',
          title: 'Quinoa Buddha Bowl',
          cuisine: 'Fusion',
          meal: 'dinner',
          servings: 2,
          ingredients: [
            { name: 'quinoa', quantity: 150, unit: 'g' },
            { name: 'broccoli', quantity: 100, unit: 'g' },
            { name: 'carrot', quantity: 80, unit: 'g' },
            { name: 'chickpeas', quantity: 100, unit: 'g' }
          ],
          summary: 'Nutritious bowl with quinoa, vegetables, and tahini dressing',
          time: 45,
          difficulty_level: 'medium',
          dietary_tags: ['vegetarian', 'healthy', 'meal-prep'],
          source: 'rag-database',
          img: null,
          preparation: [
            'Cook quinoa according to package instructions',
            'Roast vegetables at 400°F for 20 minutes',
            'Prepare tahini dressing',
            'Assemble bowl and drizzle with dressing'
          ],
          nutritional_info: {
            calories: 450,
            carbs: 65,
            protein: 18,
            fats: 12
          }
        },
        {
          id: 'rec_3',
          title: 'Salmon with Roasted Vegetables',
          cuisine: 'American',
          meal: 'dinner',
          servings: 2,
          ingredients: [
            { name: 'salmon', quantity: 200, unit: 'g' },
            { name: 'bell pepper', quantity: 100, unit: 'g' },
            { name: 'zucchini', quantity: 100, unit: 'g' },
            { name: 'onion', quantity: 50, unit: 'g' }
          ],
          summary: 'Omega-3 rich salmon with seasonal vegetables',
          time: 30,
          difficulty_level: 'easy',
          dietary_tags: ['healthy', 'omega-3', 'dinner'],
          source: 'rag-database',
          img: null,
          preparation: [
            'Preheat oven to 425°F',
            'Season salmon with herbs and lemon',
            'Arrange vegetables on baking sheet',
            'Bake for 15-20 minutes'
          ],
          nutritional_info: {
            calories: 380,
            carbs: 15,
            protein: 28,
            fats: 22
          }
        },
        {
          id: 'rec_4',
          title: 'Vegetable Stir Fry',
          cuisine: 'Asian',
          meal: 'dinner',
          servings: 3,
          ingredients: [
            { name: 'tofu', quantity: 200, unit: 'g' },
            { name: 'bell pepper', quantity: 100, unit: 'g' },
            { name: 'broccoli', quantity: 100, unit: 'g' },
            { name: 'mushroom', quantity: 80, unit: 'g' }
          ],
          summary: 'Quick and healthy vegetable stir fry with tofu',
          time: 25,
          difficulty_level: 'easy',
          dietary_tags: ['vegetarian', 'quick', 'asian'],
          source: 'rag-database',
          img: null,
          preparation: [
            'Press and cube tofu',
            'Heat oil in wok or large pan',
            'Stir fry vegetables for 5-7 minutes',
            'Add tofu and sauce, cook for 3 more minutes'
          ],
          nutritional_info: {
            calories: 280,
            carbs: 22,
            protein: 16,
            fats: 14
          }
        },
        {
          id: 'rec_5',
          title: 'Overnight Oats',
          cuisine: 'American',
          meal: 'breakfast',
          servings: 1,
          ingredients: [
            { name: 'oats', quantity: 50, unit: 'g' },
            { name: 'milk', quantity: 150, unit: 'ml' },
            { name: 'banana', quantity: 100, unit: 'g' },
            { name: 'blueberries', quantity: 50, unit: 'g' }
          ],
          summary: 'Healthy breakfast prepared the night before',
          time: 5,
          difficulty_level: 'easy',
          dietary_tags: ['breakfast', 'meal-prep', 'healthy'],
          source: 'rag-database',
          img: null,
          preparation: [
            'Mix oats with milk or yogurt',
            'Add fruits and nuts',
            'Refrigerate overnight',
            'Enjoy cold or warmed up'
          ],
          nutritional_info: {
            calories: 340,
            carbs: 58,
            protein: 12,
            fats: 7
          }
        }
      ];

      // Add timestamps and ensure all fields are properly formatted
      const now = new Date();
      const recipesWithMeta = recipes.map(recipe => ({
        ...recipe,
        ingredients: JSON.stringify(recipe.ingredients),      // 👈 FIX
        preparation: JSON.stringify(recipe.preparation),      // 👈 FIX
        nutritional_info: JSON.stringify(recipe.nutritional_info),  // 👈 FIX
        dietary_tags: recipe.dietary_tags || [],        embedding: null,
        rating: 0,
        rating_count: 0,
        createdAt: now,
        updatedAt: now
      }));

      await queryInterface.bulkInsert('recipes', recipesWithMeta);
      console.log('Recipes seeded successfully');
    }

    // Note: recipe_ingredients table is not needed since recipes store ingredients as JSONB
  },

  down: async (queryInterface, Sequelize) => {
    // Delete in reverse order due to foreign key constraints
    await queryInterface.bulkDelete('recipes', null, {});
    await queryInterface.bulkDelete('ingredients', null, {});
  }
};