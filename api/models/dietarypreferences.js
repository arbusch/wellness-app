// api/models/DietaryPreferences.js
// Fixed model definition for PostgreSQL arrays

const { Model, DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  class DietaryPreferences extends Model {
    static associate(models) {
      DietaryPreferences.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'user'
      });
    }
  }

  DietaryPreferences.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      unique: true,
      references: {
        model: 'Users',
        key: 'id'
      }
    },
    // IMPORTANT: Use DataTypes.ARRAY for PostgreSQL arrays
    dietary_restrictions: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      defaultValue: [],
      allowNull: false
    },
    allergies: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      defaultValue: [],
      allowNull: false
    },
    disliked_ingredients: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      defaultValue: [],
      allowNull: false
    },
    cuisine_preferences: {
      type: DataTypes.ARRAY(DataTypes.TEXT),
      defaultValue: [],
      allowNull: false
    },
    calorie_target: {
      type: DataTypes.INTEGER,
      defaultValue: 2000
    },
    protein_target: {
      type: DataTypes.FLOAT,
      defaultValue: 100
    },
    carbs_target: {
      type: DataTypes.FLOAT,
      defaultValue: 250
    },
    fats_target: {
      type: DataTypes.FLOAT,
      defaultValue: 70
    },
    meals_per_day: {
      type: DataTypes.INTEGER,
      defaultValue: 3,
      validate: {
        min: 1,
        max: 6
      }
    },
    snacks_per_day: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      validate: {
        min: 0,
        max: 5
      }
    },
    preferred_meal_times: {
      type: DataTypes.JSONB,
      defaultValue: {}
    },
    timezone: {
      type: DataTypes.STRING,
      defaultValue: 'UTC'
    }
  }, {
    sequelize,
    modelName: 'DietaryPreferences',
    tableName: 'dietary_preferences',
    timestamps: true,
    // IMPORTANT: Don't let Sequelize auto-stringify arrays
    hooks: {
      beforeSave: (instance) => {
        // Ensure arrays are actual arrays, not strings
        ['dietary_restrictions', 'allergies', 'disliked_ingredients', 'cuisine_preferences'].forEach(field => {
          if (typeof instance[field] === 'string') {
            try {
              instance[field] = JSON.parse(instance[field]);
            } catch (e) {
              console.error(`Failed to parse ${field}:`, e);
              instance[field] = [];
            }
          }
          // Ensure it's an array
          if (!Array.isArray(instance[field])) {
            instance[field] = [];
          }
        });
      }
    }
  });

  return DietaryPreferences;
};