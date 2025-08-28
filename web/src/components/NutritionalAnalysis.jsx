// web/src/components/NutritionalAnalysis.jsx
import React, { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import api from '../utils/axiosInstance';

export default function NutritionalAnalysis({ date, nutritionData, preferences }) {
  const [weeklyData, setWeeklyData] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (date) {
      fetchWeeklyData(date);
    }
  }, [date]);

  const fetchWeeklyData = async (selectedDate) => {
    try {
      const startDate = new Date(selectedDate);
      startDate.setDate(startDate.getDate() - startDate.getDay()); // Start of week
      
      const res = await api.get(`/api/meal-planning/nutrition/weekly/${startDate.toISOString().split('T')[0]}`);
      setWeeklyData(res.data);
    } catch (err) {
      console.error('Error fetching weekly nutrition:', err);
    }
  };

  const generateAIAnalysis = async () => {
    setLoading(true);
    try {
      const res = await api.post('/api/meal-planning/nutrition/analyze', {
        period: '7days'
      });
      setAiAnalysis(res.data.analysis);
    } catch (err) {
      console.error('Error generating AI analysis:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!nutritionData) {
    return (
      <div className="bg-white rounded-lg shadow p-6 text-center">
        <p className="text-gray-600">Select a date to view nutritional analysis</p>
      </div>
    );
  }

  const macroData = [
    { name: 'Protein', value: nutritionData.macroDistribution.protein, color: '#10b981' },
    { name: 'Carbs', value: nutritionData.macroDistribution.carbs, color: '#f59e0b' },
    { name: 'Fats', value: nutritionData.macroDistribution.fats, color: '#ef4444' }
  ];

  const targetComparison = [
    {
      name: 'Calories',
      actual: nutritionData.totals.calories,
      target: nutritionData.targets.calories,
      percentage: nutritionData.percentages.calories
    },
    {
      name: 'Protein',
      actual: nutritionData.totals.protein,
      target: nutritionData.targets.protein,
      percentage: nutritionData.percentages.protein
    },
    {
      name: 'Carbs',
      actual: nutritionData.totals.carbs,
      target: nutritionData.targets.carbs,
      percentage: nutritionData.percentages.carbs
    },
    {
      name: 'Fats',
      actual: nutritionData.totals.fats,
      target: nutritionData.targets.fats,
      percentage: nutritionData.percentages.fats
    }
  ];

  return (
    <div className="space-y-6">
      {/* Daily Summary */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold mb-4">Daily Nutritional Summary - {date}</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Macro Distribution Pie Chart */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-2">Macro Distribution</h4>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={macroData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {macroData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center space-x-4 mt-2">
              {macroData.map((entry) => (
                <div key={entry.name} className="flex items-center">
                  <div 
                    className="w-3 h-3 rounded-full mr-1"
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="text-xs text-gray-600">
                    {entry.name}: {entry.value}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Calorie Summary */}
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-2">Calorie Balance</h4>
              <div className="text-3xl font-bold text-indigo-600">
                {nutritionData.totals.calories} kcal
              </div>
              <div className="text-sm text-gray-600">
                Target: {nutritionData.targets.calories} kcal
              </div>
              <div className={`text-sm font-medium mt-1 ${
                nutritionData.deficit_surplus < 0 ? 'text-blue-600' : 'text-red-600'
              }`}>
                {nutritionData.deficit_surplus < 0 ? 'Deficit' : 'Surplus'}: {' '}
                {Math.abs(nutritionData.deficit_surplus)} kcal
              </div>
            </div>
          </div>
        </div>

        {/* Target Comparison */}
        <div className="mt-6">
          <h4 className="text-sm font-medium text-gray-700 mb-3">Target Progress</h4>
          <div className="space-y-3">
            {targetComparison.map((item) => (
              <div key={item.name}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">{item.name}</span>
                  <span className="font-medium">
                    {item.actual}{item.name === 'Calories' ? ' kcal' : 'g'} / {item.target}{item.name === 'Calories' ? ' kcal' : 'g'}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className={`h-2 rounded-full transition-all ${
                      item.percentage > 110 ? 'bg-red-500' :
                      item.percentage > 90 ? 'bg-green-500' :
                      'bg-yellow-500'
                    }`}
                    style={{ width: `${Math.min(item.percentage, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Weekly Trends */}
      {weeklyData && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold mb-4">Weekly Trends</h3>
          
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={Object.entries(weeklyData.daily_summaries).map(([date, data]) => ({
              date: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
              calories: data.calories,
              target: weeklyData.targets.calories
            }))}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="calories" fill="#6366f1" />
              <Bar dataKey="target" fill="#e5e7eb" />
            </BarChart>
          </ResponsiveContainer>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">
                {weeklyData.weekly_averages.calories}
              </div>
              <div className="text-xs text-gray-500">Avg Daily Calories</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {weeklyData.weekly_averages.protein}g
              </div>
              <div className="text-xs text-gray-500">Avg Daily Protein</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {weeklyData.weekly_averages.carbs}g
              </div>
              <div className="text-xs text-gray-500">Avg Daily Carbs</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                {weeklyData.weekly_averages.fats}g
              </div>
              <div className="text-xs text-gray-500">Avg Daily Fats</div>
            </div>
          </div>
        </div>
      )}

      {/* AI Analysis */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">AI Nutritional Insights</h3>
          <button
            onClick={generateAIAnalysis}
            disabled={loading}
            className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Analyzing...' : '🤖 Generate Analysis'}
          </button>
        </div>

        {aiAnalysis ? (
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-gray-700 mb-2">Summary</h4>
              <p className="text-gray-600">{aiAnalysis.summary}</p>
            </div>

            {aiAnalysis.achievements?.length > 0 && (
              <div>
                <h4 className="font-medium text-green-700 mb-2">✅ Achievements</h4>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  {aiAnalysis.achievements.map((achievement, i) => (
                    <li key={i}>{achievement}</li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.concerns?.length > 0 && (
              <div>
                <h4 className="font-medium text-yellow-700 mb-2">⚠️ Areas for Improvement</h4>
                <ul className="list-disc list-inside text-gray-600 space-y-1">
                  {aiAnalysis.concerns.map((concern, i) => (
                    <li key={i}>{concern}</li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.recommendations?.length > 0 && (
              <div>
                <h4 className="font-medium text-indigo-700 mb-2">💡 Recommendations</h4>
                <div className="space-y-2">
                  {aiAnalysis.recommendations.map((rec, i) => (
                    <div key={i} className="border-l-4 border-indigo-200 pl-3">
                      <div className="font-medium text-gray-700">{rec.category}</div>
                      <div className="text-sm text-gray-600">{rec.suggestion}</div>
                      <div className="text-xs text-gray-500 italic">{rec.impact}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-around pt-4 border-t">
              <div className="text-center">
                <div className="text-2xl font-bold text-indigo-600">
                  {aiAnalysis.macro_balance_score}/100
                </div>
                <div className="text-xs text-gray-500">Macro Balance</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">
                  {aiAnalysis.adherence_score}/100
                </div>
                <div className="text-xs text-gray-500">Adherence</div>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-gray-500 text-center py-8">
            Click "Generate Analysis" to get AI-powered insights about your nutrition
          </p>
        )}
      </div>
    </div>
  );
}