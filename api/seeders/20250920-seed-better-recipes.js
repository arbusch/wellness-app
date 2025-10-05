'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const recipes = [
      // Breakfast recipes with real ingredients
      {
        id: 'breakfast-1',
        title: 'Avocado Toast with Poached Egg',
        cuisine: 'American',
        meal: 'breakfast',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Whole grain bread', quantity: 2, unit: 'slices' },
          { name: 'Avocado', quantity: 1, unit: 'whole' },
          { name: 'Eggs', quantity: 2, unit: 'large' },
          { name: 'Lime juice', quantity: 1, unit: 'tbsp' },
          { name: 'Red pepper flakes', quantity: 0.5, unit: 'tsp' },
          { name: 'Salt', quantity: 0.5, unit: 'tsp' },
          { name: 'Black pepper', quantity: 0.25, unit: 'tsp' }
        ]),
        summary: 'Creamy avocado spread on toasted whole grain bread topped with perfectly poached eggs',
        time: 15,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'dairy-free']),
        nutritional_info: JSON.stringify({
          calories: 380,
          protein: 18,
          carbs: 32,
          fats: 24
        }),
        rating: 4.8,
        rating_count: 245,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'breakfast-2',
        title: 'Greek Yogurt Parfait with Berries and Granola',
        cuisine: 'Mediterranean',
        meal: 'breakfast',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Greek yogurt', quantity: 200, unit: 'g' },
          { name: 'Mixed berries', quantity: 100, unit: 'g' },
          { name: 'Granola', quantity: 50, unit: 'g' },
          { name: 'Honey', quantity: 1, unit: 'tbsp' },
          { name: 'Chia seeds', quantity: 1, unit: 'tsp' }
        ]),
        summary: 'Layers of creamy Greek yogurt, fresh berries, and crunchy granola',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free-option']),
        nutritional_info: JSON.stringify({
          calories: 320,
          protein: 22,
          carbs: 45,
          fats: 8
        }),
        rating: 4.7,
        rating_count: 189,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      // Lunch recipes with real ingredients
      {
        id: 'lunch-1',
        title: 'Grilled Chicken Caesar Salad',
        cuisine: 'Italian',
        meal: 'lunch',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Chicken breast', quantity: 300, unit: 'g' },
          { name: 'Romaine lettuce', quantity: 200, unit: 'g' },
          { name: 'Parmesan cheese', quantity: 50, unit: 'g' },
          { name: 'Caesar dressing', quantity: 60, unit: 'ml' },
          { name: 'Croutons', quantity: 30, unit: 'g' },
          { name: 'Lemon', quantity: 0.5, unit: 'whole' }
        ]),
        summary: 'Classic Caesar salad topped with juicy grilled chicken breast',
        time: 25,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({
          calories: 420,
          protein: 38,
          carbs: 18,
          fats: 22
        }),
        rating: 4.6,
        rating_count: 312,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'lunch-2',
        title: 'Mediterranean Quinoa Bowl',
        cuisine: 'Mediterranean',
        meal: 'lunch',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Quinoa', quantity: 150, unit: 'g' },
          { name: 'Chickpeas', quantity: 200, unit: 'g' },
          { name: 'Cherry tomatoes', quantity: 150, unit: 'g' },
          { name: 'Cucumber', quantity: 100, unit: 'g' },
          { name: 'Feta cheese', quantity: 60, unit: 'g' },
          { name: 'Olives', quantity: 40, unit: 'g' },
          { name: 'Red onion', quantity: 30, unit: 'g' },
          { name: 'Olive oil', quantity: 2, unit: 'tbsp' },
          { name: 'Lemon juice', quantity: 1, unit: 'tbsp' }
        ]),
        summary: 'Nutritious quinoa bowl with Mediterranean vegetables and feta',
        time: 20,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        nutritional_info: JSON.stringify({
          calories: 380,
          protein: 16,
          carbs: 48,
          fats: 14
        }),
        rating: 4.9,
        rating_count: 428,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      // Dinner recipes
      {
        id: 'dinner-1',
        title: 'Teriyaki Salmon with Stir-Fried Vegetables',
        cuisine: 'Asian',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Salmon fillet', quantity: 400, unit: 'g' },
          { name: 'Broccoli', quantity: 200, unit: 'g' },
          { name: 'Bell peppers', quantity: 150, unit: 'g' },
          { name: 'Carrots', quantity: 100, unit: 'g' },
          { name: 'Teriyaki sauce', quantity: 60, unit: 'ml' },
          { name: 'Sesame oil', quantity: 1, unit: 'tbsp' },
          { name: 'Garlic', quantity: 2, unit: 'cloves' },
          { name: 'Ginger', quantity: 1, unit: 'tbsp' },
          { name: 'Brown rice', quantity: 150, unit: 'g' }
        ]),
        summary: 'Glazed salmon with colorful stir-fried vegetables over brown rice',
        time: 35,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['dairy-free', 'gluten-free-option']),
        nutritional_info: JSON.stringify({
          calories: 520,
          protein: 42,
          carbs: 45,
          fats: 18
        }),
        rating: 4.8,
        rating_count: 567,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      // Snacks
      {
        id: 'snack-1',
        title: 'Hummus with Veggie Sticks',
        cuisine: 'Mediterranean',
        meal: 'snack',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Hummus', quantity: 150, unit: 'g' },
          { name: 'Carrot sticks', quantity: 100, unit: 'g' },
          { name: 'Cucumber sticks', quantity: 100, unit: 'g' },
          { name: 'Bell pepper strips', quantity: 100, unit: 'g' }
        ]),
        summary: 'Creamy hummus served with fresh cut vegetables',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({
          calories: 180,
          protein: 8,
          carbs: 22,
          fats: 8
        }),
        rating: 4.5,
        rating_count: 234,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    await queryInterface.bulkInsert('recipes', recipes, {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('recipes', null, {});
  }
};
