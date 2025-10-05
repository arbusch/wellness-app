// api/services/ai/openAIclient.js
const OpenAI = require('openai');

let client = null;

if (process.env.OPENAI_API_KEY) {
  console.log('✅ OpenAI API key detected, initializing client...');
  try {
    client = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    });
    console.log('✅ OpenAI client initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize OpenAI client:', error.message);
    // Fall back to mock mode
    client = createMockClient();
  }
} else {
  console.log('⚠️ No OpenAI API key found. Using mock mode.');
  client = createMockClient();
}

function createMockClient() {
  return {
    chat: {
      completions: {
        create: async ({ messages, model, temperature }) => {
          console.log('📌 Using mock OpenAI response');
          const userMessage = messages[messages.length - 1].content;
          
          // Return contextual mock responses
          if (userMessage.includes('dietary') || userMessage.includes('strategy')) {
            return {
              choices: [{
                message: {
                  content: JSON.stringify({
                    strategy: 'balanced',
                    focus: ['nutrition', 'variety', 'sustainability'],
                    meal_types: ['breakfast', 'lunch', 'dinner'],
                    considerations: ['dietary restrictions', 'preferences']
                  })
                }
              }]
            };
          }
          
          if (userMessage.includes('meal structure')) {
            return {
              choices: [{
                message: {
                  content: JSON.stringify({
                    days: Array.from({ length: 7 }, (_, i) => ({
                      date: new Date(Date.now() + i * 86400000).toISOString().split('T')[0],
                      meals: [
                        { meal_type: 'breakfast', time: '07:00', calorie_target: 400 },
                        { meal_type: 'lunch', time: '12:00', calorie_target: 600 },
                        { meal_type: 'dinner', time: '18:00', calorie_target: 700 }
                      ]
                    }))
                  })
                }
              }]
            };
          }
          
          // Default response
          return {
            choices: [{
              message: {
                content: JSON.stringify({
                  result: 'Mock response generated',
                  success: true
                })
              }
            }]
          };
        }
      }
    },
    embeddings: {
      create: async ({ input, model }) => {
        console.log('📌 Using mock embedding generation');
        return {
          data: [{
            embedding: new Array(1536).fill(0).map(() => Math.random() - 0.5)
          }]
        };
      }
    }
  };
}

module.exports = client;
