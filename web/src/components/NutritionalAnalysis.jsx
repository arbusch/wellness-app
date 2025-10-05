import React, { useState, useEffect } from 'react';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6'];

export default function NutritionalAnalysis({ 
  nutritionData, 
  preferences, 
  selectedDate,
  mealPlan 
}) {
  const [aiInsights, setAiInsights] = useState(null);
  const [weeklyTrend, setWeeklyTrend] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (nutritionData) {
      fetchWeeklyTrend();
      generateAIInsights();
    }
  }, [nutritionData, selectedDate]);

  const fetchWeeklyTrend = async () => {
    try {
      // Mock weekly trend data - replace with actual API call
      const endDate = new Date(selectedDate);
      const startDate = new Date(selectedDate);
      startDate.setDate(startDate.getDate() - 6);
      
      const trend = [];
      for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
        trend.push({
          date: d.toLocaleDateString('en-US', { weekday: 'short' }),
          calories: Math.round(1800 + Math.random() * 400),
          protein: Math.round(60 + Math.random() * 40),
          carbs: Math.round(200 + Math.random() * 100),
          fats: Math.round(50 + Math.random() * 30),
          target: preferences?.calorie_target || 2000
        });
      }
      setWeeklyTrend(trend);
    } catch (err) {
      console.error('Error fetching weekly trend:', err);
    }
  };

  const generateAIInsights = async () => {
    setLoading(true);
    try {
      // Mock AI insights - replace with actual API call to your AI service
      const insights = {
        summary: `Your nutrition is ${nutritionData?.calories > preferences?.calorie_target ? 'above' : 'below'} target today.`,
        achievements: [
          'Consistent protein intake throughout the week',
          'Met fiber goals for 5 out of 7 days',
          'Improved hydration compared to last week'
        ],
        concerns: [
          nutritionData?.calories > preferences?.calorie_target * 1.2 && 'Caloric intake exceeds target by more than 20%',
          nutritionData?.protein < preferences?.protein_target * 0.8 && 'Protein intake is below 80% of target',
          nutritionData?.sugar > 50 && 'Sugar intake is higher than recommended'
        ].filter(Boolean),
        suggestions: [
          'Consider adding more vegetables to your dinner',
          'Try spacing protein intake more evenly throughout the day',
          'Include more fiber-rich foods in your breakfast'
        ],
        macroBalance: {
          protein: Math.round((nutritionData?.protein * 4 / nutritionData?.calories) * 100) || 0,
          carbs: Math.round((nutritionData?.carbs * 4 / nutritionData?.calories) * 100) || 0,
          fats: Math.round((nutritionData?.fats * 9 / nutritionData?.calories) * 100) || 0
        }
      };
      setAiInsights(insights);
    } catch (err) {
      console.error('Error generating AI insights:', err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate daily progress
  const dailyProgress = {
    calories: {
      current: nutritionData?.calories || 0,
      target: preferences?.calorie_target || 2000,
      percentage: Math.round(((nutritionData?.calories || 0) / (preferences?.calorie_target || 2000)) * 100)
    },
    protein: {
      current: nutritionData?.protein || 0,
      target: preferences?.protein_target || 100,
      percentage: Math.round(((nutritionData?.protein || 0) / (preferences?.protein_target || 100)) * 100)
    },
    carbs: {
      current: nutritionData?.carbs || 0,
      target: preferences?.carbs_target || 250,
      percentage: Math.round(((nutritionData?.carbs || 0) / (preferences?.carbs_target || 250)) * 100)
    },
    fats: {
      current: nutritionData?.fats || 0,
      target: preferences?.fats_target || 70,
      percentage: Math.round(((nutritionData?.fats || 0) / (preferences?.fats_target || 70)) * 100)
    }
  };

  // Prepare macro pie chart data
  const macroData = [
    { name: 'Protein', value: nutritionData?.protein || 0, color: '#6366f1' },
    { name: 'Carbs', value: nutritionData?.carbs || 0, color: '#8b5cf6' },
    { name: 'Fats', value: nutritionData?.fats || 0, color: '#ec4899' }
  ];

  // Calculate deficit/surplus
  const calorieDeficitSurplus = dailyProgress.calories.current - dailyProgress.calories.target;
  const deficitSurplusPercent = Math.round((calorieDeficitSurplus / dailyProgress.calories.target) * 100);

  return (
    <div className="space-y-6">
      {/* Daily Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-600">Daily Calories</h3>
          <p className="text-2xl font-bold text-indigo-600 mt-1">
            {dailyProgress.calories.current}
          </p>
          <p className="text-xs text-gray-500">of {dailyProgress.calories.target} kcal</p>
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className={`h-2 rounded-full transition-all ${
                  dailyProgress.calories.percentage > 110 ? 'bg-red-500' :
                  dailyProgress.calories.percentage > 100 ? 'bg-yellow-500' :
                  dailyProgress.calories.percentage > 90 ? 'bg-green-500' :
                  'bg-blue-500'
                }`}
                style={{ width: `${Math.min(100, dailyProgress.calories.percentage)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-600">Protein</h3>
          <p className="text-2xl font-bold text-green-600 mt-1">
            {dailyProgress.protein.current}g
          </p>
          <p className="text-xs text-gray-500">of {dailyProgress.protein.target}g</p>
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="h-2 rounded-full bg-green-500 transition-all"
                style={{ width: `${Math.min(100, dailyProgress.protein.percentage)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-600">Carbs</h3>
          <p className="text-2xl font-bold text-purple-600 mt-1">
            {dailyProgress.carbs.current}g
          </p>
          <p className="text-xs text-gray-500">of {dailyProgress.carbs.target}g</p>
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="h-2 rounded-full bg-purple-500 transition-all"
                style={{ width: `${Math.min(100, dailyProgress.carbs.percentage)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-sm font-medium text-gray-600">Fats</h3>
          <p className="text-2xl font-bold text-pink-600 mt-1">
            {dailyProgress.fats.current}g
          </p>
          <p className="text-xs text-gray-500">of {dailyProgress.fats.target}g</p>
          <div className="mt-2">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="h-2 rounded-full bg-pink-500 transition-all"
                style={{ width: `${Math.min(100, dailyProgress.fats.percentage)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Calorie Progress Bar with Deficit/Surplus Indicator */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Daily Calorie Progress</h3>
        <div className="space-y-4">
          <div className="relative">
            <div className="flex justify-between text-sm mb-2">
              <span>Progress</span>
              <span className={`font-bold ${
                calorieDeficitSurplus > 0 ? 'text-red-600' : 'text-green-600'
              }`}>
                {calorieDeficitSurplus > 0 ? '+' : ''}{calorieDeficitSurplus} kcal 
                ({deficitSurplusPercent > 0 ? '+' : ''}{deficitSurplusPercent}%)
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-6 relative">
              <div 
                className={`h-6 rounded-full transition-all flex items-center justify-end pr-2 ${
                  dailyProgress.calories.percentage > 110 ? 'bg-gradient-to-r from-red-400 to-red-600' :
                  dailyProgress.calories.percentage > 100 ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' :
                  dailyProgress.calories.percentage > 90 ? 'bg-gradient-to-r from-green-400 to-green-600' :
                  'bg-gradient-to-r from-blue-400 to-blue-600'
                }`}
                style={{ width: `${Math.min(100, dailyProgress.calories.percentage)}%` }}
              >
                <span className="text-white text-xs font-bold">
                  {dailyProgress.calories.percentage}%
                </span>
              </div>
              {/* Target line */}
              <div className="absolute top-0 bottom-0 left-[100%] w-0.5 bg-gray-800 opacity-50" 
                   style={{ left: '100%' }}>
                <span className="absolute -top-5 -left-8 text-xs text-gray-600">Target</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Macro Breakdown Pie Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Macro Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie
                data={macroData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value, percent }) => 
                  `${name}: ${value}g (${(percent * 100).toFixed(0)}%)`
                }
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {macroData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Weekly Trend Line Chart */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Weekly Calorie Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={weeklyTrend}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="calories" 
                stroke="#6366f1" 
                strokeWidth={2}
                dot={{ fill: '#6366f1' }}
                name="Actual"
              />
              <Line 
                type="monotone" 
                dataKey="target" 
                stroke="#ef4444" 
                strokeDasharray="5 5"
                strokeWidth={1}
                dot={false}
                name="Target"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* AI Insights Section */}
      {aiInsights && (
        <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <span className="mr-2">🤖</span> AI Nutritional Insights
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {/* Achievements */}
            <div className="bg-white rounded-lg p-4">
              <h4 className="font-medium text-green-700 mb-2">✅ Achievements</h4>
              <ul className="space-y-1 text-sm text-gray-700">
                {aiInsights.achievements.map((achievement, idx) => (
                  <li key={idx} className="flex items-start">
                    <span className="text-green-500 mr-1">•</span>
                    {achievement}
                  </li>
                ))}
              </ul>
            </div>

            {/* Concerns */}
            {aiInsights.concerns.length > 0 && (
              <div className="bg-white rounded-lg p-4">
                <h4 className="font-medium text-amber-700 mb-2">⚠️ Areas to Improve</h4>
                <ul className="space-y-1 text-sm text-gray-700">
                  {aiInsights.concerns.map((concern, idx) => (
                    <li key={idx} className="flex items-start">
                      <span className="text-amber-500 mr-1">•</span>
                      {concern}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Suggestions */}
            <div className="bg-white rounded-lg p-4">
              <h4 className="font-medium text-blue-700 mb-2">💡 Suggestions</h4>
              <ul className="space-y-1 text-sm text-gray-700">
                {aiInsights.suggestions.map((suggestion, idx) => (
                  <li key={idx} className="flex items-start">
                    <span className="text-blue-500 mr-1">•</span>
                    {suggestion}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Summary */}
          <div className="bg-white rounded-lg p-4">
            <p className="text-gray-700">{aiInsights.summary}</p>
          </div>
        </div>
      )}

      {/* Meal-by-Meal Breakdown */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Today's Meals</h3>
        <div className="space-y-3">
          {nutritionData?.meals?.map((meal, idx) => (
            <div key={idx} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div>
                <p className="font-medium">{meal.meal_type}</p>
                <p className="text-sm text-gray-600">{meal.title}</p>
              </div>
              <div className="flex space-x-4 text-sm">
                <span className="text-indigo-600">{meal.calories} kcal</span>
                <span className="text-green-600">{meal.protein}g P</span>
                <span className="text-purple-600">{meal.carbs}g C</span>
                <span className="text-pink-600">{meal.fats}g F</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}