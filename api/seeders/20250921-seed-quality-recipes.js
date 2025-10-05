// api/seeders/20250921-seed-quality-recipes.js
'use strict';

const { v4: uuidv4 } = require('uuid');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const qualityRecipes = [
      // BREAKFAST RECIPES (10 recipes)
      {
        title: 'Classic Scrambled Eggs with Whole Wheat Toast',
        cuisine: 'American',
        meal: 'breakfast',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Eggs', quantity: 4, unit: 'whole' },
          { name: 'Whole Wheat Bread', quantity: 4, unit: 'slices' },
          { name: 'Butter', quantity: 2, unit: 'tbsp' },
          { name: 'Salt and Pepper', quantity: 1, unit: 'pinch' }
        ]),
        summary: 'Fluffy scrambled eggs served with crispy whole wheat toast',
        time: 15,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian']),
        nutritional_info: JSON.stringify({ 
          calories: 420, protein: 24, carbs: 32, fats: 20 
        }),
        preparation: JSON.stringify([
          { step: 1, description: 'Crack eggs into bowl and whisk with salt and pepper' },
          { step: 2, description: 'Melt butter in pan over medium heat' },
          { step: 3, description: 'Pour eggs and gently scramble until fluffy' },
          { step: 4, description: 'Toast bread and serve alongside eggs' }
        ]),
        rating: 4.6,
        rating_count: 234,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Mediterranean Vegetable Omelet',
        cuisine: 'Mediterranean',
        meal: 'breakfast',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Eggs', quantity: 3, unit: 'whole' },
          { name: 'Feta Cheese', quantity: 30, unit: 'g' },
          { name: 'Spinach', quantity: 50, unit: 'g' },
          { name: 'Cherry Tomatoes', quantity: 80, unit: 'g' },
          { name: 'Olive Oil', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Fluffy omelet filled with Mediterranean vegetables and feta',
        time: 12,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 380, protein: 22, carbs: 8, fats: 28 
        }),
        rating: 4.7,
        rating_count: 189,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Overnight Oats with Berries',
        cuisine: 'American',
        meal: 'breakfast',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Rolled Oats', quantity: 100, unit: 'g' },
          { name: 'Almond Milk', quantity: 250, unit: 'ml' },
          { name: 'Mixed Berries', quantity: 150, unit: 'g' },
          { name: 'Honey', quantity: 2, unit: 'tbsp' },
          { name: 'Chia Seeds', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Creamy overnight oats topped with fresh berries',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'vegan']),
        nutritional_info: JSON.stringify({ 
          calories: 340, protein: 12, carbs: 58, fats: 8 
        }),
        rating: 4.5,
        rating_count: 312,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Avocado Toast with Poached Egg',
        cuisine: 'American',
        meal: 'breakfast',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Sourdough Bread', quantity: 2, unit: 'slices' },
          { name: 'Avocado', quantity: 1, unit: 'whole' },
          { name: 'Eggs', quantity: 2, unit: 'whole' },
          { name: 'Lime Juice', quantity: 1, unit: 'tsp' }
        ]),
        summary: 'Trendy avocado toast topped with perfectly poached eggs',
        time: 15,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['vegetarian']),
        nutritional_info: JSON.stringify({ 
          calories: 450, protein: 18, carbs: 35, fats: 28 
        }),
        rating: 4.8,
        rating_count: 445,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Protein Pancakes',
        cuisine: 'American',
        meal: 'breakfast',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Protein Powder', quantity: 60, unit: 'g' },
          { name: 'Banana', quantity: 1, unit: 'whole' },
          { name: 'Eggs', quantity: 2, unit: 'whole' },
          { name: 'Almond Flour', quantity: 30, unit: 'g' }
        ]),
        summary: 'High-protein pancakes perfect for active mornings',
        time: 20,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 380, protein: 32, carbs: 28, fats: 14 
        }),
        rating: 4.4,
        rating_count: 267,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // LUNCH RECIPES (10 recipes)
      {
        title: 'Grilled Chicken Caesar Wrap',
        cuisine: 'American',
        meal: 'lunch',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Chicken Breast', quantity: 150, unit: 'g' },
          { name: 'Whole Wheat Tortilla', quantity: 1, unit: 'large' },
          { name: 'Romaine Lettuce', quantity: 80, unit: 'g' },
          { name: 'Caesar Dressing', quantity: 2, unit: 'tbsp' },
          { name: 'Parmesan Cheese', quantity: 20, unit: 'g' }
        ]),
        summary: 'Classic Caesar salad wrapped in a tortilla with grilled chicken',
        time: 15,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({ 
          calories: 480, protein: 35, carbs: 32, fats: 22 
        }),
        rating: 4.6,
        rating_count: 356,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Mediterranean Quinoa Bowl',
        cuisine: 'Mediterranean',
        meal: 'lunch',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Quinoa', quantity: 150, unit: 'g' },
          { name: 'Chickpeas', quantity: 150, unit: 'g' },
          { name: 'Cucumber', quantity: 100, unit: 'g' },
          { name: 'Cherry Tomatoes', quantity: 100, unit: 'g' },
          { name: 'Feta Cheese', quantity: 60, unit: 'g' },
          { name: 'Olive Oil', quantity: 2, unit: 'tbsp' }
        ]),
        summary: 'Nutritious grain bowl with Mediterranean flavors',
        time: 25,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 520, protein: 18, carbs: 62, fats: 22 
        }),
        rating: 4.7,
        rating_count: 289,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Asian Chicken Salad',
        cuisine: 'Asian',
        meal: 'lunch',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Chicken Breast', quantity: 200, unit: 'g' },
          { name: 'Mixed Greens', quantity: 150, unit: 'g' },
          { name: 'Mandarin Oranges', quantity: 100, unit: 'g' },
          { name: 'Almonds', quantity: 30, unit: 'g' },
          { name: 'Sesame Dressing', quantity: 3, unit: 'tbsp' }
        ]),
        summary: 'Crispy salad with Asian-inspired flavors',
        time: 20,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 420, protein: 32, carbs: 28, fats: 20 
        }),
        rating: 4.5,
        rating_count: 234,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Turkey and Avocado Club',
        cuisine: 'American',
        meal: 'lunch',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Turkey Breast', quantity: 100, unit: 'g' },
          { name: 'Whole Grain Bread', quantity: 3, unit: 'slices' },
          { name: 'Avocado', quantity: 0.5, unit: 'whole' },
          { name: 'Bacon', quantity: 2, unit: 'strips' },
          { name: 'Lettuce and Tomato', quantity: 50, unit: 'g' }
        ]),
        summary: 'Triple-decker sandwich with turkey, avocado, and bacon',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({ 
          calories: 540, protein: 32, carbs: 42, fats: 26 
        }),
        rating: 4.6,
        rating_count: 401,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Vegetarian Buddha Bowl',
        cuisine: 'Asian',
        meal: 'lunch',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Brown Rice', quantity: 150, unit: 'g' },
          { name: 'Tofu', quantity: 150, unit: 'g' },
          { name: 'Edamame', quantity: 100, unit: 'g' },
          { name: 'Carrots', quantity: 100, unit: 'g' },
          { name: 'Tahini Dressing', quantity: 3, unit: 'tbsp' }
        ]),
        summary: 'Colorful vegetarian bowl with tahini dressing',
        time: 30,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['vegetarian', 'vegan']),
        nutritional_info: JSON.stringify({ 
          calories: 480, protein: 20, carbs: 58, fats: 18 
        }),
        rating: 4.4,
        rating_count: 178,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // DINNER RECIPES (10 recipes)
      {
        title: 'Grilled Salmon with Roasted Vegetables',
        cuisine: 'American',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Salmon Fillet', quantity: 400, unit: 'g' },
          { name: 'Broccoli', quantity: 200, unit: 'g' },
          { name: 'Sweet Potato', quantity: 200, unit: 'g' },
          { name: 'Olive Oil', quantity: 2, unit: 'tbsp' },
          { name: 'Lemon', quantity: 1, unit: 'whole' }
        ]),
        summary: 'Perfectly grilled salmon with a side of roasted vegetables',
        time: 35,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 680, protein: 42, carbs: 38, fats: 35 
        }),
        rating: 4.8,
        rating_count: 523,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Chicken Parmesan with Spaghetti',
        cuisine: 'Italian',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Chicken Breast', quantity: 400, unit: 'g' },
          { name: 'Spaghetti', quantity: 200, unit: 'g' },
          { name: 'Marinara Sauce', quantity: 300, unit: 'ml' },
          { name: 'Mozzarella', quantity: 100, unit: 'g' },
          { name: 'Parmesan', quantity: 50, unit: 'g' }
        ]),
        summary: 'Classic Italian chicken parmesan over spaghetti',
        time: 40,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({ 
          calories: 720, protein: 48, carbs: 62, fats: 28 
        }),
        rating: 4.7,
        rating_count: 412,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Thai Green Curry with Rice',
        cuisine: 'Thai',
        meal: 'dinner',
        servings: 3,
        ingredients: JSON.stringify([
          { name: 'Chicken Thigh', quantity: 400, unit: 'g' },
          { name: 'Coconut Milk', quantity: 400, unit: 'ml' },
          { name: 'Green Curry Paste', quantity: 3, unit: 'tbsp' },
          { name: 'Vegetables', quantity: 300, unit: 'g' },
          { name: 'Jasmine Rice', quantity: 200, unit: 'g' }
        ]),
        summary: 'Aromatic Thai curry with tender chicken and vegetables',
        time: 35,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 650, protein: 32, carbs: 55, fats: 32 
        }),
        rating: 4.6,
        rating_count: 334,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Vegetable Lasagna',
        cuisine: 'Italian',
        meal: 'dinner',
        servings: 4,
        ingredients: JSON.stringify([
          { name: 'Lasagna Noodles', quantity: 300, unit: 'g' },
          { name: 'Ricotta Cheese', quantity: 400, unit: 'g' },
          { name: 'Spinach', quantity: 200, unit: 'g' },
          { name: 'Zucchini', quantity: 200, unit: 'g' },
          { name: 'Marinara Sauce', quantity: 500, unit: 'ml' }
        ]),
        summary: 'Hearty vegetarian lasagna packed with vegetables',
        time: 60,
        difficulty_level: 'hard',
        dietary_tags: JSON.stringify(['vegetarian']),
        nutritional_info: JSON.stringify({ 
          calories: 580, protein: 28, carbs: 62, fats: 24 
        }),
        rating: 4.5,
        rating_count: 278,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Beef Stir-Fry with Noodles',
        cuisine: 'Asian',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Beef Sirloin', quantity: 300, unit: 'g' },
          { name: 'Rice Noodles', quantity: 200, unit: 'g' },
          { name: 'Mixed Vegetables', quantity: 250, unit: 'g' },
          { name: 'Soy Sauce', quantity: 3, unit: 'tbsp' },
          { name: 'Sesame Oil', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Quick and flavorful beef stir-fry with rice noodles',
        time: 25,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({ 
          calories: 640, protein: 38, carbs: 58, fats: 26 
        }),
        rating: 4.6,
        rating_count: 389,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // SNACK RECIPES (10 recipes)
      {
        title: 'Greek Yogurt Parfait',
        cuisine: 'Mediterranean',
        meal: 'snack',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Greek Yogurt', quantity: 150, unit: 'g' },
          { name: 'Granola', quantity: 30, unit: 'g' },
          { name: 'Mixed Berries', quantity: 80, unit: 'g' },
          { name: 'Honey', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Creamy yogurt layered with granola and fresh berries',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 220, protein: 15, carbs: 28, fats: 6 
        }),
        rating: 4.7,
        rating_count: 445,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Hummus with Vegetable Sticks',
        cuisine: 'Mediterranean',
        meal: 'snack',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Hummus', quantity: 150, unit: 'g' },
          { name: 'Carrots', quantity: 100, unit: 'g' },
          { name: 'Cucumber', quantity: 100, unit: 'g' },
          { name: 'Bell Pepper', quantity: 100, unit: 'g' }
        ]),
        summary: 'Classic hummus served with fresh cut vegetables',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 180, protein: 8, carbs: 22, fats: 8 
        }),
        rating: 4.5,
        rating_count: 312,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Energy Balls',
        cuisine: 'American',
        meal: 'snack',
        servings: 12,
        ingredients: JSON.stringify([
          { name: 'Dates', quantity: 200, unit: 'g' },
          { name: 'Almonds', quantity: 100, unit: 'g' },
          { name: 'Protein Powder', quantity: 30, unit: 'g' },
          { name: 'Coconut Flakes', quantity: 50, unit: 'g' }
        ]),
        summary: 'No-bake energy balls perfect for on-the-go snacking',
        time: 15,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 95, protein: 3, carbs: 14, fats: 4 
        }),
        rating: 4.6,
        rating_count: 278,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Apple Slices with Almond Butter',
        cuisine: 'American',
        meal: 'snack',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Apple', quantity: 1, unit: 'medium' },
          { name: 'Almond Butter', quantity: 2, unit: 'tbsp' },
          { name: 'Cinnamon', quantity: 1, unit: 'dash' }
        ]),
        summary: 'Simple and nutritious apple slices with almond butter',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 240, protein: 7, carbs: 28, fats: 14 
        }),
        rating: 4.4,
        rating_count: 189,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Protein Smoothie',
        cuisine: 'American',
        meal: 'snack',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Banana', quantity: 1, unit: 'whole' },
          { name: 'Protein Powder', quantity: 30, unit: 'g' },
          { name: 'Almond Milk', quantity: 250, unit: 'ml' },
          { name: 'Peanut Butter', quantity: 1, unit: 'tbsp' },
          { name: 'Ice', quantity: 100, unit: 'g' }
        ]),
        summary: 'Post-workout protein smoothie with banana and peanut butter',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        nutritional_info: JSON.stringify({ 
          calories: 320, protein: 28, carbs: 32, fats: 12 
        }),
        rating: 4.7,
        rating_count: 523,
        source: 'database',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    // Add unique UUIDs to avoid conflicts
    const recipesWithIds = qualityRecipes.map((recipe) => ({
      ...recipe,
      id: uuidv4() // Use UUID for the id field
    }));

    // Add embedding vectors (simplified - in production use real embeddings)
    const recipesWithEmbeddings = recipesWithIds.map(recipe => ({
      ...recipe,
      embedding: JSON.stringify(Array(384).fill(0).map(() => Math.random()))
    }));

    await queryInterface.bulkInsert('recipes', recipesWithEmbeddings, {});
    
    console.log(`✅ Seeded ${qualityRecipes.length} quality recipes`);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('recipes', null, {});
  }
};