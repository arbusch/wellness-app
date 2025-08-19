'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class WellnessScoreHistory extends Model {
    static associate(models) {
      // Each WellnessScoreHistory belongs to one User
      WellnessScoreHistory.belongsTo(models.User, { foreignKey: 'user_id' });
    }
  }

  WellnessScoreHistory.init({
    user_id: {
      type: DataTypes.UUID,
      allowNull: false
    },
    score: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    date: {
      type: DataTypes.DATE,
      allowNull: false
    },
    component_breakdown: {
      type: DataTypes.JSON,
      allowNull: true
    }
  }, {
    sequelize,
    modelName: 'WellnessScoreHistory',
  });

  return WellnessScoreHistory;
};
