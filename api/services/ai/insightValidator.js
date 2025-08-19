// api/services/ai/insightValidator.js

/**
 * Validate and lightly filter model insights.
 * - Ensures JSON shape and allowed priorities
 * - Filters out recommendations that violate dietary restrictions
 * - Enforces exactly 3 items if possible (pads or trims as needed)
 */

const ALLOWED_PRIORITIES = ['high', 'medium', 'low'];

function coerceArray(maybeArray) {
  return Array.isArray(maybeArray) ? maybeArray : [];
}

function sanitizeItem(item) {
  if (!item || typeof item !== 'object') return null;

  const recommendation = typeof item.recommendation === 'string'
    ? item.recommendation.trim()
    : null;

  const priority = typeof item.priority === 'string'
    ? item.priority.toLowerCase().trim()
    : null;

  const reasoning = typeof item.reasoning === 'string'
    ? item.reasoning.trim()
    : null;

  const alignsWithGoal = typeof item.alignsWithGoal === 'boolean'
    ? item.alignsWithGoal
    : false;

  if (!recommendation || !ALLOWED_PRIORITIES.includes(priority) || !reasoning) {
    return null;
  }

  return { recommendation, priority, reasoning, alignsWithGoal };
}

function violatesDiet(recoText, restrictions = []) {
  if (!recoText) return false;
  const text = recoText.toLowerCase();
  return restrictions.some(r => typeof r === 'string' && text.includes(r.toLowerCase()));
}

function validateInsights(raw, dietaryRestrictions = []) {
  const arr = coerceArray(raw).map(sanitizeItem).filter(Boolean);

  const filtered = arr.filter(item => !violatesDiet(item.recommendation, dietaryRestrictions));

  // If duplicates of priority appear, keep first occurrences; try to maintain one of each
  const byPriority = new Map();
  for (const item of filtered) {
    if (!byPriority.has(item.priority)) byPriority.set(item.priority, item);
  }

  // Prefer one high/medium/low. If missing, backfill from remaining items.
  const canonical = [];
  if (byPriority.has('high')) canonical.push(byPriority.get('high'));
  if (byPriority.has('medium')) canonical.push(byPriority.get('medium'));
  if (byPriority.has('low')) canonical.push(byPriority.get('low'));

  // Backfill from filtered list (without creating priority duplicates if possible)
  for (const item of filtered) {
    if (canonical.length >= 3) break;
    if (!canonical.find(x => x.priority === item.priority)) {
      canonical.push(item);
    }
  }

  // Still less than 3? Pad with low-priority generic safety notes
  while (canonical.length < 3) {
    canonical.push({
      recommendation: "Log your meals and activity for a week to improve personalization.",
      priority: "low",
      reasoning: "Insufficient data detected; logging provides context for more precise guidance.",
      alignsWithGoal: true
    });
  }

  // Ensure exactly 3
  return canonical.slice(0, 3);
}

module.exports = { validateInsights, ALLOWED_PRIORITIES };
