// web/src/components/NutritionalDashboardWidget.js
import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, AlertCircle, CheckCircle } from 'lucide-react';
import api from '../utils/api';

const NutritionalDashboardWidget = () => {
  const [nutritionData, setNutritionData] = useState(null);
  const [weeklyTrend, setWeeklyTrend] = useState([]);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNutritionalData();
  }, []);

  const fetchNutritionalData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      
      // Fetch today's nutrition
      const nutritionRes = await api.get(`/api/meal-planning/nutrition/daily/${today}`);
      setNutritionData(nutritionRes.data);
      
      // Fetch weekly trend
      const weekData = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        
        try {
          const dayRes = await api.get(`/api/meal-planning/nutrition/daily/${dateStr}`);
          weekData.push({
            date: dateStr,
            day: date.toLocaleDateString('en', { weekday: 'short' }),
            calories: dayRes.data.totals?.calories || 0,
            deficit: (dayRes.data.targets?.calories || 2000) - (dayRes.data.totals?.calories || 0)
          });
        } catch {
          weekData.push({
            date: dateStr,
            day: date.toLocaleDateString('en', { weekday: 'short' }),
            calories: 0,
            deficit: 0
          });
        }
      }
      setWeeklyTrend(weekData);
      
      // Generate insights
      generateInsights(nutritionRes.data, weekData);
      
    } catch (error) {
      console.error('Error fetching nutritional data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateInsights = (todayData, weekData) => {
    const insights = {
      summary: '',
      achievements: [],
      concerns: [],
      suggestions: []
    };
    
    // Calculate weekly averages
    const weeklyCalories = weekData.reduce((sum, day) => sum + day.calories, 0) / 7;
    const weeklyDeficit = weekData.filter(d => d.deficit > 0).length;
    
    // Today's adherence
    const calorieAdherence = todayData.adherence?.calories || 0;
    const proteinAdherence = todayData.adherence?.protein || 0;
    
    // Generate summary
    if (calorieAdherence > 90 && calorieAdherence < 110) {
      insights.summary = "Great job! You're on track with your calorie goals today.";
    } else if (calorieAdherence < 90) {
      insights.summary = `You're ${100 - calorieAdherence}% below your calorie target today.`;
    } else {
      insights.summary = `You're ${calorieAdherence - 100}% above your calorie target today.`;
    }
    
    // Achievements
    if (weeklyDeficit >= 5) {
      insights.achievements.push('Maintained caloric deficit for 5+ days this week');
    }
    if (proteinAdherence >= 90) {
      insights.achievements.push('Met protein goals today');
    }
    if (weeklyCalories > 0 && Math.abs(weeklyCalories - (todayData.targets?.calories || 2000)) < 100) {
      insights.achievements.push('Consistent calorie intake throughout the week');
    }
    
    // Concerns
    if (calorieAdherence < 80) {
      insights.concerns.push('Significantly under calorie target');
    }
    if (calorieAdherence > 120) {
      insights.concerns.push('Exceeding calorie target by more than 20%');
    }
    if (proteinAdherence < 70) {
      insights.concerns.push('Protein intake below recommended levels');
    }
    
    // Suggestions
    if (calorieAdherence < 90) {
      insights.suggestions.push('Consider adding a healthy snack to meet calorie goals');
    }
    if (proteinAdherence < 90) {
      insights.suggestions.push('Add more protein-rich foods to your meals');
    }
    if (todayData.totals?.carbs > todayData.totals?.protein * 3) {
      insights.suggestions.push('Balance your macros by reducing carbs slightly');
    }
    
    setInsights(insights);
  };

  const getProgressColor = (percentage) => {
    if (percentage >= 90 && percentage <= 110) return 'bg-green-500';
    if (percentage >= 80 && percentage <= 120) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getTrendIcon = (deficit) => {
    if (deficit > 100) return <TrendingDown className="text-green-500" size={16} />;
    if (deficit < -100) return <TrendingUp className="text-red-500" size={16} />;
    return <span className="text-gray-400">→</span>;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-gray-200 rounded mb-4 w-1/3"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold mb-4">Nutrition Overview</h3>
      
      {/* Today's Progress */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-600 mb-3">Today's Progress</h4>
        <div className="space-y-3">
          {['calories', 'protein', 'carbs', 'fats'].map(nutrient => {
            const current = nutritionData?.totals?.[nutrient] || 0;
            const target = nutritionData?.targets?.[nutrient] || 1;
            const percentage = Math.round((current / target) * 100);
            
            return (
              <div key={nutrient}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="capitalize">{nutrient}</span>
                  <span>{current}/{target} {nutrient === 'calories' ? 'cal' : 'g'}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${getProgressColor(percentage)}`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Weekly Trend */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-600 mb-3">Weekly Calorie Trend</h4>
        <div className="flex justify-between items-end h-24">
          {weeklyTrend.map((day, idx) => {
            const height = Math.max((day.calories / 3000) * 100, 5);
            const isToday = idx === weeklyTrend.length - 1;
            
            return (
              <div key={idx} className="flex-1 flex flex-col items-center">
                <div className="relative w-full flex justify-center mb-1">
                  {getTrendIcon(day.deficit)}
                </div>
                <div
                  className={`w-8 transition-all rounded-t ${
                    isToday ? 'bg-blue-500' : 
                    day.deficit > 0 ? 'bg-green-400' : 'bg-gray-400'
                  }`}
                  style={{ height: `${height}px` }}
                />
                <span className="text-xs mt-1">{day.day}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Insights */}
      {insights && (
        <div className="space-y-3">
          <div className="p-3 bg-blue-50 rounded">
            <p className="text-sm font-medium text-blue-900">{insights.summary}</p>
          </div>
          
          {insights.achievements.length > 0 && (
            <div className="p-3 bg-green-50 rounded">
              <div className="flex items-start">
                <CheckCircle className="text-green-600 mr-2 flex-shrink-0" size={16} />
                <div>
                  <h5 className="text-sm font-medium text-green-900 mb-1">Achievements</h5>
                  <ul className="text-xs text-green-700 space-y-1">
                    {insights.achievements.map((achievement, idx) => (
                      <li key={idx}>• {achievement}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
          
          {insights.concerns.length > 0 && (
            <div className="p-3 bg-yellow-50 rounded">
              <div className="flex items-start">
                <AlertCircle className="text-yellow-600 mr-2 flex-shrink-0" size={16} />
                <div>
                  <h5 className="text-sm font-medium text-yellow-900 mb-1">Areas of Concern</h5>
                  <ul className="text-xs text-yellow-700 space-y-1">
                    {insights.concerns.map((concern, idx) => (
                      <li key={idx}>• {concern}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
          
          {insights.suggestions.length > 0 && (
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-2">Suggestions</h5>
              <ul className="text-xs text-gray-600 space-y-1">
                {insights.suggestions.map((suggestion, idx) => (
                  <li key={idx}>→ {suggestion}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NutritionalDashboardWidget;