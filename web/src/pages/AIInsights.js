// web/src/pages/AIInsights.js
import React, { useMemo, useState } from "react";
import api from "../utils/axiosInstance";
import InsightCard from "../components/InsightCard";
import PriorityChip from "../components/PriorityChip";
import useAIInsights from "../hooks/useAIInsights";

/**
 * This page:
 * - Lets a user trigger AI insights for a given "type" (daily/weekly/goal_change/general)
 * - Sends minimal, PII-safe userData (goals, dietaryRestrictions, optional wellness score you pass in)
 * - Shows results with priority chips and expandable reasoning
 * - Supports "Mock mode" to test UI without the backend
 *
 * Backend it expects:
 * POST /ai/insight { userData, type }
 * -> { insights: [{ recommendation, priority, reasoning, alignsWithGoal }], fromCache?: boolean }
 */

const DEFAULT_USERDATA = {
  profile: { height_cm: null, weight_kg: null, bmi: null, age: null, sex: null },
  goals: {
    type: "weight_loss",
    target_weight_kg: null,
    target_activity_days_per_week: 3,
    notes: "",
  },
  dietaryRestrictions: [],
  activityLog: [],
  weightHistory: [],
  wellnessScore: null,
  components: null,
};

export default function AIInsights() {
  const [type, setType] = useState("weekly");
  const [goalType, setGoalType] = useState("weight_loss");
  const [targetActivity, setTargetActivity] = useState(3);
  const [targetWeight, setTargetWeight] = useState("");
  const [notes, setNotes] = useState("");
  const [dietaryCSV, setDietaryCSV] = useState("");
  const [mockMode, setMockMode] = useState(false);

  const userData = useMemo(() => {
    const restrictions = dietaryCSV
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const parsedTargetActivity = Number(targetActivity);
    const parsedTargetWeight = targetWeight === "" ? null : Number(targetWeight);

    return {
      ...DEFAULT_USERDATA,
      goals: {
        type: goalType,
        target_weight_kg: Number.isFinite(parsedTargetWeight) ? parsedTargetWeight : null,
        target_activity_days_per_week: Number.isFinite(parsedTargetActivity)
          ? parsedTargetActivity
          : 3,
        notes: notes || "",
      },
      dietaryRestrictions: restrictions,
    };
  }, [goalType, targetActivity, targetWeight, notes, dietaryCSV]);

  // Uses your existing hook signature (generate/clear)
  const { loading, error, insights, fromCache, generate, clear } = useAIInsights({
    api,
    mockMode,
  });

  const handleGenerate = async () => {
    await generate({ userData, type });
  };

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6">
      <header className="mb-6">
        <h1 className="text-2xl md:text-3xl font-semibold">AI Insights</h1>
        <p className="text-sm text-gray-600">
          Goal‑aligned, PII‑safe recommendations with priorities and brief reasoning.
        </p>
      </header>

      <section className="bg-white rounded-lg shadow p-4 md:p-6 mb-6">
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Insight Type</label>
            <select
              className="w-full border rounded px-3 py-2"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="goal_change">Goal Change</option>
              <option value="general">General</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Goal Type</label>
            <select
              className="w-full border rounded px-3 py-2"
              value={goalType}
              onChange={(e) => setGoalType(e.target.value)}
            >
              <option value="weight_loss">Weight Loss</option>
              <option value="muscle_gain">Muscle Gain</option>
              <option value="maintenance">Maintenance</option>
              <option value="cardio_fitness">Cardio Fitness</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Target Activity Days / Week
            </label>
            <input
              type="number"
              min="1"
              max="7"
              className="w-full border rounded px-3 py-2"
              value={targetActivity}
              onChange={(e) => setTargetActivity(e.target.value)}
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-sm font-medium mb-1">Target Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              className="w-full border rounded px-3 py-2"
              value={targetWeight}
              onChange={(e) => setTargetWeight(e.target.value)}
              placeholder="Optional"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">
              Dietary Restrictions (comma‑separated)
            </label>
            <input
              type="text"
              className="w-full border rounded px-3 py-2"
              placeholder="e.g., peanuts, gluten, lactose"
              value={dietaryCSV}
              onChange={(e) => setDietaryCSV(e.target.value)}
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-sm font-medium mb-1">Notes (optional)</label>
            <textarea
              className="w-full border rounded px-3 py-2"
              rows="2"
              placeholder="Any extra context (no PII)."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col md:flex-row gap-3 items-start md:items-center">
          <button
            onClick={handleGenerate}
            disabled={loading}
            className="inline-flex items-center justify-center px-4 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? "Generating…" : "Generate Insights"}
          </button>

          <button
            onClick={() => setMockMode((m) => !m)}
            className={`px-4 py-2 rounded border ${
              mockMode ? "border-green-600 text-green-700" : "border-gray-300 text-gray-700"
            }`}
          >
            {mockMode ? "Mock Mode: ON" : "Mock Mode: OFF"}
          </button>

          {insights && (
            <button
              onClick={clear}
              className="px-4 py-2 rounded border border-gray-300 text-gray-700"
            >
              Clear
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {fromCache && (
        <div className="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          Showing most recent cached result (AI unavailable).
        </div>
      )}

      {loading && (
        <div className="animate-pulse grid gap-3">
          <SkeletonInsight />
          <SkeletonInsight />
          <SkeletonInsight />
        </div>
      )}

      {!loading && insights && (
        <section className="grid gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-medium">Recommendations</h2>
            <div className="flex gap-2">
              <PriorityChip priority="high" />
              <PriorityChip priority="medium" />
              <PriorityChip priority="low" />
            </div>
          </div>

          {insights.map((it, idx) => (
            <InsightCard key={idx} item={it} />
          ))}
        </section>
      )}
    </div>
  );
}

function SkeletonInsight() {
  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <div className="h-4 w-24 bg-gray-200 rounded mb-3" />
      <div className="h-4 w-3/4 bg-gray-200 rounded mb-2" />
      <div className="h-4 w-2/3 bg-gray-200 rounded mb-2" />
      <div className="h-4 w-1/2 bg-gray-200 rounded" />
    </div>
  );
}