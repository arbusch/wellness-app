// api/migrations/20250821130000-add-privacy-consent.js
'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add privacy consent fields to Users table
    await queryInterface.addColumn('Users', 'privacy_consent_given', {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
      allowNull: false,
      comment: 'Whether user has given privacy consent'
    });

    await queryInterface.addColumn('Users', 'privacy_consent_date', {
      type: Sequelize.DATE,
      allowNull: true,
      comment: 'When privacy consent was given'
    });

    await queryInterface.addColumn('Users', 'privacy_consent_version', {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: '1.0',
      comment: 'Version of privacy policy user consented to'
    });

    await queryInterface.addColumn('Users', 'data_sharing_preferences', {
      type: Sequelize.JSON,
      allowNull: true,
      defaultValue: {
        analytics: false,
        marketing: false,
        research: false,
        third_party: false,
        email_notifications: true
      },
      comment: 'User data sharing preferences'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Users', 'privacy_consent_given');
    await queryInterface.removeColumn('Users', 'privacy_consent_date');
    await queryInterface.removeColumn('Users', 'privacy_consent_version');
    await queryInterface.removeColumn('Users', 'data_sharing_preferences');
  }
};