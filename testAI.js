// testAI.js
require('dotenv').config({ path: './api/.env' });
const axios = require('axios');

async function testAIInsight() {
  try {
    // Replace with a valid JWT token from your auth system
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJjMjQ4MGU1NS1lN2Q3LTQ5N2MtOTk5Mi1iYmI3ZTI1NDc5YmQiLCJlbWFpbCI6Im1ybndvcmRAdGVzdC5jb20iLCJpYXQiOjE3NTUyNzQwODIsImV4cCI6MTc1NTI3NDk4Mn0.aScfjxssm0pmP669Th4vVIyOEY0hi7ly-TguqOFjVU0';

    // Sample PII-safe userData
    const userData = {
      profile: { height_cm: 175, weight_kg: 70, bmi: 22.9, age: 30, sex: 'male' },
      goals: { type: 'weight_loss', target_weight_kg: 65, target_activity_days_per_week: 4, notes: 'Prefer morning workouts' },
      dietaryRestrictions: ['gluten', 'peanuts'],
      activityLog: [],
      weightHistory: [],
      wellnessScore: 80,
      components: null,
    };

    const type = 'weekly'; // daily, weekly, goal_change, general

    const response = await axios.post(
      'http://localhost:4000/ai/insight',
      { userData, type },
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    console.log('AI Insight response:');
    console.log(JSON.stringify(response.data, null, 2));
  } catch (err) {
    console.error('Error calling AI insight endpoint:');
    if (err.response) {
      console.error(err.response.status, err.response.data);
    } else {
      console.error(err.message);
    }
  }
}

testAIInsight();
