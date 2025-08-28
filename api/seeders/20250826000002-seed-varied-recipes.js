// api/seeders/20250826000002-seed-varied-recipes.js
'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Define varied recipes across different cuisines and meal types
    const recipes = [
      // BREAKFAST RECIPES (Various cuisines)
      {
        id: 'seed_breakfast_1',
        title: 'Classic American Pancakes',
        cuisine: 'American',
        meal: 'breakfast',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Flour', quantity: 200, unit: 'g' },
          { name: 'Milk', quantity: 250, unit: 'ml' },
          { name: 'Eggs', quantity: 2, unit: 'whole' },
          { name: 'Maple Syrup', quantity: 50, unit: 'ml' }
        ]),
        summary: 'Fluffy American-style pancakes with maple syrup',
        time: 20,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian']),
        nutritional_info: JSON.stringify({ calories: 450, protein: 15, carbs: 65, fats: 15 }),
        source: 'database',
        rating: 4.5,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_breakfast_2',
        title: 'Mediterranean Shakshuka',
        cuisine: 'Mediterranean',
        meal: 'breakfast',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Eggs', quantity: 4, unit: 'whole' },
          { name: 'Tomatoes', quantity: 400, unit: 'g' },
          { name: 'Bell Peppers', quantity: 200, unit: 'g' },
          { name: 'Feta Cheese', quantity: 100, unit: 'g' }
        ]),
        summary: 'Eggs poached in spicy tomato sauce',
        time: 25,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        nutritional_info: JSON.stringify({ calories: 380, protein: 22, carbs: 18, fats: 24 }),
        source: 'database',
        rating: 4.7,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_breakfast_3',
        title: 'Japanese Tamagoyaki',
        cuisine: 'Asian',
        meal: 'breakfast',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Eggs', quantity: 4, unit: 'whole' },
          { name: 'Soy Sauce', quantity: 15, unit: 'ml' },
          { name: 'Mirin', quantity: 15, unit: 'ml' },
          { name: 'Sugar', quantity: 10, unit: 'g' }
        ]),
        summary: 'Sweet Japanese rolled omelette',
        time: 15,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['dairy-free']),
        nutritional_info: JSON.stringify({ calories: 280, protein: 20, carbs: 12, fats: 16 }),
        source: 'database',
        rating: 4.3,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_breakfast_4',
        title: 'French Croissant & Jam',
        cuisine: 'French',
        meal: 'breakfast',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Croissant', quantity: 2, unit: 'whole' },
          { name: 'Butter', quantity: 20, unit: 'g' },
          { name: 'Jam', quantity: 30, unit: 'g' }
        ]),
        summary: 'Classic French breakfast pastry',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian']),
        nutritional_info: JSON.stringify({ calories: 420, protein: 8, carbs: 52, fats: 22 }),
        source: 'database',
        rating: 4.4,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_breakfast_5',
        title: 'Mexican Huevos Rancheros',
        cuisine: 'Mexican',
        meal: 'breakfast',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Eggs', quantity: 4, unit: 'whole' },
          { name: 'Tortillas', quantity: 4, unit: 'whole' },
          { name: 'Black Beans', quantity: 200, unit: 'g' },
          { name: 'Salsa', quantity: 100, unit: 'ml' }
        ]),
        summary: 'Ranch-style eggs with beans and salsa',
        time: 20,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'high-protein']),
        nutritional_info: JSON.stringify({ calories: 460, protein: 24, carbs: 42, fats: 20 }),
        source: 'database',
        rating: 4.6,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_breakfast_6',
        title: 'Indian Masala Dosa',
        cuisine: 'Indian',
        meal: 'breakfast',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Dosa Batter', quantity: 300, unit: 'ml' },
          { name: 'Potatoes', quantity: 300, unit: 'g' },
          { name: 'Onions', quantity: 100, unit: 'g' },
          { name: 'Spices', quantity: 20, unit: 'g' }
        ]),
        summary: 'Crispy crepe with spiced potato filling',
        time: 30,
        difficulty_level: 'hard',
        dietary_tags: JSON.stringify(['vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({ calories: 390, protein: 12, carbs: 68, fats: 8 }),
        source: 'database',
        rating: 4.5,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_breakfast_7',
        title: 'Greek Yogurt Parfait',
        cuisine: 'Mediterranean',
        meal: 'breakfast',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Greek Yogurt', quantity: 200, unit: 'g' },
          { name: 'Honey', quantity: 30, unit: 'ml' },
          { name: 'Granola', quantity: 50, unit: 'g' },
          { name: 'Berries', quantity: 100, unit: 'g' }
        ]),
        summary: 'Healthy yogurt with granola and fresh berries',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'high-protein']),
        nutritional_info: JSON.stringify({ calories: 380, protein: 18, carbs: 52, fats: 12 }),
        source: 'database',
        rating: 4.7,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // LUNCH RECIPES (Various cuisines)
      {
        id: 'seed_lunch_1',
        title: 'Italian Caprese Salad',
        cuisine: 'Italian',
        meal: 'lunch',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Mozzarella', quantity: 200, unit: 'g' },
          { name: 'Tomatoes', quantity: 300, unit: 'g' },
          { name: 'Basil', quantity: 20, unit: 'g' },
          { name: 'Olive Oil', quantity: 30, unit: 'ml' }
        ]),
        summary: 'Fresh mozzarella, tomatoes, and basil',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegetarian', 'gluten-free']),
        nutritional_info: JSON.stringify({ calories: 420, protein: 22, carbs: 12, fats: 32 }),
        source: 'database',
        rating: 4.8,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_lunch_2',
        title: 'Vietnamese Banh Mi',
        cuisine: 'Asian',
        meal: 'lunch',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Baguette', quantity: 1, unit: 'whole' },
          { name: 'Pork', quantity: 150, unit: 'g' },
          { name: 'Pickled Vegetables', quantity: 100, unit: 'g' },
          { name: 'Cilantro', quantity: 10, unit: 'g' }
        ]),
        summary: 'Vietnamese sandwich with pickled vegetables',
        time: 15,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({ calories: 520, protein: 28, carbs: 58, fats: 18 }),
        source: 'database',
        rating: 4.6,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_lunch_3',
        title: 'Mexican Chicken Burrito Bowl',
        cuisine: 'Mexican',
        meal: 'lunch',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Chicken', quantity: 150, unit: 'g' },
          { name: 'Rice', quantity: 150, unit: 'g' },
          { name: 'Black Beans', quantity: 100, unit: 'g' },
          { name: 'Guacamole', quantity: 50, unit: 'g' }
        ]),
        summary: 'Protein-packed Mexican bowl',
        time: 20,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['gluten-free', 'high-protein']),
        nutritional_info: JSON.stringify({ calories: 580, protein: 35, carbs: 62, fats: 20 }),
        source: 'database',
        rating: 4.7,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_lunch_4',
        title: 'Japanese Teriyaki Salmon Bento',
        cuisine: 'Asian',
        meal: 'lunch',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Salmon', quantity: 150, unit: 'g' },
          { name: 'Rice', quantity: 150, unit: 'g' },
          { name: 'Edamame', quantity: 100, unit: 'g' },
          { name: 'Teriyaki Sauce', quantity: 30, unit: 'ml' }
        ]),
        summary: 'Glazed salmon with rice and vegetables',
        time: 25,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['dairy-free', 'high-protein']),
        nutritional_info: JSON.stringify({ calories: 540, protein: 32, carbs: 58, fats: 18 }),
        source: 'database',
        rating: 4.8,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_lunch_5',
        title: 'Greek Gyro Wrap',
        cuisine: 'Mediterranean',
        meal: 'lunch',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Lamb', quantity: 150, unit: 'g' },
          { name: 'Pita Bread', quantity: 1, unit: 'whole' },
          { name: 'Tzatziki', quantity: 50, unit: 'ml' },
          { name: 'Vegetables', quantity: 100, unit: 'g' }
        ]),
        summary: 'Traditional Greek wrap with lamb',
        time: 15,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({ calories: 550, protein: 30, carbs: 45, fats: 25 }),
        source: 'database',
        rating: 4.5,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_lunch_6',
        title: 'Thai Green Curry',
        cuisine: 'Asian',
        meal: 'lunch',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Chicken', quantity: 200, unit: 'g' },
          { name: 'Coconut Milk', quantity: 200, unit: 'ml' },
          { name: 'Vegetables', quantity: 200, unit: 'g' },
          { name: 'Green Curry Paste', quantity: 30, unit: 'g' }
        ]),
        summary: 'Spicy Thai curry with coconut milk',
        time: 30,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['gluten-free', 'dairy-free']),
        nutritional_info: JSON.stringify({ calories: 480, protein: 28, carbs: 32, fats: 26 }),
        source: 'database',
        rating: 4.6,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_lunch_7',
        title: 'American Club Sandwich',
        cuisine: 'American',
        meal: 'lunch',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Turkey', quantity: 100, unit: 'g' },
          { name: 'Bacon', quantity: 50, unit: 'g' },
          { name: 'Bread', quantity: 3, unit: 'slices' },
          { name: 'Lettuce & Tomato', quantity: 100, unit: 'g' }
        ]),
        summary: 'Triple-decker sandwich with turkey and bacon',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({ calories: 520, protein: 32, carbs: 42, fats: 22 }),
        source: 'database',
        rating: 4.4,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // DINNER RECIPES (Various cuisines)
      {
        id: 'seed_dinner_1',
        title: 'Italian Chicken Parmesan',
        cuisine: 'Italian',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Chicken Breast', quantity: 400, unit: 'g' },
          { name: 'Parmesan', quantity: 100, unit: 'g' },
          { name: 'Marinara Sauce', quantity: 200, unit: 'ml' },
          { name: 'Pasta', quantity: 200, unit: 'g' }
        ]),
        summary: 'Breaded chicken with marinara and cheese',
        time: 35,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({ calories: 680, protein: 42, carbs: 58, fats: 28 }),
        source: 'database',
        rating: 4.7,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_dinner_2',
        title: 'Indian Butter Chicken',
        cuisine: 'Indian',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Chicken', quantity: 400, unit: 'g' },
          { name: 'Butter', quantity: 50, unit: 'g' },
          { name: 'Cream', quantity: 100, unit: 'ml' },
          { name: 'Rice', quantity: 200, unit: 'g' }
        ]),
        summary: 'Creamy tomato-based curry with tender chicken',
        time: 40,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['gluten-free']),
        nutritional_info: JSON.stringify({ calories: 720, protein: 38, carbs: 62, fats: 32 }),
        source: 'database',
        rating: 4.8,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_dinner_3',
        title: 'Mexican Beef Fajitas',
        cuisine: 'Mexican',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Beef', quantity: 400, unit: 'g' },
          { name: 'Bell Peppers', quantity: 200, unit: 'g' },
          { name: 'Tortillas', quantity: 6, unit: 'whole' },
          { name: 'Sour Cream', quantity: 100, unit: 'ml' }
        ]),
        summary: 'Sizzling beef with peppers and onions',
        time: 25,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({ calories: 660, protein: 36, carbs: 54, fats: 30 }),
        source: 'database',
        rating: 4.6,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_dinner_4',
        title: 'French Coq au Vin',
        cuisine: 'French',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Chicken', quantity: 400, unit: 'g' },
          { name: 'Red Wine', quantity: 200, unit: 'ml' },
          { name: 'Mushrooms', quantity: 150, unit: 'g' },
          { name: 'Pearl Onions', quantity: 100, unit: 'g' }
        ]),
        summary: 'Classic French chicken braised in wine',
        time: 60,
        difficulty_level: 'hard',
        dietary_tags: JSON.stringify(['gluten-free', 'dairy-free']),
        nutritional_info: JSON.stringify({ calories: 580, protein: 40, carbs: 22, fats: 24 }),
        source: 'database',
        rating: 4.9,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_dinner_5',
        title: 'Chinese Kung Pao Chicken',
        cuisine: 'Asian',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Chicken', quantity: 400, unit: 'g' },
          { name: 'Peanuts', quantity: 50, unit: 'g' },
          { name: 'Sichuan Peppers', quantity: 10, unit: 'g' },
          { name: 'Rice', quantity: 200, unit: 'g' }
        ]),
        summary: 'Spicy stir-fry with peanuts and chilies',
        time: 20,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify(['dairy-free']),
        nutritional_info: JSON.stringify({ calories: 640, protein: 35, carbs: 58, fats: 26 }),
        source: 'database',
        rating: 4.5,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_dinner_6',
        title: 'American BBQ Ribs',
        cuisine: 'American',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Pork Ribs', quantity: 600, unit: 'g' },
          { name: 'BBQ Sauce', quantity: 150, unit: 'ml' },
          { name: 'Coleslaw', quantity: 200, unit: 'g' },
          { name: 'Cornbread', quantity: 100, unit: 'g' }
        ]),
        summary: 'Slow-cooked ribs with tangy BBQ sauce',
        time: 120,
        difficulty_level: 'medium',
        dietary_tags: JSON.stringify([]),
        nutritional_info: JSON.stringify({ calories: 780, protein: 42, carbs: 48, fats: 38 }),
        source: 'database',
        rating: 4.7,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_dinner_7',
        title: 'Mediterranean Grilled Sea Bass',
        cuisine: 'Mediterranean',
        meal: 'dinner',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Sea Bass', quantity: 400, unit: 'g' },
          { name: 'Olive Oil', quantity: 50, unit: 'ml' },
          { name: 'Lemon', quantity: 2, unit: 'whole' },
          { name: 'Roasted Vegetables', quantity: 300, unit: 'g' }
        ]),
        summary: 'Fresh grilled fish with herbs and lemon',
        time: 25,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['gluten-free', 'dairy-free', 'low-carb']),
        nutritional_info: JSON.stringify({ calories: 480, protein: 38, carbs: 18, fats: 28 }),
        source: 'database',
        rating: 4.8,
        createdAt: new Date(),
        updatedAt: new Date()
      },

      // SNACK RECIPES
      {
        id: 'seed_snack_1',
        title: 'Hummus with Veggie Sticks',
        cuisine: 'Mediterranean',
        meal: 'snack',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Hummus', quantity: 100, unit: 'g' },
          { name: 'Carrots', quantity: 100, unit: 'g' },
          { name: 'Cucumber', quantity: 100, unit: 'g' }
        ]),
        summary: 'Healthy protein-rich dip with vegetables',
        time: 5,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({ calories: 180, protein: 8, carbs: 20, fats: 8 }),
        source: 'database',
        rating: 4.5,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_snack_2',
        title: 'Energy Protein Balls',
        cuisine: 'International',
        meal: 'snack',
        servings: 2,
        ingredients: JSON.stringify([
          { name: 'Dates', quantity: 100, unit: 'g' },
          { name: 'Almonds', quantity: 50, unit: 'g' },
          { name: 'Protein Powder', quantity: 30, unit: 'g' }
        ]),
        summary: 'No-bake energy bites',
        time: 10,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({ calories: 220, protein: 12, carbs: 28, fats: 10 }),
        source: 'database',
        rating: 4.6,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'seed_snack_3',
        title: 'Mixed Nuts Trail Mix',
        cuisine: 'International',
        meal: 'snack',
        servings: 1,
        ingredients: JSON.stringify([
          { name: 'Mixed Nuts', quantity: 30, unit: 'g' },
          { name: 'Dried Fruit', quantity: 20, unit: 'g' }
        ]),
        summary: 'Portable healthy snack mix',
        time: 0,
        difficulty_level: 'easy',
        dietary_tags: JSON.stringify(['vegan', 'gluten-free']),
        nutritional_info: JSON.stringify({ calories: 200, protein: 6, carbs: 18, fats: 14 }),
        source: 'database',
        rating: 4.3,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    await queryInterface.bulkInsert('recipes', recipes, {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('recipes', {
      id: { 
        [Sequelize.Op.like]: 'seed_%' 
      }
    }, {});
  }
};