// api/scripts/inspect-schema.js
// Run this to see your exact database schema

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

async function inspectSchema() {
  console.log('🔍 Inspecting Database Schema...\n');
  
  try {
    // 1. Show all columns with types
    console.log('📋 RECIPES TABLE STRUCTURE:');
    console.log('='.repeat(80));
    
    const columnsQuery = `
      SELECT 
        column_name,
        data_type,
        udt_name,
        is_nullable,
        column_default,
        CASE 
          WHEN data_type = 'ARRAY' THEN udt_name || '[]'
          WHEN data_type = 'character varying' THEN 'VARCHAR'
          ELSE data_type
        END as display_type
      FROM information_schema.columns
      WHERE table_name = 'recipes'
      ORDER BY ordinal_position
    `;
    
    const columns = await pool.query(columnsQuery);
    
    console.table(columns.rows.map(row => ({
      Column: row.column_name,
      Type: row.display_type,
      'UDT Name': row.udt_name,
      Nullable: row.is_nullable,
      Default: row.column_default ? row.column_default.substring(0, 30) : null
    })));
    
    // 2. Focus on the problematic columns
    console.log('\n🎯 KEY COLUMNS (ARRAY/JSONB):');
    console.log('='.repeat(80));
    
    const keyColumnsQuery = `
      SELECT 
        column_name,
        data_type,
        udt_name
      FROM information_schema.columns
      WHERE table_name = 'recipes'
        AND column_name IN ('dietary_tags', 'ingredients', 'preparation', 'nutritional_info')
      ORDER BY column_name
    `;
    
    const keyColumns = await pool.query(keyColumnsQuery);
    console.table(keyColumns.rows);
    
    // 3. Sample actual data to see format
    console.log('\n📊 SAMPLE RECIPE DATA:');
    console.log('='.repeat(80));
    
    const sampleQuery = `
      SELECT 
        title,
        meal,
        dietary_tags,
        pg_typeof(dietary_tags)::text as dietary_tags_type,
        jsonb_typeof(ingredients) as ingredients_type,
        jsonb_typeof(preparation) as preparation_type,
        jsonb_typeof(nutritional_info) as nutritional_info_type
      FROM recipes
      LIMIT 1
    `;
    
    const sample = await pool.query(sampleQuery);
    
    if (sample.rows.length > 0) {
      console.log('\nTitle:', sample.rows[0].title);
      console.log('Meal:', sample.rows[0].meal);
      console.log('\nDietary Tags:', sample.rows[0].dietary_tags);
      console.log('  Type:', sample.rows[0].dietary_tags_type);
      console.log('\nIngredients Type:', sample.rows[0].ingredients_type);
      console.log('Preparation Type:', sample.rows[0].preparation_type);
      console.log('Nutritional Info Type:', sample.rows[0].nutritional_info_type);
      
      // Show full sample
      const fullSampleQuery = 'SELECT * FROM recipes LIMIT 1';
      const fullSample = await pool.query(fullSampleQuery);
      console.log('\n📄 FULL SAMPLE RECIPE:');
      console.log(JSON.stringify(fullSample.rows[0], null, 2));
    } else {
      console.log('\n⚠️  No recipes in database yet');
    }
    
    // 4. Check dietary_tags specifically
    console.log('\n\n🏷️  DIETARY_TAGS EXAMPLES:');
    console.log('='.repeat(80));
    
    const tagsQuery = `
      SELECT 
        title,
        dietary_tags,
        array_length(dietary_tags, 1) as tag_count
      FROM recipes
      WHERE dietary_tags IS NOT NULL
      LIMIT 5
    `;
    
    const tags = await pool.query(tagsQuery);
    
    if (tags.rows.length > 0) {
      tags.rows.forEach(row => {
        console.log(`\n${row.title}:`);
        console.log(`  Tags: ${row.dietary_tags}`);
        console.log(`  Count: ${row.tag_count}`);
      });
    } else {
      console.log('No recipes with dietary tags found');
    }
    
    // 5. Database stats
    console.log('\n\n📊 DATABASE STATISTICS:');
    console.log('='.repeat(80));
    
    const statsQuery = `
      SELECT 
        COUNT(*) as total_recipes,
        COUNT(*) FILTER (WHERE meal = 'breakfast') as breakfast,
        COUNT(*) FILTER (WHERE meal = 'lunch') as lunch,
        COUNT(*) FILTER (WHERE meal = 'dinner') as dinner,
        COUNT(*) FILTER (WHERE meal = 'snack') as snack,
        COUNT(*) FILTER (WHERE source = 'spoonacular') as spoonacular,
        COUNT(*) FILTER (WHERE source = 'database') as database_source
      FROM recipes
    `;
    
    const stats = await pool.query(statsQuery);
    console.table(stats.rows);
    
    // 6. Show the exact insert format needed
    console.log('\n\n✅ CORRECT INSERT FORMAT:');
    console.log('='.repeat(80));
    
    console.log(`
Based on your schema, use this format:

const query = \`
  INSERT INTO recipes (
    id, title, cuisine, meal, servings, 
    ingredients, summary, time, difficulty_level, 
    dietary_tags, nutritional_info, source, img, 
    preparation, rating, rating_count,
    "createdAt", "updatedAt"
  ) VALUES (
    gen_random_uuid(),
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15,
    NOW(), NOW()
  )
\`;

const values = [
  'Recipe Title',                    // $1 - title
  'Italian',                         // $2 - cuisine
  'dinner',                          // $3 - meal
  4,                                 // $4 - servings
  JSON.stringify([...]),             // $5 - ingredients (JSONB)
  'Summary text',                    // $6 - summary
  30,                                // $7 - time
  'medium',                          // $8 - difficulty_level
  ['vegan', 'gluten-free'],          // $9 - dietary_tags (${keyColumns.rows.find(r => r.column_name === 'dietary_tags')?.udt_name === 'text' ? 'text[]' : 'ARRAY'})
  JSON.stringify({...}),             // $10 - nutritional_info (JSONB)
  'spoonacular',                     // $11 - source
  'https://image.jpg',               // $12 - img
  JSON.stringify([...]),             // $13 - preparation (JSONB)
  4.5,                               // $14 - rating
  100                                // $15 - rating_count
];
`);
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('\nFull error:', error);
  } finally {
    await pool.end();
  }
}

inspectSchema();