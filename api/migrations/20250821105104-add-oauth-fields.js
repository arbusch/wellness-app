'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add OAuth provider columns
    await queryInterface.addColumn('Users', 'oauth_provider', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'OAuth provider name (google, github, etc.)'
    });

    await queryInterface.addColumn('Users', 'oauth_id', {
      type: Sequelize.STRING,
      allowNull: true,
      comment: 'Unique ID from OAuth provider'
    });

    // Add index for faster OAuth lookups
    await queryInterface.addIndex('Users', ['oauth_provider', 'oauth_id'], {
      name: 'users_oauth_idx',
      where: {
        oauth_provider: { [Sequelize.Op.ne]: null }
      }
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeIndex('Users', 'users_oauth_idx');
    await queryInterface.removeColumn('Users', 'oauth_id');
    await queryInterface.removeColumn('Users', 'oauth_provider');
  }
};