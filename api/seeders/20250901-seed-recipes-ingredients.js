// api/seeders/20250901-seed-recipes-ingredients.js
// Real recipes with proper names and instructions

'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // First, create ingredients
    const ingredients = [
      // Proteins
      { name: 'Chicken Breast', category: 'proteins', unit: 'lb' },
      { name: 'Ground Beef', category: 'proteins', unit: 'lb' },
      { name: 'Salmon Fillet', category: 'proteins', unit: 'oz' },
      { name: 'Eggs', category: 'proteins', unit: 'piece' },
      { name: 'Tofu', category: 'proteins', unit: 'block' },
      { name: 'Black Beans', category: 'proteins', unit: 'cup' },
      { name: 'Chickpeas', category: 'proteins', unit: 'cup' },
      
      // Vegetables
      { name: 'Tomato', category: 'produce', unit: 'piece' },
      { name: 'Lettuce', category: 'produce', unit: 'head' },
      { name: 'Onion', category: 'produce', unit: 'piece' },
      { name: 'Garlic', category: 'produce', unit: 'clove' },
      { name: 'Bell Pepper', category: 'produce', unit: 'piece' },
      { name: 'Spinach', category: 'produce', unit: 'cup' },
      { name: 'Broccoli', category: 'produce', unit: 'cup' },
      { name: 'Carrot', category: 'produce', unit: 'piece' },
      { name: 'Potato', category: 'produce', unit: 'piece' },
      
      // Grains
      { name: 'Rice', category: 'grains', unit: 'cup' },
      { name: 'Pasta', category: 'grains', unit: 'oz' },
      { name: 'Bread', category: 'grains', unit: 'slice' },
      { name: 'Quinoa', category: 'grains', unit: 'cup' },
      { name: 'Oats', category: 'grains', unit: 'cup' },
      { name: 'Flour', category: 'grains', unit: 'cup' },
      
      // Dairy
      { name: 'Milk', category: 'dairy', unit: 'cup' },
      { name: 'Cheese', category: 'dairy', unit: 'oz' },
      { name: 'Greek Yogurt', category: 'dairy', unit: 'cup' },
      { name: 'Butter', category: 'dairy', unit: 'tbsp' },
      
      // Pantry
      { name: 'Olive Oil', category: 'pantry', unit: 'tbsp' },
      { name: 'Salt', category: 'pantry', unit: 'tsp' },
      { name: 'Black Pepper', category: 'pantry', unit: 'tsp' },
      { name: 'Sugar', category: 'pantry', unit: 'tsp' },
      { name: 'Honey', category: 'pantry', unit: 'tbsp' }
    ].map(ing => ({
      ...ing,
      createdAt: new Date(),
      updatedAt: new Date()
    }));
    
    await queryInterface.bulkInsert('ingredients', ingredients);

    // Real recipes with proper names and details
    const realRecipes = [
      // Breakfast Recipes
      {
        id: 'recipe_1',
        title: 'Classic Scrambled Eggs with Toast',
        cuisine: 'American',
        meal_type: 'breakfast',
        ingredients: JSON.stringify([
          { name: 'Eggs', quantity: 3, unit: 'piece' },
          { name: 'Butter', quantity: 1, unit: 'tbsp' },
          { name: 'Milk', quantity: 2, unit: 'tbsp' },
          { name: 'Bread', quantity: 2, unit: 'slice' },
          { name: 'Salt', quantity: 0.25, unit: 'tsp' },
          { name: 'Black Pepper', quantity: 0.25, unit: 'tsp' }
        ]),
        summary: 'Fluffy scrambled eggs served with buttered toast. A classic breakfast that takes just minutes to prepare.',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian']),
        preparation: JSON.stringify([
          { step: 1, description: 'Crack eggs into a bowl and whisk with milk, salt, and pepper' },
          { step: 2, description: 'Melt butter in a non-stick pan over medium-low heat' },
          { step: 3, description: 'Pour eggs into pan and gently stir until just set' },
          { step: 4, description: 'Meanwhile, toast bread until golden brown' },
          { step: 5, description: 'Serve eggs with buttered toast' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 380,
          protein: 22,
          carbs: 28,
          fats: 19
        }),
        rating: 4.5,
        rating_count: 127
      },
      
      {
        id: 'recipe_2',
        title: 'Greek Yogurt Parfait with Berries',
        cuisine: 'American',
        meal_type: 'breakfast',
        ingredients: JSON.stringify([
          { name: 'Greek Yogurt', quantity: 1, unit: 'cup' },
          { name: 'Honey', quantity: 2, unit: 'tbsp' },
          { name: 'Oats', quantity: 0.5, unit: 'cup' },
          { name: 'Blueberries', quantity: 0.5, unit: 'cup' },
          { name: 'Strawberries', quantity: 0.5, unit: 'cup' }
        ]),
        summary: 'Creamy Greek yogurt layered with fresh berries, granola, and honey. A healthy and refreshing breakfast.',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        preparation: JSON.stringify([
          { step: 1, description: 'Layer half the yogurt in a glass or bowl' },
          { step: 2, description: 'Add a layer of berries and granola' },
          { step: 3, description: 'Add remaining yogurt' },
          { step: 4, description: 'Top with more berries and drizzle with honey' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 320,
          protein: 18,
          carbs: 48,
          fats: 7
        }),
        rating: 4.7,
        rating_count: 89
      },
      
      {
        id: 'recipe_3',
        title: 'Avocado Toast with Poached Egg',
        cuisine: 'American',
        meal_type: 'breakfast',
        ingredients: JSON.stringify([
          { name: 'Bread', quantity: 2, unit: 'slice' },
          { name: 'Avocado', quantity: 1, unit: 'piece' },
          { name: 'Eggs', quantity: 2, unit: 'piece' },
          { name: 'Lemon Juice', quantity: 1, unit: 'tsp' },
          { name: 'Salt', quantity: 0.5, unit: 'tsp' },
          { name: 'Red Pepper Flakes', quantity: 0.25, unit: 'tsp' }
        ]),
        summary: 'Creamy mashed avocado on toasted bread topped with perfectly poached eggs.',
        time: 15,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['vegetarian']),
        preparation: JSON.stringify([
          { step: 1, description: 'Toast bread until golden brown' },
          { step: 2, description: 'Mash avocado with lemon juice, salt, and pepper' },
          { step: 3, description: 'Bring water to simmer and poach eggs for 3-4 minutes' },
          { step: 4, description: 'Spread avocado on toast' },
          { step: 5, description: 'Top with poached eggs and red pepper flakes' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 420,
          protein: 18,
          carbs: 35,
          fats: 24
        }),
        rating: 4.8,
        rating_count: 156
      },
      
      // Lunch Recipes
      {
        id: 'recipe_4',
        title: 'Grilled Chicken Caesar Salad',
        cuisine: 'Italian',
        meal_type: 'lunch',
        ingredients: JSON.stringify([
          { name: 'Chicken Breast', quantity: 0.5, unit: 'lb' },
          { name: 'Lettuce', quantity: 2, unit: 'cup' },
          { name: 'Cheese', quantity: 2, unit: 'oz' },
          { name: 'Croutons', quantity: 0.5, unit: 'cup' },
          { name: 'Caesar Dressing', quantity: 3, unit: 'tbsp' },
          { name: 'Olive Oil', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Classic Caesar salad topped with juicy grilled chicken breast and parmesan cheese.',
        time: 20,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify([]),
        preparation: JSON.stringify([
          { step: 1, description: 'Season chicken with salt and pepper' },
          { step: 2, description: 'Grill chicken for 6-7 minutes per side until cooked through' },
          { step: 3, description: 'Chop romaine lettuce and place in bowl' },
          { step: 4, description: 'Slice chicken and add to salad' },
          { step: 5, description: 'Toss with dressing, top with cheese and croutons' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 480,
          protein: 38,
          carbs: 22,
          fats: 26
        }),
        rating: 4.6,
        rating_count: 203
      },
      
      {
        id: 'recipe_5',
        title: 'Mediterranean Quinoa Bowl',
        cuisine: 'Mediterranean',
        meal_type: 'lunch',
        ingredients: JSON.stringify([
          { name: 'Quinoa', quantity: 1, unit: 'cup' },
          { name: 'Chickpeas', quantity: 0.5, unit: 'cup' },
          { name: 'Tomato', quantity: 1, unit: 'piece' },
          { name: 'Cucumber', quantity: 1, unit: 'piece' },
          { name: 'Feta Cheese', quantity: 2, unit: 'oz' },
          { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
          { name: 'Lemon Juice', quantity: 2, unit: 'tbsp' }
        ]),
        summary: 'Nutritious quinoa bowl with chickpeas, fresh vegetables, and tangy feta cheese.',
        time: 25,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        preparation: JSON.stringify([
          { step: 1, description: 'Cook quinoa according to package directions' },
          { step: 2, description: 'Dice tomatoes and cucumber' },
          { step: 3, description: 'Rinse and drain chickpeas' },
          { step: 4, description: 'Mix quinoa with vegetables and chickpeas' },
          { step: 5, description: 'Drizzle with olive oil and lemon juice, top with feta' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 410,
          protein: 16,
          carbs: 52,
          fats: 16
        }),
        rating: 4.7,
        rating_count: 167
      },
      
      {
        id: 'recipe_6',
        title: 'Turkey and Avocado Wrap',
        cuisine: 'American',
        meal_type: 'lunch',
        ingredients: JSON.stringify([
          { name: 'Turkey Slices', quantity: 4, unit: 'oz' },
          { name: 'Tortilla', quantity: 1, unit: 'piece' },
          { name: 'Avocado', quantity: 0.5, unit: 'piece' },
          { name: 'Lettuce', quantity: 0.5, unit: 'cup' },
          { name: 'Tomato', quantity: 0.5, unit: 'piece' },
          { name: 'Mustard', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Fresh and healthy wrap filled with turkey, avocado, and crisp vegetables.',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify([]),
        preparation: JSON.stringify([
          { step: 1, description: 'Spread mustard on tortilla' },
          { step: 2, description: 'Layer turkey slices on tortilla' },
          { step: 3, description: 'Add sliced avocado, lettuce, and tomato' },
          { step: 4, description: 'Roll tightly and cut in half' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 380,
          protein: 28,
          carbs: 32,
          fats: 16
        }),
        rating: 4.4,
        rating_count: 112
      },
      
      // Dinner Recipes
      {
        id: 'recipe_7',
        title: 'Baked Salmon with Roasted Vegetables',
        cuisine: 'American',
        meal_type: 'dinner',
        ingredients: JSON.stringify([
          { name: 'Salmon Fillet', quantity: 6, unit: 'oz' },
          { name: 'Broccoli', quantity: 1, unit: 'cup' },
          { name: 'Carrot', quantity: 2, unit: 'piece' },
          { name: 'Bell Pepper', quantity: 1, unit: 'piece' },
          { name: 'Olive Oil', quantity: 3, unit: 'tbsp' },
          { name: 'Lemon', quantity: 1, unit: 'piece' },
          { name: 'Garlic', quantity: 2, unit: 'clove' }
        ]),
        summary: 'Perfectly baked salmon fillet served with colorful roasted vegetables.',
        time: 30,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['gluten-free']),
        preparation: JSON.stringify([
          { step: 1, description: 'Preheat oven to 400°F (200°C)' },
          { step: 2, description: 'Season salmon with salt, pepper, and lemon juice' },
          { step: 3, description: 'Chop vegetables and toss with olive oil and garlic' },
          { step: 4, description: 'Place salmon and vegetables on baking sheet' },
          { step: 5, description: 'Bake for 15-20 minutes until salmon flakes easily' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 420,
          protein: 35,
          carbs: 18,
          fats: 24
        }),
        rating: 4.8,
        rating_count: 234
      },
      
      {
        id: 'recipe_8',
        title: 'Spaghetti Bolognese',
        cuisine: 'Italian',
        meal_type: 'dinner',
        ingredients: JSON.stringify([
          { name: 'Pasta', quantity: 8, unit: 'oz' },
          { name: 'Ground Beef', quantity: 0.5, unit: 'lb' },
          { name: 'Tomato Sauce', quantity: 1, unit: 'cup' },
          { name: 'Onion', quantity: 1, unit: 'piece' },
          { name: 'Garlic', quantity: 3, unit: 'clove' },
          { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
          { name: 'Cheese', quantity: 2, unit: 'oz' }
        ]),
        summary: 'Traditional Italian pasta with rich meat sauce and parmesan cheese.',
        time: 35,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify([]),
        preparation: JSON.stringify([
          { step: 1, description: 'Cook pasta according to package directions' },
          { step: 2, description: 'Brown ground beef in olive oil' },
          { step: 3, description: 'Add diced onion and garlic, cook until soft' },
          { step: 4, description: 'Add tomato sauce and simmer for 15 minutes' },
          { step: 5, description: 'Serve sauce over pasta, top with cheese' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 580,
          protein: 32,
          carbs: 68,
          fats: 18
        }),
        rating: 4.7,
        rating_count: 312
      },
      
      {
        id: 'recipe_9',
        title: 'Vegetarian Stir-Fry with Tofu',
        cuisine: 'Asian',
        meal_type: 'dinner',
        ingredients: JSON.stringify([
          { name: 'Tofu', quantity: 1, unit: 'block' },
          { name: 'Broccoli', quantity: 1, unit: 'cup' },
          { name: 'Bell Pepper', quantity: 2, unit: 'piece' },
          { name: 'Soy Sauce', quantity: 3, unit: 'tbsp' },
          { name: 'Rice', quantity: 1, unit: 'cup' },
          { name: 'Sesame Oil', quantity: 2, unit: 'tbsp' },
          { name: 'Ginger', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Colorful vegetable stir-fry with crispy tofu served over steamed rice.',
        time: 25,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'vegan', 'gluten-free']),
        preparation: JSON.stringify([
          { step: 1, description: 'Press tofu and cut into cubes' },
          { step: 2, description: 'Cook rice according to package directions' },
          { step: 3, description: 'Stir-fry tofu until golden, set aside' },
          { step: 4, description: 'Stir-fry vegetables with ginger and soy sauce' },
          { step: 5, description: 'Add tofu back, serve over rice' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 380,
          protein: 18,
          carbs: 48,
          fats: 14
        }),
        rating: 4.5,
        rating_count: 189
      },
      
      {
        id: 'recipe_10',
        title: 'Chicken Fajitas',
        cuisine: 'Mexican',
        meal_type: 'dinner',
        ingredients: JSON.stringify([
          { name: 'Chicken Breast', quantity: 1, unit: 'lb' },
          { name: 'Bell Pepper', quantity: 3, unit: 'piece' },
          { name: 'Onion', quantity: 1, unit: 'piece' },
          { name: 'Tortilla', quantity: 6, unit: 'piece' },
          { name: 'Lime', quantity: 2, unit: 'piece' },
          { name: 'Cumin', quantity: 1, unit: 'tsp' },
          { name: 'Chili Powder', quantity: 1, unit: 'tsp' }
        ]),
        summary: 'Sizzling chicken fajitas with peppers and onions, served with warm tortillas.',
        time: 30,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify([]),
        preparation: JSON.stringify([
          { step: 1, description: 'Slice chicken into strips and season with spices' },
          { step: 2, description: 'Slice peppers and onions' },
          { step: 3, description: 'Cook chicken until golden, set aside' },
          { step: 4, description: 'Sauté vegetables until tender-crisp' },
          { step: 5, description: 'Combine chicken and vegetables, serve with tortillas and lime' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 450,
          protein: 35,
          carbs: 42,
          fats: 14
        }),
        rating: 4.6,
        rating_count: 278
      },
      
      // Snack Recipes
      {
        id: 'recipe_11',
        title: 'Hummus with Veggie Sticks',
        cuisine: 'Mediterranean',
        meal_type: 'snack',
        ingredients: JSON.stringify([
          { name: 'Chickpeas', quantity: 1, unit: 'cup' },
          { name: 'Tahini', quantity: 2, unit: 'tbsp' },
          { name: 'Lemon Juice', quantity: 2, unit: 'tbsp' },
          { name: 'Carrot', quantity: 2, unit: 'piece' },
          { name: 'Celery', quantity: 2, unit: 'stalk' }
        ]),
        summary: 'Creamy homemade hummus served with fresh vegetable sticks.',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'vegan', 'gluten-free']),
        preparation: JSON.stringify([
          { step: 1, description: 'Blend chickpeas, tahini, and lemon juice until smooth' },
          { step: 2, description: 'Cut vegetables into sticks' },
          { step: 3, description: 'Serve hummus with vegetable sticks' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 180,
          protein: 8,
          carbs: 22,
          fats: 8
        }),
        rating: 4.5,
        rating_count: 145
      },
      
      {
        id: 'recipe_12',
        title: 'Apple Slices with Peanut Butter',
        cuisine: 'American',
        meal_type: 'snack',
        ingredients: JSON.stringify([
          { name: 'Apple', quantity: 1, unit: 'piece' },
          { name: 'Peanut Butter', quantity: 2, unit: 'tbsp' },
          { name: 'Cinnamon', quantity: 0.25, unit: 'tsp' }
        ]),
        summary: 'Crisp apple slices paired with creamy peanut butter and a sprinkle of cinnamon.',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        preparation: JSON.stringify([
          { step: 1, description: 'Core and slice apple' },
          { step: 2, description: 'Serve with peanut butter for dipping' },
          { step: 3, description: 'Sprinkle with cinnamon if desired' }
        ]),
        nutritional_info: JSON.stringify({
          calories: 200,
          protein: 7,
          carbs: 20,
          fats: 12
        }),
        rating: 4.3,
        rating_count: 98
      }
    ];

    // Add common fields and more recipes (generating variations)
    const recipes = [];
    
    // Add all real recipes
    for (const recipe of realRecipes) {
      recipes.push({
        ...recipe,
        embedding: JSON.stringify(Array(384).fill(0).map(() => Math.random())),
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
    
    // Generate additional recipe variations to reach 100+ recipes
    const variations = ['Deluxe', 'Quick', 'Healthy', 'Protein-Packed', 'Low-Carb', 'Keto', 'Paleo'];
    const mealTypes = ['breakfast', 'lunch', 'dinner', 'snack'];
    
    let recipeId = 13;
    for (const baseRecipe of realRecipes) {
      for (const variation of variations) {
        if (recipeId > 100) break;
        
        const variedRecipe = {
          ...baseRecipe,
          id: `recipe_${recipeId}`,
          title: `${variation} ${baseRecipe.title}`,
          summary: `${variation} version of ${baseRecipe.summary}`,
          nutritional_info: JSON.stringify({
            calories: Math.round(JSON.parse(baseRecipe.nutritional_info).calories * (0.8 + Math.random() * 0.4)),
            protein: Math.round(JSON.parse(baseRecipe.nutritional_info).protein * (0.8 + Math.random() * 0.4)),
            carbs: Math.round(JSON.parse(baseRecipe.nutritional_info).carbs * (0.8 + Math.random() * 0.4)),
            fats: Math.round(JSON.parse(baseRecipe.nutritional_info).fats * (0.8 + Math.random() * 0.4))
          }),
          rating: 3.5 + Math.random() * 1.5,
          rating_count: Math.floor(Math.random() * 200),
          embedding: JSON.stringify(Array(384).fill(0).map(() => Math.random())),
          source: 'database',
          createdAt: new Date(),
          updatedAt: new Date()
        };
        
        // Add dietary tags based on variation
        if (variation === 'Healthy' || variation === 'Low-Carb') {
          const tags = JSON.parse(variedRecipe.dietary_tags);
          if (!tags.includes('healthy')) tags.push('healthy');
          variedRecipe.dietary_tags = JSON.stringify(tags);
        }
        
        recipes.push(variedRecipe);
        recipeId++;
      }
    }
    
    await queryInterface.bulkInsert('recipes', recipes);
    
    console.log(`Successfully seeded ${recipes.length} recipes`);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('recipes', null, {});
    await queryInterface.bulkDelete('ingredients', null, {});
  }
};