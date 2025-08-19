'use strict';
const { Model } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class ActivityLog extends Model {
    static associate(models) {
      // Each ActivityLog belongs to one User
      ActivityLog.belongsTo(models.User, { foreignKey: 'user_id' });
    }
  }

  ActivityLog.init({
    user_id: DataTypes.UUID,
    activity_type: DataTypes.STRING,
    duration_min: DataTypes.INTEGER,
    date: DataTypes.DATE
  }, {
    sequelize,
    modelName: 'ActivityLog',
  });

  return ActivityLog;
};
