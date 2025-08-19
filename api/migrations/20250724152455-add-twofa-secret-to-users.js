'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Users', 'two_factor_secret', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: '2FA secret for TOTP verification',
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Users', 'two_factor_secret');
  }
};
