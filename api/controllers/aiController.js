/* api/controllers/aiController.js */
const openai = require("../services/ai/openAIClient");
const { buildHealthInsightPrompt } = require("../services/ai/promptBuilder");
const { validateInsights } = require("../services/ai/insightValidator");
const db = require("../models");
const prepareUserData = require("../services/prepareUserData");

// Helpers
function stripMarkdownFences(text) {
if (!text) return text;
// Matches json ...  or ...
const fencePattern = /^(?:json)?\s*[\r\n]+([\s\S]*?)\s*$/i;
const match = text.match(fencePattern);
return match ? match[1].trim() : text;
}

function safeParseJSON(s) {
try {
return JSON.parse(s);
} catch {
return null;
}
}

function toIntOrNull(v) {
const n = Number(v);
return Number.isInteger(n) ? n : null;
}

// POST /api/ai/insight
// Body: { userData?: object, type: "weekly" | "daily" | "goal_change" | "general" }
async function generateAIInsight(req, res) {
try {
const type = req.body?.type || "general";
const userId = req.user?.id;
if (!userId) return res.status(401).json({ error: "Unauthorized" });

// Prefer client-supplied sanitized userData, else build server-side snapshot
let userData = req.body?.userData;
if (!userData) {
  try {
    userData = await prepareUserData(userId, db);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.warn("prepareUserData failed, proceeding with empty userData:", e?.message || e);
    userData = {};
  }
}

const prompt = buildHealthInsightPrompt(userData);

let insights = null;
let modelOutput = null;

try {
  const model = process.env.OPENAI_MODEL || "gpt-3.5-turbo";
  const completion = await openai.chat.completions.create({
    model,
    messages: [{ role: "user", content: prompt }],
    temperature: 0.2,
    max_tokens: 600,
  });

  modelOutput = (completion?.choices?.[0]?.message?.content || "").trim();
  modelOutput = stripMarkdownFences(modelOutput);

  try {
    insights = JSON.parse(modelOutput);
  } catch {
    // eslint-disable-next-line no-console
    console.warn("Failed to parse AI output as JSON. Returning raw text instead.");
    insights = [
      {
        recommendation: modelOutput,
        priority: "medium",
        reasoning: "",
        alignsWithGoal: false,
      },
    ];
  }
} catch (aiErr) {
  // eslint-disable-next-line no-console
  console.error("AI provider error:", aiErr?.response?.data || aiErr?.message || aiErr);
}

// Validate & filter (enforce 3 items, respect dietary restrictions)
if (insights) {
  const dietaryRestrictions = Array.isArray(userData?.dietaryRestrictions)
    ? userData.dietaryRestrictions
    : [];
  insights = validateInsights(insights, dietaryRestrictions);
}

// Fallback to last cached if AI failed or empty
if (!insights || !Array.isArray(insights) || insights.length === 0) {
  const cached = await db.AIInsight.findOne({
    where: { user_id: userId, type },
    order: [["generated_at", "DESC"]],
  });

  if (cached) {
    return res.status(200).json({
      insights: safeParseJSON(cached.content) || cached.content,
      fromCache: true,
      message:
        "AI service unavailable or output invalid; returning most recent cached insight.",
    });
  }

  return res.status(503).json({
    error: "AI service unavailable and no cached insights exist. Try again later.",
  });
}

// Persist current insights snapshot
await db.AIInsight.create({
  user_id: userId,
  content: JSON.stringify(insights),
  type,
  generated_at: new Date(),
});

return res.status(200).json({ insights, fromCache: false });
} catch (err) {
// eslint-disable-next-line no-console
console.error("AI error:", err);
return res.status(500).json({ error: "AI generation failed" });
}
}

