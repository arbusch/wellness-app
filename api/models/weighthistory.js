'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class WeightHistory extends Model {
    static associate(models) {
      // Each WeightHistory belongs to one User
      WeightHistory.belongsTo(models.User, { foreignKey: 'user_id' });
    }
  }

  WeightHistory.init({
    user_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    weight_kg: {
      type: DataTypes.FLOAT,
      allowNull: false
    },
    date: {
      type: DataTypes.DATE,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'WeightHistory',
  });

  return WeightHistory;
};
