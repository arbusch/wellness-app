// web/src/pages/EnhancedHealthSummary.js
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/axiosInstance';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';

const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b'];

// Stat Card Component
function StatCard({ label, value, sublabel, trend, color = 'indigo' }) {
  const getColorClass = () => {
    const colors = {
      indigo: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      green: 'bg-green-100 text-green-800 border-green-200',
      purple: 'bg-purple-100 text-purple-800 border-purple-200',
      amber: 'bg-amber-100 text-amber-800 border-amber-200',
      red: 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[color] || colors.indigo;
  };

  const getTrendIcon = () => {
    if (trend === null || trend === undefined) return null;
    if (trend > 0) return <span className="text-green-600">↑ +{trend}</span>;
    if (trend < 0) return <span className="text-red-600">↓ {trend}</span>;
    return <span className="text-gray-500">→ 0</span>;
  };

  return (
    <div className={`rounded-xl border-2 p-4 ${getColorClass()}`}>
      <p className="text-sm font-medium opacity-80">{label}</p>
      <p className="text-3xl font-bold mt-1">{value || '—'}</p>
      {sublabel && <p className="text-xs mt-1 opacity-70">{sublabel}</p>}
      {trend !== null && trend !== undefined && (
        <div className="mt-2 text-sm font-medium">{getTrendIcon()}</div>
      )}
    </div>
  );
}

// Progress Bar Component
function ProgressBar({ label, current, target, unit = '' }) {
  const percentage = target ? Math.min(100, (current / target) * 100) : 0;
  
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="font-medium text-gray-700">{label}</span>
        <span className="text-gray-600">
          {current}{unit} / {target}{unit}
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3">
        <div 
          className={`h-3 rounded-full transition-all duration-500 ${
            percentage >= 100 ? 'bg-green-500' : 
            percentage >= 75 ? 'bg-blue-500' : 
            percentage >= 50 ? 'bg-yellow-500' : 
            'bg-red-500'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="text-xs text-gray-500 text-right">{percentage.toFixed(1)}% complete</p>
    </div>
  );
}

export default function EnhancedHealthSummary() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState('month');
  const [weightData, setWeightData] = useState([]);
  const [activityData, setActivityData] = useState([]);
  const [wellnessData, setWellnessData] = useState([]);

  useEffect(() => {
    fetchSummaryData();
  }, [period]);

  const fetchSummaryData = async () => {
    setLoading(true);
    try {
      const [summaryRes, weightsRes, activitiesRes, wellnessRes] = await Promise.all([
        api.get('/summary'),
        api.get('/weights'),
        api.get('/activities'),
        api.get('/wellness-scores/history?period=' + period)
      ]);

      setData(summaryRes.data);
      
      // Process weight data for chart
      const weights = weightsRes.data || [];
      setWeightData(weights.slice(0, 30).reverse().map(w => ({
        date: new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        weight: parseFloat(w.weight_kg),
        goal: summaryRes.data.profile?.goalKg
      })));

      // Process activity data
      const activities = activitiesRes.data || [];
      const activityByDay = {};
      activities.slice(0, 30).forEach(a => {
        const date = new Date(a.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        if (!activityByDay[date]) activityByDay[date] = 0;
        activityByDay[date] += a.duration_min || 0;
      });
      
      setActivityData(Object.entries(activityByDay).map(([date, minutes]) => ({
        date,
        minutes
      })).reverse());

      // Process wellness scores
      const wellness = wellnessRes.data || [];
      setWellnessData(wellness.slice(0, 30).reverse().map(w => ({
        date: new Date(w.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        score: w.score
      })));

    } catch (err) {
      console.error('Failed to fetch summary:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your health summary...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Failed to load summary data</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const { profile, weight, activity, wellness } = data;

  // Calculate additional metrics
  const daysToGoal = weight.goalKg && weight.currentKg ? 
    Math.abs(Math.round((weight.goalKg - weight.currentKg) / 0.5) * 7) : null; // Assuming 0.5kg/week loss

  const weeklyAverageActivity = activity.last7d.totalMinutes ? 
    Math.round(activity.last7d.totalMinutes / 7) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Health Summary</h1>
              <p className="text-sm text-gray-600">Comprehensive overview of your wellness journey</p>
            </div>
            <div className="flex items-center gap-3">
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
                <option value="year">Last Year</option>
              </select>
              <button
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 text-indigo-600 hover:text-indigo-700"
              >
                ← Dashboard
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <StatCard
            label="Current Weight"
            value={`${weight.currentKg || '—'} kg`}
            sublabel={`Goal: ${weight.goalKg || '—'} kg`}
            trend={weight.changePct}
            color="indigo"
          />
          <StatCard
            label="Total Change"
            value={`${weight.changeKg || 0} kg`}
            sublabel={weight.trend}
            color={weight.changeKg < 0 ? 'green' : 'amber'}
          />
          <StatCard
            label="Progress"
            value={`${weight.progressToGoalPct || 0}%`}
            sublabel={daysToGoal ? `~${daysToGoal} days to goal` : 'Keep going!'}
            color="purple"
          />
          <StatCard
            label="Wellness Score"
            value={wellness.latest?.score || '—'}
            sublabel="Out of 100"
            trend={wellness.delta7d}
            color="green"
          />
          <StatCard
            label="Active Days"
            value={`${activity.last7d.daysActive}/${profile.activityTargetDays || 7}`}
            sublabel="This week"
            color={activity.last7d.daysActive >= (profile.activityTargetDays || 3) ? 'green' : 'red'}
          />
        </div>

        {/* Progress Tracking Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Goal Progress</h3>
            <div className="space-y-4">
              <ProgressBar
                label="Weight Goal"
                current={Math.abs(weight.startKg - weight.currentKg)}
                target={Math.abs(weight.startKg - weight.goalKg)}
                unit="kg"
              />
              <ProgressBar
                label="Weekly Activity"
                current={activity.last7d.daysActive}
                target={profile.activityTargetDays || 7}
                unit=" days"
              />
              <ProgressBar
                label="Wellness Score"
                current={wellness.latest?.score || 0}
                target={80}
                unit=""
              />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Activity Breakdown</h3>
            {activity.last30d.byType && Object.keys(activity.last30d.byType).length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={Object.entries(activity.last30d.byType).map(([key, value]) => ({
                      name: key.charAt(0).toUpperCase() + key.slice(1),
                      value: value
                    }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {Object.entries(activity.last30d.byType).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[200px] text-gray-500">
                No activity data available
              </div>
            )}
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Weight Trend */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Weight Trend</h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={weightData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke="#6366f1"
                  strokeWidth={2}
                  dot={{ fill: '#6366f1', r: 3 }}
                />
                {weight.goalKg && (
                  <Line
                    type="monotone"
                    dataKey="goal"
                    stroke="#10b981"
                    strokeDasharray="5 5"
                    strokeWidth={1}
                    dot={false}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Activity Trend */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Activity Minutes</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={activityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="minutes" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Wellness Score Trend */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Wellness Score Evolution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={wellnessData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="score"
                stroke="#14b8a6"
                fill="#14b8a6"
                fillOpacity={0.3}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h4 className="font-semibold text-gray-900 mb-3">Weight Summary</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">30-day change</span>
                <span className="font-medium">{weight.last30dDeltaKg || 0} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Total entries</span>
                <span className="font-medium">{weight.historyCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Trend</span>
                <span className={`font-medium ${
                  weight.trend === 'down' ? 'text-green-600' : 
                  weight.trend === 'up' ? 'text-red-600' : 
                  'text-gray-600'
                }`}>
                  {weight.trend}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h4 className="font-semibold text-gray-900 mb-3">Activity Summary</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Last 7 days</span>
                <span className="font-medium">{activity.last7d.totalMinutes} min</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Last 30 days</span>
                <span className="font-medium">{activity.last30d.totalMinutes} min</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Daily average</span>
                <span className="font-medium">{weeklyAverageActivity} min</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm p-6">
            <h4 className="font-semibold text-gray-900 mb-3">Wellness Summary</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Current score</span>
                <span className="font-medium">{wellness.latest?.score || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">7-day average</span>
                <span className="font-medium">{wellness.averageLast7d || '—'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">30-day average</span>
                <span className="font-medium">{wellness.averageLast30d || '—'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}