// GET /api/ai/insights?type=general&limit=20
// Returns a flattened array of items with record context
async function getAIInsights(req, res) {
try {
const userId = req.user?.id;
if (!userId) return res.status(401).json({ error: "Unauthorized" });


const type = req.query?.type || undefined;
const limit = Math.min(50, Math.max(1, parseInt(req.query?.limit || "20", 10)));

const where = { user_id: userId };
if (type) where.type = type;

const records = await db.AIInsight.findAll({
  where,
  order: [["generated_at", "DESC"]],
  limit,
});

const insights = [];
for (const r of records) {
  const arr = safeParseJSON(r.content);
  if (Array.isArray(arr)) {
    arr.forEach((item, idx) => {
      insights.push({
        id: `${r.id}:${idx}`, // synthetic id for the item
        recordId: r.id,
        index: idx,
        type: r.type,
        generatedAt: r.generated_at,
        recommendation: item?.recommendation,
        priority: item?.priority,
        reasoning: item?.reasoning,
        alignsWithGoal: !!item?.alignsWithGoal,
      });
    });
  }
}

return res.status(200).json({ insights });
} catch (err) {
// eslint-disable-next-line no-console
console.error("getAIInsights error:", err);
return res.status(500).json({ error: "Failed to fetch insights" });
}
}

// POST /api/ai/insight/:recordId/feedback
// Body: { sentiment: "up"|"down", index?: number }
// If AIInsight has a metadata JSON column, we append feedback; else return ok without persistence.
async function feedbackAIInsight(req, res) {
try {
const userId = req.user?.id;
if (!userId) return res.status(401).json({ error: "Unauthorized" });

const { recordId } = req.params;
const { sentiment, index } = req.body || {};
if (!recordId) return res.status(400).json({ error: "recordId required" });
if (!["up", "down"].includes(String(sentiment))) {
  return res.status(400).json({ error: "Invalid sentiment" });
}

const AIInsight = db.AIInsight;
const hasMetadata = !!AIInsight?.rawAttributes?.metadata;

if (!hasMetadata) {
  return res.status(200).json({ ok: true, persisted: false });
}

const record = await AIInsight.findOne({
  where: { id: recordId, user_id: userId },
});
if (!record) return res.status(404).json({ error: "Insight record not found" });

const meta = record.metadata || {};
if (!Array.isArray(meta.feedbacks)) meta.feedbacks = [];
meta.feedbacks.push({
  index: toIntOrNull(index),
  sentiment,
  at: new Date().toISOString(),
});
record.metadata = meta;
await record.save();

return res.status(200).json({ ok: true, persisted: true });
} catch (err) {
// eslint-disable-next-line no-console
console.error("feedbackAIInsight error:", err);
return res.status(500).json({ error: "Failed to submit feedback" });
}
}

// POST /api/ai/insight/:recordId/dismiss
// Body: { index?: number } If provided, dismiss a single item; else dismiss the entire record.
// If AIInsight has a metadata JSON column, we track dismissals; else return ok without persistence.
async function dismissAIInsight(req, res) {
try {
const userId = req.user?.id;
if (!userId) return res.status(401).json({ error: "Unauthorized" });

const { recordId } = req.params;
const { index } = req.body || {};
if (!recordId) return res.status(400).json({ error: "recordId required" });

const AIInsight = db.AIInsight;
const hasMetadata = !!AIInsight?.rawAttributes?.metadata;

if (!hasMetadata) {
  return res.status(200).json({ ok: true, persisted: false });
}

const record = await AIInsight.findOne({
  where: { id: recordId, user_id: userId },
});
if (!record) return res.status(404).json({ error: "Insight record not found" });

const meta = record.metadata || {};
const itemIndex = toIntOrNull(index);

if (itemIndex === null || itemIndex === undefined) {
  // Dismiss entire record
  meta.dismissed = true;
} else {
  if (!Array.isArray(meta.dismissedItems)) meta.dismissedItems = [];
  if (!meta.dismissedItems.includes(itemIndex)) {
    meta.dismissedItems.push(itemIndex);
  }
}

record.metadata = meta;
await record.save();

return res.status(200).json({ ok: true, persisted: true });
} catch (err) {
// eslint-disable-next-line no-console
console.error("dismissAIInsight error:", err);
return res.status(500).json({ error: "Failed to dismiss insight" });
}
}

module.exports = {
generateAIInsight,
getAIInsights,
feedbackAIInsight,
dismissAIInsight,
};