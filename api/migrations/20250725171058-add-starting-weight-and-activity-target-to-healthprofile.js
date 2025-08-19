'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('HealthProfiles', 'starting_weight_kg', {
      type: Sequelize.DECIMAL(5,2),
      allowNull: true,
    });

    await queryInterface.addColumn('HealthProfiles', 'activity_target_days', {
      type: Sequelize.INTEGER,
      allowNull: true,
      defaultValue: 3,  // sensible default if you want
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('HealthProfiles', 'starting_weight_kg');
    await queryInterface.removeColumn('HealthProfiles', 'activity_target_days');
  }
};
