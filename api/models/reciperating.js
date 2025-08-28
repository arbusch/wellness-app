// api/models/reciperating.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class RecipeRating extends Model {
    static associate(models) {
      RecipeRating.belongsTo(models.User, { 
        foreignKey: 'user_id',
        as: 'user' 
      });
      RecipeRating.belongsTo(models.Recipe, { 
        foreignKey: 'recipe_id',
        as: 'recipe' 
      });
    }
  }

  RecipeRating.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    recipe_id: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    rating: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
        max: 5
      }
    },
    review: {
      type: DataTypes.TEXT,
    },
    is_verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    }
  }, {
    sequelize,
    modelName: 'RecipeRating',
    tableName: 'recipe_ratings',
    indexes: [
      {
        unique: true,
        fields: ['user_id', 'recipe_id']
      }
    ]
  });

  return RecipeRating;
};