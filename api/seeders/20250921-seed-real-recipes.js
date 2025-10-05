// api/seeders/20250921-seed-real-recipes.js
'use strict';

const { v4: uuidv4 } = require('uuid');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const recipes = [
      // BREAKFAST RECIPES
      {
        id: 'b1-' + Date.now(),
        title: 'Overnight Oats with Berries',
        cuisine: 'American',
        meal: 'breakfast',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Rolled oats', quantity: 1, unit: 'cup' },
          { name: 'Almond milk', quantity: 1, unit: 'cup' },
          { name: 'Greek yogurt', quantity: 0.5, unit: 'cup' },
          { name: 'Mixed berries', quantity: 1, unit: 'cup' },
          { name: 'Honey', quantity: 2, unit: 'tbsp' },
          { name: 'Chia seeds', quantity: 2, unit: 'tbsp' }
        ]),
        summary: 'Healthy no-cook breakfast prepared overnight',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        nutritional_info: JSON.stringify({
          calories: 320,
          protein: 12,
          carbs: 48,
          fats: 8
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Mix oats, milk, yogurt in a jar' },
          { step: 2, description: 'Add honey and chia seeds' },
          { step: 3, description: 'Refrigerate overnight' },
          { step: 4, description: 'Top with berries before serving' }
        ]),
        rating: 4.8,
        rating_count: 245,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'b2-' + Date.now(),
        title: 'Scrambled Eggs with Spinach',
        cuisine: 'American',
        meal: 'breakfast',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Eggs', quantity: 3, unit: 'large' },
          { name: 'Spinach', quantity: 1, unit: 'cup' },
          { name: 'Butter', quantity: 1, unit: 'tbsp' },
          { name: 'Salt', quantity: 0.25, unit: 'tsp' },
          { name: 'Black pepper', quantity: 0.25, unit: 'tsp' },
          { name: 'Whole wheat toast', quantity: 2, unit: 'slices' }
        ]),
        summary: 'Classic protein-rich breakfast',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian']),
        nutritional_info: JSON.stringify({
          calories: 380,
          protein: 24,
          carbs: 28,
          fats: 18
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Whisk eggs with salt and pepper' },
          { step: 2, description: 'Melt butter in pan' },
          { step: 3, description: 'Add spinach, cook until wilted' },
          { step: 4, description: 'Add eggs, scramble gently' }
        ]),
        rating: 4.6,
        rating_count: 189,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'b3-' + Date.now(),
        title: 'Vegan Smoothie Bowl',
        cuisine: 'American',
        meal: 'breakfast',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Frozen acai', quantity: 100, unit: 'g' },
          { name: 'Banana', quantity: 1, unit: 'whole' },
          { name: 'Almond milk', quantity: 0.5, unit: 'cup' },
          { name: 'Granola', quantity: 0.25, unit: 'cup' },
          { name: 'Sliced almonds', quantity: 2, unit: 'tbsp' },
          { name: 'Coconut flakes', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Refreshing vegan breakfast bowl',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegan', 'dairy-free']),
        nutritional_info: JSON.stringify({
          calories: 340,
          protein: 8,
          carbs: 52,
          fats: 12
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Blend acai, banana, and almond milk' },
          { step: 2, description: 'Pour into bowl' },
          { step: 3, description: 'Top with granola, almonds, and coconut' }
        ]),
        rating: 4.7,
        rating_count: 312,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // LUNCH RECIPES
      {
        id: 'l1-' + Date.now(),
        title: 'Grilled Chicken Caesar Wrap',
        cuisine: 'American',
        meal: 'lunch',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Chicken breast', quantity: 300, unit: 'g' },
          { name: 'Romaine lettuce', quantity: 2, unit: 'cups' },
          { name: 'Caesar dressing', quantity: 4, unit: 'tbsp' },
          { name: 'Parmesan cheese', quantity: 0.25, unit: 'cup' },
          { name: 'Whole wheat tortillas', quantity: 2, unit: 'large' },
          { name: 'Cherry tomatoes', quantity: 1, unit: 'cup' }
        ]),
        summary: 'Healthy twist on classic Caesar salad',
        time: 20,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({
          calories: 420,
          protein: 35,
          carbs: 32,
          fats: 16
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Grill chicken until cooked through' },
          { step: 2, description: 'Slice chicken into strips' },
          { step: 3, description: 'Mix lettuce with dressing and cheese' },
          { step: 4, description: 'Fill tortillas and wrap' }
        ]),
        rating: 4.5,
        rating_count: 234,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'l2-' + Date.now(),
        title: 'Buddha Bowl with Tahini Dressing',
        cuisine: 'Mediterranean',
        meal: 'lunch',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Quinoa', quantity: 1, unit: 'cup' },
          { name: 'Chickpeas', quantity: 1, unit: 'can' },
          { name: 'Sweet potato', quantity: 1, unit: 'large' },
          { name: 'Kale', quantity: 2, unit: 'cups' },
          { name: 'Avocado', quantity: 1, unit: 'whole' },
          { name: 'Tahini', quantity: 3, unit: 'tbsp' },
          { name: 'Lemon juice', quantity: 2, unit: 'tbsp' }
        ]),
        summary: 'Nutritious plant-based power bowl',
        time: 30,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({
          calories: 480,
          protein: 18,
          carbs: 62,
          fats: 20
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Cook quinoa according to package' },
          { step: 2, description: 'Roast sweet potato and chickpeas' },
          { step: 3, description: 'Massage kale with lemon' },
          { step: 4, description: 'Assemble bowl and drizzle tahini' }
        ]),
        rating: 4.9,
        rating_count: 456,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'l3-' + Date.now(),
        title: 'Turkey and Avocado Sandwich',
        cuisine: 'American',
        meal: 'lunch',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Sliced turkey', quantity: 100, unit: 'g' },
          { name: 'Avocado', quantity: 0.5, unit: 'whole' },
          { name: 'Whole grain bread', quantity: 2, unit: 'slices' },
          { name: 'Tomato', quantity: 2, unit: 'slices' },
          { name: 'Lettuce', quantity: 2, unit: 'leaves' },
          { name: 'Mustard', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Quick and healthy sandwich',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['dairy-free']),
        nutritional_info: JSON.stringify({
          calories: 380,
          protein: 28,
          carbs: 36,
          fats: 14
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Toast bread if desired' },
          { step: 2, description: 'Mash avocado and spread on bread' },
          { step: 3, description: 'Layer turkey, tomato, and lettuce' },
          { step: 4, description: 'Add mustard and close sandwich' }
        ]),
        rating: 4.4,
        rating_count: 167,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // DINNER RECIPES
      {
        id: 'd1-' + Date.now(),
        title: 'Baked Salmon with Vegetables',
        cuisine: 'Mediterranean',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Salmon fillet', quantity: 400, unit: 'g' },
          { name: 'Broccoli', quantity: 2, unit: 'cups' },
          { name: 'Cherry tomatoes', quantity: 1, unit: 'cup' },
          { name: 'Olive oil', quantity: 3, unit: 'tbsp' },
          { name: 'Lemon', quantity: 1, unit: 'whole' },
          { name: 'Garlic', quantity: 3, unit: 'cloves' },
          { name: 'Fresh dill', quantity: 2, unit: 'tbsp' }
        ]),
        summary: 'Heart-healthy omega-3 rich dinner',
        time: 25,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['gluten-free', 'dairy-free']),
        nutritional_info: JSON.stringify({
          calories: 520,
          protein: 42,
          carbs: 18,
          fats: 32
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Preheat oven to 400°F' },
          { step: 2, description: 'Season salmon with herbs and lemon' },
          { step: 3, description: 'Toss vegetables with oil and garlic' },
          { step: 4, description: 'Bake everything for 20 minutes' }
        ]),
        rating: 4.8,
        rating_count: 523,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'd2-' + Date.now(),
        title: 'Chicken Stir-Fry with Brown Rice',
        cuisine: 'Asian',
        meal: 'dinner',
        servings: 3,
        ingredients: JSON.stringify([
          { name: 'Chicken thigh', quantity: 500, unit: 'g' },
          { name: 'Brown rice', quantity: 1.5, unit: 'cups' },
          { name: 'Bell peppers', quantity: 2, unit: 'whole' },
          { name: 'Snap peas', quantity: 1, unit: 'cup' },
          { name: 'Soy sauce', quantity: 3, unit: 'tbsp' },
          { name: 'Ginger', quantity: 1, unit: 'tbsp' },
          { name: 'Sesame oil', quantity: 2, unit: 'tbsp' }
        ]),
        summary: 'Quick and flavorful Asian-inspired dish',
        time: 30,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['dairy-free']),
        nutritional_info: JSON.stringify({
          calories: 480,
          protein: 38,
          carbs: 52,
          fats: 14
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Cook brown rice according to package' },
          { step: 2, description: 'Cut chicken into bite-sized pieces' },
          { step: 3, description: 'Stir-fry chicken until golden' },
          { step: 4, description: 'Add vegetables and sauce, cook 5 min' }
        ]),
        rating: 4.6,
        rating_count: 389,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'd3-' + Date.now(),
        title: 'Vegan Lentil Curry',
        cuisine: 'Indian',
        meal: 'dinner',
        servings: 4,
        ingredients: JSON.stringify([
          { name: 'Red lentils', quantity: 1.5, unit: 'cups' },
          { name: 'Coconut milk', quantity: 1, unit: 'can' },
          { name: 'Diced tomatoes', quantity: 1, unit: 'can' },
          { name: 'Onion', quantity: 1, unit: 'large' },
          { name: 'Curry powder', quantity: 2, unit: 'tbsp' },
          { name: 'Spinach', quantity: 2, unit: 'cups' },
          { name: 'Naan bread', quantity: 4, unit: 'pieces' }
        ]),
        summary: 'Hearty plant-based Indian curry',
        time: 35,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({
          calories: 420,
          protein: 22,
          carbs: 58,
          fats: 12
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Sauté onion until golden' },
          { step: 2, description: 'Add curry powder and cook 1 minute' },
          { step: 3, description: 'Add lentils, tomatoes, and coconut milk' },
          { step: 4, description: 'Simmer 25 minutes, add spinach at end' }
        ]),
        rating: 4.7,
        rating_count: 412,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // SNACK RECIPES
      {
        id: 's1-' + Date.now(),
        title: 'Hummus with Veggie Sticks',
        cuisine: 'Mediterranean',
        meal: 'snack',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Hummus', quantity: 1, unit: 'cup' },
          { name: 'Carrots', quantity: 2, unit: 'medium' },
          { name: 'Cucumber', quantity: 1, unit: 'medium' },
          { name: 'Bell pepper', quantity: 1, unit: 'medium' },
          { name: 'Cherry tomatoes', quantity: 10, unit: 'pieces' }
        ]),
        summary: 'Healthy protein-rich snack',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({
          calories: 180,
          protein: 8,
          carbs: 22,
          fats: 8
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Cut vegetables into sticks' },
          { step: 2, description: 'Arrange on plate with hummus' }
        ]),
        rating: 4.5,
        rating_count: 234,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 's2-' + Date.now(),
        title: 'Greek Yogurt Parfait',
        cuisine: 'American',
        meal: 'snack',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Greek yogurt', quantity: 1, unit: 'cup' },
          { name: 'Granola', quantity: 0.25, unit: 'cup' },
          { name: 'Mixed berries', quantity: 0.5, unit: 'cup' },
          { name: 'Honey', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Protein-packed sweet snack',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        nutritional_info: JSON.stringify({
          calories: 220,
          protein: 18,
          carbs: 28,
          fats: 6
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Layer yogurt in glass' },
          { step: 2, description: 'Add berries and granola' },
          { step: 3, description: 'Drizzle with honey' }
        ]),
        rating: 4.6,
        rating_count: 178,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 's3-' + Date.now(),
        title: 'Trail Mix Energy Bites',
        cuisine: 'American',
        meal: 'snack',
        servings: 12,
        ingredients: JSON.stringify([
          { name: 'Dates', quantity: 1, unit: 'cup' },
          { name: 'Almonds', quantity: 0.5, unit: 'cup' },
          { name: 'Dark chocolate chips', quantity: 0.25, unit: 'cup' },
          { name: 'Coconut flakes', quantity: 0.25, unit: 'cup' },
          { name: 'Chia seeds', quantity: 2, unit: 'tbsp' }
        ]),
        summary: 'No-bake energy balls',
        time: 15,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegan', 'gluten-free', 'dairy-free']),
        nutritional_info: JSON.stringify({
          calories: 95,
          protein: 3,
          carbs: 14,
          fats: 4
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Process all ingredients in food processor' },
          { step: 2, description: 'Roll into 12 balls' },
          { step: 3, description: 'Refrigerate for 30 minutes' }
        ]),
        rating: 4.7,
        rating_count: 298,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // RAW FOOD OPTIONS (for strict dietary preferences)
      {
        id: 'r1-' + Date.now(),
        title: 'Raw Veggie Salad Bowl',
        cuisine: 'International',
        meal: 'lunch',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Mixed greens', quantity: 3, unit: 'cups' },
          { name: 'Shredded carrots', quantity: 1, unit: 'cup' },
          { name: 'Cucumber', quantity: 1, unit: 'medium' },
          { name: 'Raw almonds', quantity: 0.25, unit: 'cup' },
          { name: 'Olive oil', quantity: 2, unit: 'tbsp' },
          { name: 'Lemon juice', quantity: 2, unit: 'tbsp' }
        ]),
        summary: 'Fresh raw vegetable salad',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['raw-food', 'vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({
          calories: 280,
          protein: 8,
          carbs: 18,
          fats: 20
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Wash and chop all vegetables' },
          { step: 2, description: 'Mix in a large bowl' },
          { step: 3, description: 'Drizzle with oil and lemon' }
        ]),
        rating: 4.3,
        rating_count: 89,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    // Add unique UUIDs to avoid conflicts
    const recipesWithIds = recipes.map((recipe) => ({
      ...recipe,
      id: uuidv4() // Use UUID for the id field
    }));

    await queryInterface.bulkInsert('recipes', recipesWithIds, {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('recipes', null, {});
  }
};