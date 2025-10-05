'use strict';

module.exports = (sequelize, DataTypes) => {
  const MealPlanVersion = sequelize.define('MealPlanVersion', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    meal_plan_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'meal_plans',
        key: 'id'
      }
    },
    version: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    data: {
      type: DataTypes.JSONB,
      allowNull: false
      // ✅ Remove custom getter/setter - let Sequelize handle this natively
    },
    description: {
      type: DataTypes.STRING,
      allowNull: true
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  }, {
    tableName: 'meal_plan_versions',
    timestamps: false, // you can switch to true if you want Sequelize to manage timestamps
    underscored: true,
    indexes: [
      {
        unique: true,
        fields: ['meal_plan_id', 'version']
      }
    ]
  });

  MealPlanVersion.associate = (models) => {
    MealPlanVersion.belongsTo(models.MealPlan, {
      foreignKey: 'meal_plan_id',
      as: 'meal_plan'
    });
  };

  return MealPlanVersion;
};
