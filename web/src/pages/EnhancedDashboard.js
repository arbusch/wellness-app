// web/src/pages/EnhancedDashboard.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, ReferenceLine, PieChart, Pie, Cell
} from 'recharts';
import api from '../utils/axiosInstance';

// Color palette
const COLORS = {
  primary: '#6366f1',
  secondary: '#8b5cf6',
  success: '#10b981',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#3b82f6',
  chart: ['#6366f1', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b']
};

// Metric Card Component
function MetricCard({ title, value, subtitle, trend, icon, color = 'primary' }) {
  const trendColor = trend > 0 ? 'text-green-600' : trend < 0 ? 'text-red-600' : 'text-gray-500';
  const bgColor = `bg-${color}-50`;
  const iconColor = `text-${color}-600`;
  
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-2">{value}</p>
          {subtitle && (
            <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
          )}
          {trend !== undefined && (
            <div className={`flex items-center mt-2 ${trendColor}`}>
              <span className="text-sm font-medium">
                {trend > 0 ? '↑' : trend < 0 ? '↓' : '→'} {Math.abs(trend)}%
              </span>
            </div>
          )}
        </div>
        {icon && (
          <div className={`p-3 rounded-lg ${bgColor}`}>
            <span className={`text-2xl ${iconColor}`}>{icon}</span>
          </div>
        )}
      </div>
    </div>
  );
}

// Progress Ring Component
function ProgressRing({ progress, size = 120, strokeWidth = 8, label }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;
  
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#e5e7eb"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={progress >= 75 ? COLORS.success : progress >= 50 ? COLORS.warning : COLORS.danger}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-bold">{Math.round(progress)}%</span>
        {label && <span className="text-xs text-gray-500">{label}</span>}
      </div>
    </div>
  );
}

