// api/models/ShoppingList.js
'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ShoppingList extends Model {
    static associate(models) {
      ShoppingList.belongsTo(models.User, {
        foreignKey: 'user_id',
        as: 'user'
      });
      ShoppingList.hasMany(models.ShoppingListItem, {
        foreignKey: 'shopping_list_id',
        as: 'items'
      });
    }
  }
  
  ShoppingList.init({
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false
    },
    status: {
      type: DataTypes.ENUM('pending', 'completed'),
      defaultValue: 'pending'
    }
  }, {
    sequelize,
    modelName: 'ShoppingList',
    tableName: 'shopping_lists'
  });
  
  return ShoppingList;
};
