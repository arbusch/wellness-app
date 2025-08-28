'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    // 1. Drop the default on dietary_tags
    await queryInterface.sequelize.query(`
      ALTER TABLE "recipes" ALTER COLUMN "dietary_tags" DROP DEFAULT;
    `);

    // 2. Alter column type with explicit casting
    await queryInterface.sequelize.query(`
      ALTER TABLE "recipes"
      ALTER COLUMN "dietary_tags" TYPE JSONB
      USING to_jsonb("dietary_tags");
    `);

    // 3. Set the new JSONB default
    await queryInterface.sequelize.query(`
      ALTER TABLE "recipes"
      ALTER COLUMN "dietary_tags"
      SET DEFAULT '[]'::jsonb;
    `);
  },

  async down(queryInterface, Sequelize) {
    // Rollback back to ARRAY(TEXT)

    await queryInterface.sequelize.query(`
      ALTER TABLE "recipes"
      ALTER COLUMN "dietary_tags" DROP DEFAULT;
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE "recipes"
      ALTER COLUMN "dietary_tags" TYPE TEXT[]
      USING ARRAY(SELECT jsonb_array_elements_text("dietary_tags"));
    `);

    await queryInterface.sequelize.query(`
      ALTER TABLE "recipes"
      ALTER COLUMN "dietary_tags"
      SET DEFAULT ARRAY[]::TEXT[];
    `);
  }
};