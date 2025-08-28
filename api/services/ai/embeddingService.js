// api/services/ai/embeddingService.js
const openAIClient = require('./openAIclient');

/**
 * Embedding Service for Vector Search
 */

async function generateEmbedding(text) {
  try {
    const response = await openAIClient.embeddings.create({
      model: "text-embedding-ada-002",
      input: text,
    });
    
    return response.data[0].embedding;
  } catch (error) {
    console.error('Error generating embedding:', error);
    return null;
  }
}

module.exports = {
  generateEmbedding
};