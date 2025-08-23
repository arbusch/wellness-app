// web/src/pages/EnhancedAIInsights.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/axiosInstance';

// Insight Card Component
function InsightCard({ insight, index, onFeedback, onDismiss }) {
  const [expanded, setExpanded] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState(null);

  const priorityColors = {
    high: 'border-red-200 bg-red-50',
    medium: 'border-yellow-200 bg-yellow-50',
    low: 'border-green-200 bg-green-50'
  };

  const priorityIcons = {
    high: '🔴',
    medium: '🟡',
    low: '🟢'
  };

  const handleFeedback = (sentiment) => {
    setFeedbackGiven(sentiment);
    if (onFeedback) {
      onFeedback(insight.recordId, insight.index, sentiment);
    }
  };

  return (
    <div className={`rounded-lg border-2 p-4 transition-all hover:shadow-md ${priorityColors[insight.priority] || 'border-gray-200 bg-gray-50'}`}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">{priorityIcons[insight.priority]}</span>
            <span className="text-sm font-semibold text-gray-700 uppercase">
              {insight.priority} Priority
            </span>
            {insight.alignsWithGoal && (
              <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full">
                ✓ Goal Aligned
              </span>
            )}
          </div>
          
          <p className="text-gray-800 font-medium mb-2">{insight.recommendation}</p>
          
          {expanded && insight.reasoning && (
            <div className="mt-3 p-3 bg-white bg-opacity-70 rounded">
              <p className="text-sm text-gray-600">
                <span className="font-semibold">Why this matters:</span> {insight.reasoning}
              </p>
            </div>
          )}
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          className="ml-3 text-gray-500 hover:text-gray-700"
        >
          {expanded ? '▼' : '▶'}
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => handleFeedback('up')}
            className={`px-3 py-1 rounded text-sm transition-colors ${
              feedbackGiven === 'up' 
                ? 'bg-green-600 text-white' 
                : 'bg-gray-200 hover:bg-green-100'
            }`}
            disabled={feedbackGiven !== null}
          >
            👍 Helpful
          </button>
          <button
            onClick={() => handleFeedback('down')}
            className={`px-3 py-1 rounded text-sm transition-colors ${
              feedbackGiven === 'down' 
                ? 'bg-red-600 text-white' 
                : 'bg-gray-200 hover:bg-red-100'
            }`}
            disabled={feedbackGiven !== null}
          >
            👎 Not Helpful
          </button>
        </div>
        
        {onDismiss && (
          <button
            onClick={() => onDismiss(insight.recordId, insight.index)}
            className="text-xs text-gray-500 hover:text-red-600"
          >
            Dismiss
          </button>
        )}
      </div>
    </div>
  );
}

