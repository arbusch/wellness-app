'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Create dietary_preferences table
    await queryInterface.createTable('dietary_preferences', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Users', // Capital U - matches your existing Users table
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      dietary_restrictions: {
        type: Sequelize.ARRAY(Sequelize.STRING),
        defaultValue: [],
        comment: 'vegetarian, vegan, keto, paleo, gluten-free, dairy-free, etc.'
      },
      allergies: {
        type: Sequelize.ARRAY(Sequelize.STRING),
        defaultValue: [],
        comment: 'nuts, shellfish, eggs, soy, wheat, fish, etc.'
      },
      disliked_ingredients: {
        type: Sequelize.ARRAY(Sequelize.STRING),
        defaultValue: []
      },
      cuisine_preferences: {
        type: Sequelize.ARRAY(Sequelize.STRING),
        defaultValue: [],
        comment: 'Italian, Mexican, Chinese, Indian, Mediterranean, etc.'
      },
      calorie_target: {
        type: Sequelize.INTEGER,
        comment: 'Daily calorie target in kcal'
      },
      protein_target: {
        type: Sequelize.FLOAT,
        comment: 'Daily protein target in grams'
      },
      carbs_target: {
        type: Sequelize.FLOAT,
        comment: 'Daily carbs target in grams'
      },
      fats_target: {
        type: Sequelize.FLOAT,
        comment: 'Daily fats target in grams'
      },
      meals_per_day: {
        type: Sequelize.INTEGER,
        defaultValue: 3
      },
      snacks_per_day: {
        type: Sequelize.INTEGER,
        defaultValue: 2
      },
      preferred_meal_times: {
        type: Sequelize.JSONB,
        defaultValue: {},
        comment: 'ISO 8601 times for each meal'
      },
      timezone: {
        type: Sequelize.STRING,
        defaultValue: 'UTC'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Create ingredients table
    await queryInterface.createTable('ingredients', {
      id: {
        type: Sequelize.STRING,
        primaryKey: true,
      },
      label: {
        type: Sequelize.STRING,
        allowNull: false
      },
      unit: {
        type: Sequelize.STRING,
        defaultValue: 'gram',
        comment: 'Standard unit: gram for solids, milliliter for liquids'
      },
      quantity: {
        type: Sequelize.FLOAT,
        defaultValue: 100,
        comment: 'Standard quantity for nutritional calculations'
      },
      nutrition: {
        type: Sequelize.JSONB,
        allowNull: false,
        comment: 'Contains calories, carbs, protein, fats per standard quantity'
      },
      category: {
        type: Sequelize.STRING,
        comment: 'dairy, protein, vegetables, fruits, grains, etc.'
      },
      embedding: {
        type: Sequelize.ARRAY(Sequelize.FLOAT),
        comment: 'Vector embedding for similarity search'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Create recipes table
    await queryInterface.createTable('recipes', {
      id: {
        type: Sequelize.STRING,
        primaryKey: true,
      },
      title: {
        type: Sequelize.STRING,
        allowNull: false
      },
      cuisine: {
        type: Sequelize.STRING
      },
      meal: {
        type: Sequelize.STRING,
        comment: 'breakfast, lunch, dinner, snack'
      },
      servings: {
        type: Sequelize.INTEGER,
        defaultValue: 1
      },
      ingredients: {
        type: Sequelize.JSONB,
        allowNull: false,
        comment: 'Array of {id, name, quantity}'
      },
      summary: {
        type: Sequelize.TEXT
      },
      time: {
        type: Sequelize.INTEGER,
        comment: 'Preparation time in minutes'
      },
      difficulty_level: {
        type: Sequelize.STRING,
        defaultValue: 'medium'
      },
      dietary_tags: {
        type: Sequelize.ARRAY(Sequelize.STRING),
        defaultValue: []
      },
      source: {
        type: Sequelize.STRING,
        defaultValue: 'rag-database'
      },
      img: {
        type: Sequelize.STRING
      },
      preparation: {
        type: Sequelize.JSONB,
        comment: 'Array of {step, description, ingredients}'
      },
      nutritional_info: {
        type: Sequelize.JSONB,
        comment: 'Calculated nutritional information'
      },
      embedding: {
        type: Sequelize.ARRAY(Sequelize.FLOAT),
        comment: 'Vector embedding for similarity search'
      },
      rating: {
        type: Sequelize.FLOAT,
        defaultValue: 0
      },
      rating_count: {
        type: Sequelize.INTEGER,
        defaultValue: 0
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Create meal_plans table
    await queryInterface.createTable('meal_plans', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      name: {
        type: Sequelize.STRING
      },
      duration: {
        type: Sequelize.STRING,
        comment: 'daily or weekly'
      },
      start_date: {
        type: Sequelize.DATE,
        allowNull: false
      },
      end_date: {
        type: Sequelize.DATE,
        allowNull: false
      },
      version: {
        type: Sequelize.INTEGER,
        defaultValue: 1
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
      },
      meal_structure: {
        type: Sequelize.JSONB,
        comment: 'Configuration for meals and snacks per day'
      },
      nutritional_summary: {
        type: Sequelize.JSONB,
        comment: 'Overall nutritional analysis'
      },
      generation_prompts: {
        type: Sequelize.JSONB,
        comment: 'Sequential prompts used for generation'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Create meals table (individual meals in a plan)
    await queryInterface.createTable('meals', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      meal_plan_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'meal_plans',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      recipe_id: {
        type: Sequelize.STRING,
        references: {
          model: 'recipes',
          key: 'id'
        }
      },
      custom_meal: {
        type: Sequelize.JSONB,
        comment: 'For user-added custom meals'
      },
      meal_type: {
        type: Sequelize.STRING,
        allowNull: false,
        comment: 'breakfast, lunch, dinner, snack'
      },
      scheduled_time: {
        type: Sequelize.DATE,
        allowNull: false,
        comment: 'ISO 8601 timestamp'
      },
      day_of_week: {
        type: Sequelize.INTEGER,
        comment: '0-6 for Sunday-Saturday'
      },
      position: {
        type: Sequelize.INTEGER,
        comment: 'Order within the day'
      },
      servings_override: {
        type: Sequelize.FLOAT,
        comment: 'Multiplier for recipe servings'
      },
      nutritional_info: {
        type: Sequelize.JSONB
      },
      is_completed: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      notes: {
        type: Sequelize.TEXT
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Create shopping_lists table
    await queryInterface.createTable('shopping_lists', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      meal_plan_id: {
        type: Sequelize.UUID,
        references: {
          model: 'meal_plans',
          key: 'id'
        },
        onDelete: 'SET NULL'
      },
      name: {
        type: Sequelize.STRING
      },
      items: {
        type: Sequelize.JSONB,
        comment: 'Array of {ingredient_id, name, quantity, unit, category, checked}'
      },
      generated_date: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Create meal_plan_versions table for versioning
    await queryInterface.createTable('meal_plan_versions', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      meal_plan_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'meal_plans',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      version: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      snapshot: {
        type: Sequelize.JSONB,
        allowNull: false,
        comment: 'Complete snapshot of the meal plan at this version'
      },
      change_description: {
        type: Sequelize.TEXT
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Create recipe_ratings table for community features
    await queryInterface.createTable('recipe_ratings', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.literal('gen_random_uuid()'),
        primaryKey: true,
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      recipe_id: {
        type: Sequelize.STRING,
        allowNull: false,
        references: {
          model: 'recipes',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      rating: {
        type: Sequelize.INTEGER,
        allowNull: false,
        validate: {
          min: 1,
          max: 5
        }
      },
      review: {
        type: Sequelize.TEXT
      },
      is_verified: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    // Create indexes for better performance
    await queryInterface.addIndex('dietary_preferences', ['user_id']);
    await queryInterface.addIndex('ingredients', ['category']);
    await queryInterface.addIndex('recipes', ['meal']);
    await queryInterface.addIndex('recipes', ['cuisine']);
    await queryInterface.addIndex('meal_plans', ['user_id', 'is_active']);
    await queryInterface.addIndex('meals', ['meal_plan_id', 'scheduled_time']);
    await queryInterface.addIndex('shopping_lists', ['user_id']);
    await queryInterface.addIndex('recipe_ratings', ['recipe_id']);
    await queryInterface.addIndex('recipe_ratings', ['user_id', 'recipe_id'], { unique: true });
  },

  down: async (queryInterface, Sequelize) => {
    // Drop tables in reverse order due to foreign key constraints
    await queryInterface.dropTable('recipe_ratings');
    await queryInterface.dropTable('meal_plan_versions');
    await queryInterface.dropTable('shopping_lists');
    await queryInterface.dropTable('meals');
    await queryInterface.dropTable('meal_plans');
    await queryInterface.dropTable('recipes');
    await queryInterface.dropTable('ingredients');
    await queryInterface.dropTable('dietary_preferences');
  }
};