'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('FitnessAssessments', {
      id: {
        allowNull: false,
        primaryKey: true,
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4
      },
      user_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'id'
        },
        onDelete: 'CASCADE'
      },
      activity_frequency: {
        type: Sequelize.STRING,
        allowNull: true
      },
      exercise_types: {
        type: Sequelize.ARRAY(Sequelize.STRING),
        allowNull: true
      },
      session_duration: {
        type: Sequelize.INTEGER,
        allowNull: true
      },
      fitness_level: {
        type: Sequelize.STRING,
        allowNull: true
      },
      exercise_environment: {
        type: Sequelize.STRING,
        allowNull: true
      },
      time_of_day_preference: {
        type: Sequelize.STRING,
        allowNull: true
      },
      endurance_level: {
        type: Sequelize.STRING,
        allowNull: true
      },
      strength_indicators: {
        type: Sequelize.STRING,
        allowNull: true
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('FitnessAssessments');
  }
};
