const express = require("express");
const router = express.Router();
const authenticate = require("../middleware/auth");

const {
  generateAIInsight,
  getAIInsights,
  feedbackAIInsight,
  dismissAIInsight,
} = require("../../controllers/aiController");

// Generate insights
router.post("/insight", authenticate, generateAIInsight);

// List cached insights (flattened items for easy rendering)
router.get("/insights", authenticate, getAIInsights);

// Feedback: "up" or "down"
router.post("/insight/:recordId/feedback", authenticate, feedbackAIInsight);

// Dismiss: entire record or a single item via { index }
router.post("/insight/:recordId/dismiss", authenticate, dismissAIInsight);

module.exports = router;