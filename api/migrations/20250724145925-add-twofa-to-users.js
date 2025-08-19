'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Users', 'two_factor_enabled', {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Flag to indicate if user has enabled two-factor authentication',
    });
    await queryInterface.addColumn('Users', 'two_factor_secret', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'Secret key for two-factor authentication',
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Users', 'two_factor_enabled');
    await queryInterface.removeColumn('Users', 'two_factor_secret');
  }
};
