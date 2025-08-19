// api/services/ai/promptBuilder.js

/**
 * Build a PII-safe prompt for generating structured wellness insights.
 * We whitelist only the fields we want the model to see.
 */
function buildHealthInsightPrompt(userData = {}) {
  // ---- Whitelist / sanitize user data (PII-safe) ----
  const safeData = {
    // Basic profile metrics (no name/email)
    profile: {
      height_cm: toNumberOrNull(userData?.profile?.height_cm),
      weight_kg: toNumberOrNull(userData?.profile?.weight_kg),
      bmi: toNumberOrNull(userData?.profile?.bmi),
      age: toNumberOrNull(userData?.profile?.age),
      sex: userData?.profile?.sex ?? null,
    },

    // Goals (explicit for alignment)
    goals: {
      type: userData?.goals?.type ?? null,                  // e.g., "weight_loss" | "muscle_gain" | "maintenance"
      target_weight_kg: toNumberOrNull(userData?.goals?.target_weight_kg),
      target_activity_days_per_week: toNumberOrNull(userData?.goals?.target_activity_days_per_week),
      notes: safeTruncate(userData?.goals?.notes, 300),
    },

    // Dietary restrictions / preferences (used for filtering + prompting)
    dietaryRestrictions: Array.isArray(userData?.dietaryRestrictions)
      ? userData.dietaryRestrictions.slice(0, 12).map(safeString)
      : [],

    // Recent activity (coarse summary only)
    activityLog: Array.isArray(userData?.activityLog)
      ? userData.activityLog.slice(-30).map(a => ({
          date: a?.date ?? null,
          type: safeString(a?.type), // e.g., "run", "walk", "strength"
          minutes: toNumberOrNull(a?.minutes),
          intensity: safeString(a?.intensity), // "low"/"moderate"/"high"
        }))
      : [],

    // Recent weights (date + kg)
    weightHistory: Array.isArray(userData?.weightHistory)
      ? userData.weightHistory.slice(-60).map(w => ({
          date: w?.date ?? null,
          weight_kg: toNumberOrNull(w?.weight_kg),
        }))
      : [],

    // Current wellness score + components (if you compute it)
    wellnessScore: toNumberOrNull(userData?.wellnessScore),
    components: userData?.components ?? null, // optional: { weightProgress, habitConsistency }
  };

  // ---- Prompt with strict JSON output spec ----
  return `
You are a careful, factual health & wellness assistant.

TASK:
Using ONLY the provided "User Data (JSON)" below, produce EXACTLY 3 personalized, practical recommendations that clearly ALIGN with the user's current goal and RESPECT all dietary restrictions.

HARD RULES:
- DO NOT include any personal identifiers (no names, emails, addresses).
- DO NOT invent facts that are not present in the data.
- If data is missing for a kind of recommendation, acknowledge that and suggest a safe next step.
- Each recommendation must include a short "reasoning" referencing the data you used (goal, activity, weight trend, wellness score, etc.).
- Assign a "priority" to each recommendation: one "high", one "medium", and one "low".
- Output MUST be VALID JSON (no markdown, no extra text). The output MUST be a JSON array of exactly 3 objects.
- Schema for each item:
  {
    "recommendation": "string",
    "priority": "high" | "medium" | "low",
    "reasoning": "string",
    "alignsWithGoal": true | false
  }

User Data (JSON):
${JSON.stringify(safeData, null, 2)}
`;
}

// ---- helpers ----
function toNumberOrNull(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function safeString(v) {
  if (typeof v !== 'string') return null;
  return v.replace(/[\\n\\r\\t]+/g, ' ').trim().slice(0, 120);
}

function safeTruncate(v, max) {
  if (typeof v !== 'string') return null;
  return v.replace(/[\\n\\r\\t]+/g, ' ').trim().slice(0, max);
}

module.exports = { buildHealthInsightPrompt };
