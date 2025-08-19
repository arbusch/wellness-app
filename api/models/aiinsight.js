'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class AIInsight extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  AIInsight.init({
    user_id: DataTypes.UUID,
    content: DataTypes.TEXT,
    type: DataTypes.STRING,
    generated_at: DataTypes.DATE
  }, {
    sequelize,
    modelName: 'AIInsight',
    tableName: 'AIInsights',
    timestamps: true
  });
  return AIInsight;
};