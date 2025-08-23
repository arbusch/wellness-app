'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add unique constraint to WeightHistories
    await queryInterface.addIndex('WeightHistories', ['user_id', 'date'], {
      unique: true,
      name: 'weight_history_user_date_unique'
    });

    // Add unique constraint to ActivityLogs
    await queryInterface.addIndex('ActivityLogs', ['user_id', 'activity_type', 'date'], {
      unique: true,
      name: 'activity_log_user_type_date_unique'
    });

    // Add setup_complete to Users if not exists
    const tableDesc = await queryInterface.describeTable('Users');
    if (!tableDesc.setup_complete) {
      await queryInterface.addColumn('Users', 'setup_complete', {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
        allowNull: false
      });
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeIndex('WeightHistories', 'weight_history_user_date_unique');
    await queryInterface.removeIndex('ActivityLogs', 'activity_log_user_type_date_unique');
    await queryInterface.removeColumn('Users', 'setup_complete');
  }
};