
// =====================================
// api/models/ShoppingListItem.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ShoppingListItem extends Model {
    static associate(models) {
      ShoppingListItem.belongsTo(models.ShoppingList, {
        foreignKey: 'shopping_list_id',
        as: 'shopping_list'
      });
    }
  }
  
  ShoppingListItem.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    shopping_list_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    ingredient_id: {
      type: DataTypes.STRING,
      allowNull: true
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    quantity: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    unit: {
      type: DataTypes.STRING,
      allowNull: false
    },
    category: {
      type: DataTypes.STRING,
      allowNull: true
    },
    checked: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  }, {
    sequelize,
    modelName: 'ShoppingListItem',
    tableName: 'shopping_list_items'
  });
  
  return ShoppingListItem;
};