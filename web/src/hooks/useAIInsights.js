// web/src/hooks/useAIInsights.js
import { useCallback, useEffect, useState } from "react";

export default function useAIInsights({ api, mockMode = false } = {}) {
  const [loading, setLoading] = useState(false);       // generation/loading state
  const [listLoading, setListLoading] = useState(false); // list fetch state
  const [insights, setInsights] = useState(null);
  const [error, setError] = useState(null);
  const [fromCache, setFromCache] = useState(false);

  // Fetch flattened cached insights from backend (GET /ai/insights)
  const fetchCached = useCallback(async () => {
    if (!api) return;
    setListLoading(true);
    setError(null);
    try {
      const res = await api.get("/ai/insights?limit=30");
      const items = res?.data?.insights || [];
      // This returns flattened items (recordId + index + recommendation, etc.)
      setInsights(items);
      setFromCache(false); // list retrieval is not "fromCache" in the sense of generation fallback
    } catch (e) {
      setError(e?.response?.data?.error || e?.message || "Failed to load insights");
    } finally {
      setListLoading(false);
    }
  }, [api]);

  // Generate insights via POST /ai/insight (your current page already calls this)
  const generate = useCallback(
    async ({ userData, type }) => {
      setLoading(true);
      setError(null);
      setFromCache(false);

      try {
        let result;

        if (mockMode) {
          result = {
            insights: [
              {
                recommendation: "Walk 30 minutes daily",
                priority: "high",
                reasoning: "Increases calorie burn and improves cardiovascular health",
                alignsWithGoal: true,
              },
              {
                recommendation: "Increase protein intake",
                priority: "medium",
                reasoning: "Supports muscle retention during weight loss",
                alignsWithGoal: true,
              },
              {
                recommendation: "Drink water before meals",
                priority: "low",
                reasoning: "Simple habit that supports satiety and hydration",
                alignsWithGoal: true,
              },
            ],
            fromCache: false,
          };
        } else {
          const response = await api.post("/ai/insight", { userData, type });
          result = response.data;
        }

        setInsights(result.insights);
        setFromCache(result.fromCache || false);
      } catch (err) {
        console.error("AI insights error:", err);
        setError(err.response?.data?.error || "Failed to fetch AI insights. Try again.");
      } finally {
        setLoading(false);
      }
    },
    [api, mockMode]
  );

  // Optional: feedback call (no-op persistence unless metadata column exists server-side)
  const giveFeedback = useCallback(
    async (recordId, index, sentiment) => {
      if (!api) return;
      try {
        await api.post(`/ai/insight/${recordId}/feedback`, { index, sentiment });
      } catch (e) {
        console.warn("feedback failed", e?.message);
      }
    },
    [api]
  );

  // Optional: dismiss call
  const dismiss = useCallback(
    async (recordId, index) => {
      if (!api) return;
      try {
        await api.post(`/ai/insight/${recordId}/dismiss`, { index });
        // Optimistic local update (works only for flattened list shape returned by GET /ai/insights)
        setInsights((prev) => {
          if (!Array.isArray(prev)) return prev;
          return prev.filter((i) => {
            if (typeof index === "number") {
              return !(i.recordId === recordId && i.index === index);
            }
            return i.recordId !== recordId; // dismiss entire record
          });
        });
      } catch (e) {
        console.warn("dismiss failed", e?.message);
      }
    },
    [api]
  );

  const clear = useCallback(() => {
    setInsights(null);
    setFromCache(false);
    setError(null);
  }, []);

  // Optional: auto-load cached list once (does not affect your existing page usage)
  useEffect(() => {
    // Uncomment to auto-load cached insights on mount:
    // fetchCached();
  }, [fetchCached]);

  return {
    // states
    loading,
    listLoading,
    insights,
    error,
    fromCache,
    // actions
    generate,
    fetchCached,
    giveFeedback,
    dismiss,
    clear,
  };
}