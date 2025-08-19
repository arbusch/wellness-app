'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('HealthProfiles', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      user_id: {
        type: Sequelize.UUID,
      allowNull: false,
      references: { model: 'Users', key: 'id' },
      onDelete: 'CASCADE'
      },
      birthdate: {
        type: Sequelize.DATE
      },
      gender: {
        type: Sequelize.STRING
      },
      height_cm: {
        type: Sequelize.DECIMAL
      },
      weight_kg: {
        type: Sequelize.DECIMAL
      },
      occupation: {
        type: Sequelize.STRING
      },
      activity_level: {
        type: Sequelize.STRING
      },
      dietary_preferences: {
        type: Sequelize.ARRAY(Sequelize.TEXT),
      allowNull: true
      },
      dietary_restrictions: {
        type: Sequelize.ARRAY(Sequelize.TEXT),
      allowNull: true
      },
      goal_type: {
        type: Sequelize.STRING
      },
      target_value: {
        type: Sequelize.DECIMAL
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('HealthProfiles');
  }
};