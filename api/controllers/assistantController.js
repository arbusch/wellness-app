const db = require('../models');
const OpenAI = require('openai');
const { FUNCTION_DEFINITIONS, executeFunction } = require('../services/ai/assistantFunctions');
const { getSystemPrompt } = require('../services/ai/assistantPrompt');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Model configuration
const MODEL = 'gpt-3.5-turbo';
const TEMPERATURE = 0.1; // Very low to minimize hallucinations
const MAX_TOKENS = 800;  // Reasonable response length
const MAX_HISTORY = 10;  // Keep last 10 messages for context

/**
 * POST /api/assistant/chat
 * Main chat endpoint with function calling support
 */
async function chat(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { message, conversation_id, mode = 'concise' } = req.body;

    // Validate input
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required and must be a string' });
    }

    if (message.trim().length === 0) {
      return res.status(400).json({ error: 'Message cannot be empty' });
    }

    if (message.length > 2000) {
      return res.status(400).json({ error: 'Message is too long (max 2000 characters)' });
    }

    // Get user's name for personalization
    const user = await db.User.findByPk(userId, { attributes: ['email'] });
    const userName = user?.email?.split('@')[0] || 'User';

    // Get or create conversation
    let conversation;
    if (conversation_id) {
      conversation = await db.Conversation.findOne({
        where: { id: conversation_id, user_id: userId }
      });
      if (!conversation) {
        return res.status(404).json({ error: 'Conversation not found' });
      }
    } else {
      conversation = await db.Conversation.create({
        user_id: userId,
        messages: [],
        metadata: { mode }
      });
    }

    // Build conversation history with context management
    const messages = [
      { role: 'system', content: getSystemPrompt(userName) }
    ];

    // Add conversation history (limit to last N messages to manage tokens)
    const history = conversation.messages || [];
    const recentHistory = history.slice(-MAX_HISTORY);
    messages.push(...recentHistory);

    // Add current user message
    const userMessage = { role: 'user', content: message };
    messages.push(userMessage);

    // Initial OpenAI call
    let completion = await openai.chat.completions.create({
      model: MODEL,
      messages: messages,
      temperature: TEMPERATURE,
      max_tokens: MAX_TOKENS,
      functions: FUNCTION_DEFINITIONS,
      function_call: 'auto'
    });

    let responseMessage = completion.choices[0].message;
    let functionCallResults = [];

    // Handle function calling loop
    let maxIterations = 5; // Prevent infinite loops
    let iterations = 0;
    
    while (responseMessage.function_call && iterations < maxIterations) {
      iterations++;
      
      const functionName = responseMessage.function_call.name;
      const functionArgs = JSON.parse(responseMessage.function_call.arguments);

      console.log(`Executing function: ${functionName}`, functionArgs);

      // Execute the function
      const result = await executeFunction(functionName, userId, functionArgs);

      // Store function result for debugging
      functionCallResults.push({
        function: functionName,
        arguments: functionArgs,
        result: result
      });

      // Add function result to messages
      messages.push(responseMessage);
      messages.push({
        role: 'function',
        name: functionName,
        content: JSON.stringify(result)
      });

      // Get next completion
      completion = await openai.chat.completions.create({
        model: MODEL,
        messages: messages,
        temperature: TEMPERATURE,
        max_tokens: MAX_TOKENS,
        functions: FUNCTION_DEFINITIONS,
        function_call: 'auto'
      });

      responseMessage = completion.choices[0].message;
    }

    // Extract final assistant response
    const assistantMessage = {
      role: 'assistant',
      content: responseMessage.content
    };

    // VALIDATION: Detect potential hallucinations
    if (functionCallResults.length === 0 && assistantMessage.content) {
      const content = assistantMessage.content.toLowerCase();
      const hasFoodMentions = ['breakfast', 'lunch', 'dinner', 'snack', 'meal'].some(word => content.includes(word));
      const hasNutritionInfo = /\d+\s*(cal|calories|protein|carbs|fat)/i.test(assistantMessage.content);
      
      if (hasFoodMentions && hasNutritionInfo) {
        console.warn('⚠️ Potential hallucination detected: Meal/nutrition info provided without function call');
        // Log for monitoring, but still return response (could be general advice)
      }
    }

    // Update conversation history
    const updatedMessages = [
      ...recentHistory,
      userMessage,
      assistantMessage
    ];

    conversation.messages = updatedMessages;
    conversation.metadata = {
      ...conversation.metadata,
      mode,
      last_function_calls: functionCallResults,
      updated_at: new Date()
    };
    await conversation.save();

    // Return response
    return res.json({
      conversation_id: conversation.id,
      message: assistantMessage.content,
      function_calls: functionCallResults.length > 0 ? functionCallResults : undefined,
      tokens_used: completion.usage?.total_tokens
    });

  } catch (error) {
    console.error('Chat error:', error);
    
    // Handle specific OpenAI errors
    if (error.code === 'insufficient_quota') {
      return res.status(503).json({ 
        error: 'AI service temporarily unavailable. Please try again later.' 
      });
    }
    
    if (error.status === 429) {
      return res.status(429).json({ 
        error: 'Too many requests. Please wait a moment and try again.' 
      });
    }

    return res.status(500).json({ 
      error: 'Failed to process chat message. Please try again.' 
    });
  }
}

/**
 * GET /api/assistant/conversations
 * Get user's conversation history
 */
async function getConversations(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { limit = 10, offset = 0 } = req.query;

    const conversations = await db.Conversation.findAll({
      where: { user_id: userId },
      order: [['updated_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
      attributes: ['id', 'created_at', 'updated_at', 'metadata']
    });

    return res.json({
      conversations: conversations.map(c => ({
        id: c.id,
        created_at: c.created_at,
        updated_at: c.updated_at,
        mode: c.metadata?.mode || 'concise',
        message_count: c.messages?.length || 0
      }))
    });

  } catch (error) {
    console.error('Get conversations error:', error);
    return res.status(500).json({ error: 'Failed to fetch conversations' });
  }
}

/**
 * GET /api/assistant/conversations/:id
 * Get specific conversation with full history
 */
async function getConversation(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const conversation = await db.Conversation.findOne({
      where: { id, user_id: userId }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    return res.json({
      id: conversation.id,
      messages: conversation.messages,
      created_at: conversation.created_at,
      updated_at: conversation.updated_at,
      metadata: conversation.metadata
    });

  } catch (error) {
    console.error('Get conversation error:', error);
    return res.status(500).json({ error: 'Failed to fetch conversation' });
  }
}

/**
 * DELETE /api/assistant/conversations/:id
 * Delete a conversation
 */
async function deleteConversation(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const conversation = await db.Conversation.findOne({
      where: { id, user_id: userId }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    await conversation.destroy();

    return res.json({ message: 'Conversation deleted successfully' });

  } catch (error) {
    console.error('Delete conversation error:', error);
    return res.status(500).json({ error: 'Failed to delete conversation' });
  }
}

/**
 * POST /api/assistant/conversations/:id/clear
 * Clear conversation history but keep the conversation
 */
async function clearConversation(req, res) {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    const conversation = await db.Conversation.findOne({
      where: { id, user_id: userId }
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    conversation.messages = [];
    conversation.metadata = { cleared_at: new Date() };
    await conversation.save();

    return res.json({ message: 'Conversation cleared successfully' });

  } catch (error) {
    console.error('Clear conversation error:', error);
    return res.status(500).json({ error: 'Failed to clear conversation' });
  }
}

module.exports = {
  chat,
  getConversations,
  getConversation,
  deleteConversation,
  clearConversation
};