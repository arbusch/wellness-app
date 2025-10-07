const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  chat,
  getConversations,
  getConversation,
  deleteConversation,
  clearConversation
} = require('../../controllers/assistantController');

// All routes require authentication
router.use(auth);

// Main chat endpoint
router.post('/chat', chat);

// Conversation management
router.get('/conversations', getConversations);
router.get('/conversations/:id', getConversation);
router.delete('/conversations/:id', deleteConversation);
router.post('/conversations/:id/clear', clearConversation);

module.exports = router;