// testOpenAI.js (CommonJS)
require('dotenv').config({ path: './api/.env' }); // adjust path if needed
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

console.log(process.env.OPENAI_API_KEY)

async function testAI() {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [{ role: "user", content: "Say hello in one sentence." }],
      temperature: 0.2,
      max_tokens: 50,
    });

    console.log("AI response:", response.choices[0].message.content);
  } catch (err) {
    console.error("Error calling OpenAI:", err);
  }
}

testAI();