// Main Enhanced AI Insights Page
export default function EnhancedAIInsights() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [insights, setInsights] = useState([]);
  const [historicalInsights, setHistoricalInsights] = useState([]);
  const [userData, setUserData] = useState(null);
  const [insightType, setInsightType] = useState('weekly');
  const [error, setError] = useState('');
  const [fromCache, setFromCache] = useState(false);
  const [userStats, setUserStats] = useState(null);

  useEffect(() => {
    fetchUserDataAndInsights();
  }, []);

  const fetchUserDataAndInsights = async () => {
    setLoading(true);
    try {
      // Fetch all necessary data in parallel
      const [profileRes, summaryRes, historyRes] = await Promise.all([
        api.get('/health-profile').catch(() => null),
        api.get('/summary').catch(() => null),
        api.get('/ai/insights?limit=10').catch(() => ({ data: { insights: [] } }))
      ]);

      // Build comprehensive user data for AI
      const profile = profileRes?.data;
      const summary = summaryRes?.data;
      
      if (profile && summary) {
        const compiledUserData = {
          profile: {
            height_cm: profile.height_cm,
            weight_kg: summary.weight.currentKg || profile.weight_kg,
            bmi: calculateBMI(summary.weight.currentKg || profile.weight_kg, profile.height_cm),
            age: calculateAge(profile.birthdate),
            sex: profile.gender
          },
          goals: {
            type: profile.goal_type,
            target_weight_kg: profile.target_value,
            target_activity_days_per_week: profile.activity_target_days,
            notes: `Starting from ${profile.starting_weight_kg}kg`
          },
          dietaryRestrictions: profile.dietary_restrictions || [],
          activityLog: summary.activity.last30d || [],
          weightHistory: summary.weight || {},
          wellnessScore: summary.wellness?.latest?.score,
          components: summary.wellness
        };
        
        setUserData(compiledUserData);
        
        // Set user stats for display
        setUserStats({
          currentWeight: summary.weight.currentKg,
          goalWeight: profile.target_value,
          progressPercent: summary.weight.progressToGoalPct,
          weeklyActivity: summary.activity.last7d.daysActive,
          targetActivity: profile.activity_target_days,
          wellnessScore: summary.wellness?.latest?.score || 0,
          bmi: calculateBMI(summary.weight.currentKg || profile.weight_kg, profile.height_cm)
        });
      }

      setHistoricalInsights(historyRes.data.insights || []);
    } catch (err) {
      console.error('Failed to fetch user data:', err);
      setError('Failed to load your data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const calculateBMI = (weight, height) => {
    if (!weight || !height) return null;
    return (weight / Math.pow(height / 100, 2)).toFixed(1);
  };

  const calculateAge = (birthdate) => {
    if (!birthdate) return null;
    const today = new Date();
    const birth = new Date(birthdate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const generateInsights = async () => {
    if (!userData) {
      setError('Please complete your profile first');
      return;
    }

    setGenerating(true);
    setError('');
    setFromCache(false);

    try {
      const response = await api.post('/ai/insight', {
        userData,
        type: insightType
      });

      setInsights(response.data.insights || []);
      setFromCache(response.data.fromCache || false);
      
      // Refresh historical insights
      const historyRes = await api.get('/ai/insights?limit=10');
      setHistoricalInsights(historyRes.data.insights || []);
    } catch (err) {
      console.error('Failed to generate insights:', err);
      setError(err.response?.data?.error || 'Failed to generate insights. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handleFeedback = async (recordId, index, sentiment) => {
    try {
      await api.post(`/ai/insight/${recordId}/feedback`, { index, sentiment });
    } catch (err) {
      console.error('Failed to submit feedback:', err);
    }
  };

  const handleDismiss = async (recordId, index) => {
    try {
      await api.post(`/ai/insight/${recordId}/dismiss`, { index });
      setInsights(prev => prev.filter(i => !(i.recordId === recordId && i.index === index)));
      setHistoricalInsights(prev => prev.filter(i => !(i.recordId === recordId && i.index === index)));
    } catch (err) {
      console.error('Failed to dismiss insight:', err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your personalized insights...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">AI Health Insights</h1>
              <p className="text-sm text-gray-600">Personalized recommendations based on your progress</p>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 text-indigo-600 hover:text-indigo-700"
            >
              ← Back to Dashboard
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* User Stats Summary */}
        {userStats && (
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Current Status</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <p className="text-sm text-gray-600">Progress to Goal</p>
                <p className="text-2xl font-bold text-indigo-600">{userStats.progressPercent || 0}%</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Weekly Activity</p>
                <p className="text-2xl font-bold text-green-600">
                  {userStats.weeklyActivity}/{userStats.targetActivity} days
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Wellness Score</p>
                <p className="text-2xl font-bold text-purple-600">{userStats.wellnessScore}/100</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600">Current BMI</p>
                <p className="text-2xl font-bold text-blue-600">{userStats.bmi || '—'}</p>
              </div>
            </div>
          </div>
        )}

        {/* Insight Generation Section */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-gray-900">Generate New Insights</h2>
              <p className="text-sm text-gray-600 mt-1">
                Get AI-powered recommendations tailored to your current progress and goals
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <select
                value={insightType}
                onChange={(e) => setInsightType(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="daily">Daily Focus</option>
                <option value="weekly">Weekly Plan</option>
                <option value="goal_change">Goal Adjustment</option>
                <option value="general">General Wellness</option>
              </select>
              
              <button
                onClick={generateInsights}
                disabled={generating || !userData}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {generating ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Analyzing...
                  </>
                ) : (
                  <>
                    <span>🤖</span>
                    Generate Insights
                  </>
                )}
              </button>
            </div>
          </div>

          {!userData && (
            <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                Please complete your profile setup to generate personalized insights.
              </p>
            </div>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Cache Notice */}
        {fromCache && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-amber-700">
              ℹ️ Showing cached insights (AI service temporarily unavailable)
            </p>
          </div>
        )}

        {/* Current Insights */}
        {insights.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Your Personalized Recommendations
            </h3>
            <div className="grid gap-4">
              {insights.map((insight, idx) => (
                <InsightCard
                  key={`${insight.recordId}-${insight.index}-${idx}`}
                  insight={insight}
                  index={idx}
                  onFeedback={handleFeedback}
                  onDismiss={handleDismiss}
                />
              ))}
            </div>
          </div>
        )}

        {/* Historical Insights */}
        {historicalInsights.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Previous Insights</h3>
            <div className="grid gap-3">
              {historicalInsights.slice(0, 10).map((insight, idx) => (
                <div key={`hist-${insight.id}-${idx}`} className="bg-white rounded-lg p-4 shadow-sm">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-xs px-2 py-1 rounded-full ${
                          insight.priority === 'high' ? 'bg-red-100 text-red-700' :
                          insight.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {insight.priority}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(insight.generatedAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-gray-700">{insight.recommendation}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {insights.length === 0 && historicalInsights.length === 0 && !generating && (
          <div className="text-center py-12">
            <span className="text-6xl">💡</span>
            <h3 className="mt-4 text-lg font-semibold text-gray-900">No insights yet</h3>
            <p className="mt-2 text-gray-600">
              Click "Generate Insights" to get personalized recommendations based on your progress
            </p>
          </div>
        )}
      </div>
    </div>
  );
}