// Milestone Component
function MilestoneTracker({ milestones }) {
  return (
    <div className="space-y-3">
      {milestones.map((milestone, idx) => (
        <div key={idx} className="flex items-center space-x-3">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
            milestone.achieved ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-400'
          }`}>
            {milestone.achieved ? '✓' : idx + 1}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <span className={`text-sm ${milestone.achieved ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
                {milestone.label}
              </span>
              <span className="text-xs text-gray-500">{milestone.target}</span>
            </div>
            {milestone.progress !== undefined && (
              <div className="mt-1 w-full bg-gray-200 rounded-full h-1.5">
                <div 
                  className={`h-1.5 rounded-full ${
                    milestone.achieved ? 'bg-green-500' : 'bg-blue-500'
                  }`}
                  style={{ width: `${Math.min(100, milestone.progress)}%` }}
                />
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

// Main Enhanced Dashboard Component
export default function EnhancedDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  
  // State for all data
  const [userData, setUserData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [weightHistory, setWeightHistory] = useState([]);
  const [activityHistory, setActivityHistory] = useState([]);
  const [wellnessHistory, setWellnessHistory] = useState([]);
  const [latestInsights, setLatestInsights] = useState([]);
  const [currentWellness, setCurrentWellness] = useState(null);
  
  // Calculated metrics
  const [bmi, setBmi] = useState(null);
  const [bmiCategory, setBmiCategory] = useState('');
  const [milestones, setMilestones] = useState([]);

  useEffect(() => {
    checkAuthAndConsent();
  }, []);

  const checkAuthAndConsent = async () => {
    try {
      const userRes = await api.get('/auth/user/me');
      
      // Check if user has given privacy consent
      if (!userRes.data.privacy_consent_given) {
        navigate('/privacy-consent');
        return;
      }

      // Check if setup is complete
      if (!userRes.data.setupComplete) {
        navigate('/setup');
        return;
      }

      setUserData(userRes.data);
      fetchAllData();
    } catch (err) {
      console.error('Auth check error:', err);
      navigate('/login');
    }
  };

  const fetchAllData = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Fetch all data in parallel
      const [
        profileRes,
        summaryRes,
        weightRes,
        activityRes,
        wellnessRes,
        wellnessCalcRes,
        insightsRes
      ] = await Promise.all([
        api.get('/health-profile').catch(() => null),
        api.get('/summary').catch(() => null),
        api.get('/weights').catch(() => ({ data: [] })),
        api.get('/activities').catch(() => ({ data: [] })),
        api.get('/wellness-scores/history?limit=30').catch(() => ({ data: [] })),
        api.get('/wellness-scores/calc').catch(() => null),
        api.get('/ai/insights?limit=3').catch(() => ({ data: { insights: [] } }))
      ]);

      setProfile(profileRes?.data);
      setSummary(summaryRes?.data);
      setWeightHistory(weightRes.data || []);
      setActivityHistory(activityRes.data || []);
      setWellnessHistory(wellnessRes.data || []);
      setCurrentWellness(wellnessCalcRes?.data);
      setLatestInsights(insightsRes.data.insights || []);

      // Calculate BMI if we have the data
      if (profileRes?.data) {
        const { height_cm, weight_kg } = profileRes.data;
        if (height_cm && weight_kg) {
          const calculatedBmi = (weight_kg / Math.pow(height_cm / 100, 2)).toFixed(1);
          setBmi(calculatedBmi);
          setBmiCategory(getBmiCategory(calculatedBmi));
        }
      }

      // Calculate milestones
      calculateMilestones(profileRes?.data, summaryRes?.data, weightRes.data);

    } catch (err) {
      console.error('Dashboard data fetch error:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('pendingEmail');
    window.location.href = '/login';
  };

  const getBmiCategory = (bmi) => {
    if (bmi < 18.5) return 'Underweight';
    if (bmi < 25) return 'Normal';
    if (bmi < 30) return 'Overweight';
    return 'Obese';
  };

  const calculateMilestones = (profile, summary, weights) => {
    if (!profile || !summary) return;

    const milestoneList = [];
    
    // Weight milestones (every 5% towards goal)
    if (profile.starting_weight_kg && profile.target_value) {
      const totalNeeded = Math.abs(profile.starting_weight_kg - profile.target_value);
      const currentWeight = weights[0]?.weight_kg || profile.weight_kg;
      const achieved = Math.abs(profile.starting_weight_kg - currentWeight);
      const progress = (achieved / totalNeeded) * 100;

      for (let i = 1; i <= 4; i++) {
        const milestone = i * 25;
        milestoneList.push({
          label: `${milestone}% Weight Goal`,
          target: `${(profile.starting_weight_kg - (totalNeeded * milestone / 100)).toFixed(1)} kg`,
          achieved: progress >= milestone,
          progress: (progress / milestone) * 100
        });
      }
    }

    // Activity milestones
    if (profile.activity_target_days) {
      const weeklyActiveDays = summary?.activity?.last7d?.daysActive || 0;
      milestoneList.push({
        label: 'Weekly Activity Goal',
        target: `${profile.activity_target_days} days/week`,
        achieved: weeklyActiveDays >= profile.activity_target_days,
        progress: (weeklyActiveDays / profile.activity_target_days) * 100
      });
    }

    setMilestones(milestoneList);
  };

  // Prepare chart data
  const prepareWeightChartData = () => {
    return weightHistory
      .slice(0, 30)
      .reverse()
      .map(entry => ({
        date: new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        weight: parseFloat(entry.weight_kg),
        goal: profile?.target_value ? parseFloat(profile.target_value) : null
      }));
  };

  const prepareWellnessChartData = () => {
    return wellnessHistory
      .slice(0, 30)
      .reverse()
      .map(entry => ({
        date: new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        score: entry.score,
        target: 80 // Target wellness score
      }));
  };

  const prepareActivityChartData = () => {
    // Group activities by day for the last 7 days
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayActivities = activityHistory.filter(a => 
        new Date(a.date).toISOString().split('T')[0] === dateStr
      );
      
      last7Days.push({
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        minutes: dayActivities.reduce((sum, a) => sum + (a.duration_min || 0), 0),
        sessions: dayActivities.length
      });
    }
    return last7Days;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your wellness dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">{error}</p>
          <button
            onClick={() => navigate('/login')}
            className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  const weightChartData = prepareWeightChartData();
  const wellnessChartData = prepareWellnessChartData();
  const activityChartData = prepareActivityChartData();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Wellness Dashboard</h1>
              <p className="text-sm text-gray-600">
                Welcome back, {userData?.email}
                {userData?.oauth_provider && (
                  <span className="ml-2 text-xs bg-gray-100 px-2 py-1 rounded">
                    via {userData.oauth_provider}
                  </span>
                )}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/insights')}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                AI Insights
              </button>
              
              {/* Profile Menu */}
              <div className="relative">
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="p-2 rounded-lg hover:bg-gray-100"
                >
                  ⚙️
                </button>
                
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border py-1 z-50">
                    <button
                      onClick={() => {
                        navigate('/profile');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50"
                    >
                      👤 Profile
                    </button>
                    <button
                      onClick={() => {
                        navigate('/privacy-settings');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50"
                    >
                      🔒 Privacy Settings
                    </button>
                    <button
                      onClick={() => {
                        navigate('/setup');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50"
                    >
                      🔧 Setup Wizard
                    </button>
                    <hr className="my-1" />
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 hover:bg-gray-50 text-red-600"
                    >
                      🚪 Logout
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Current Weight"
            value={`${summary?.weight?.currentKg || '—'} kg`}
            subtitle={`Goal: ${profile?.target_value || '—'} kg`}
            trend={summary?.weight?.changePct}
            icon="⚖️"
            color="primary"
          />
          <MetricCard
            title="Wellness Score"
            value={currentWellness?.wellnessScore || summary?.wellness?.latest?.score || '—'}
            subtitle="Out of 100"
            trend={summary?.wellness?.delta7d}
            icon="💪"
            color="secondary"
          />
          <MetricCard
            title="BMI"
            value={bmi || '—'}
            subtitle={bmiCategory}
            icon="📊"
            color="info"
          />
          <MetricCard
            title="Weekly Activity"
            value={`${summary?.activity?.last7d?.daysActive || 0} days`}
            subtitle={`${summary?.activity?.last7d?.totalMinutes || 0} total minutes`}
            icon="🏃"
            color="success"
          />
        </div>

        {/* Progress Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Goal Progress */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Goal Progress</h3>
            <div className="flex justify-center mb-4">
              <ProgressRing 
                progress={summary?.weight?.progressToGoalPct || 0} 
                label="Weight Goal"
              />
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Starting</span>
                <span className="font-medium">{profile?.starting_weight_kg || '—'} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Current</span>
                <span className="font-medium">{summary?.weight?.currentKg || '—'} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Target</span>
                <span className="font-medium">{profile?.target_value || '—'} kg</span>
              </div>
            </div>
          </div>

          {/* Milestones */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Milestones</h3>
            <MilestoneTracker milestones={milestones.slice(0, 5)} />
          </div>

          {/* Latest AI Insights */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">AI Insights</h3>
              <button
                onClick={() => navigate('/insights')}
                className="text-sm text-indigo-600 hover:text-indigo-700"
              >
                View all →
              </button>
            </div>
            <div className="space-y-3">
              {latestInsights.length > 0 ? (
                latestInsights.slice(0, 3).map((insight, idx) => (
                  <div key={idx} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-start space-x-2">
                      <span className={`text-xs px-2 py-1 rounded ${
                        insight.priority === 'high' ? 'bg-red-100 text-red-700' :
                        insight.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                        'bg-green-100 text-green-700'
                      }`}>
                        {insight.priority}
                      </span>
                      <p className="text-sm text-gray-700 flex-1">{insight.recommendation}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">No insights yet. Generate some!</p>
              )}
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Weight Progress Chart */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Weight Progress</h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={weightChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke={COLORS.primary}
                  strokeWidth={2}
                  dot={{ fill: COLORS.primary, r: 4 }}
                  name="Weight (kg)"
                />
                {profile?.target_value && (
                  <ReferenceLine
                    y={parseFloat(profile.target_value)}
                    stroke={COLORS.success}
                    strokeDasharray="5 5"
                    label="Goal"
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Wellness Score Chart */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Wellness Score Trend</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={wellnessChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke={COLORS.secondary}
                  fill={COLORS.secondary}
                  fillOpacity={0.3}
                  strokeWidth={2}
                  name="Wellness Score"
                />
                <ReferenceLine
                  y={80}
                  stroke={COLORS.success}
                  strokeDasharray="5 5"
                  label="Target"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Activity Chart */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Weekly Activity</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={activityChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="minutes"
                  fill={COLORS.info}
                  name="Minutes"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Activity Distribution */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Activity Types (30 days)</h3>
            {summary?.activity?.last30d?.byType && Object.keys(summary.activity.last30d.byType).length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={Object.entries(summary.activity.last30d.byType).map(([key, value]) => ({
                      name: key,
                      value: value
                    }))}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {Object.entries(summary.activity.last30d.byType).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS.chart[index % COLORS.chart.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[300px] text-gray-500">
                No activity data available
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              onClick={() => navigate('/activities')}
              className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 text-center"
            >
              <span className="text-2xl mb-2 block">🏃</span>
              <span className="text-sm">Log Activity</span>
            </button>
            <button
              onClick={() => navigate('/weights')}
              className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 text-center"
            >
              <span className="text-2xl mb-2 block">⚖️</span>
              <span className="text-sm">Log Weight</span>
            </button>
            <button
              onClick={() => navigate('/insights')}
              className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 text-center"
            >
              <span className="text-2xl mb-2 block">🤖</span>
              <span className="text-sm">Get AI Insights</span>
            </button>
            <button
              onClick={() => navigate('/summary')}
              className="p-4 bg-gray-50 rounded-lg hover:bg-gray-100 text-center"
            >
              <span className="text-2xl mb-2 block">📊</span>
              <span className="text-sm">View Summary</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}