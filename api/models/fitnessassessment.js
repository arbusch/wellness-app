'use strict';

module.exports = (sequelize, DataTypes) => {
  const FitnessAssessment = sequelize.define('FitnessAssessment', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      allowNull: false,
      primaryKey: true
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'Users', key: 'id' },
      onDelete: 'CASCADE'
    },
    activity_frequency: DataTypes.STRING,
    exercise_types: DataTypes.ARRAY(DataTypes.STRING),
    session_duration: DataTypes.INTEGER,
    fitness_level: DataTypes.STRING,
    exercise_environment: DataTypes.STRING,
    time_of_day_preference: DataTypes.STRING,
    endurance_level: DataTypes.STRING,
    strength_indicators: DataTypes.STRING
  }, {
    tableName: 'FitnessAssessments',
    timestamps: true
  });

  FitnessAssessment.associate = (models) => {
    // Each FitnessAssessment belongs to one User
    FitnessAssessment.belongsTo(models.User, { foreignKey: 'user_id' });
  };

  return FitnessAssessment;
};
