// ~/wellness-app/client/src/pages/EnhancedDashboard.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import NutritionalDashboardWidget from '../components/NutritionalDashboardWidget';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  BarChart,
  Bar
} from 'recharts';

// Create axios instance with proper base URL - PORT 4000!
const api = axios.create({
  baseURL: process.env.APP_BASE_URL || 'http://localhost:4000',  // FIXED: Port 4000
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
api.interceptors.request.use(
  config => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => Promise.reject(error)
);

// Handle response errors
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

const COLORS = {
  primary: '#3B82F6',
  secondary: '#10B981',
  tertiary: '#F59E0B',
  danger: '#EF4444',
  info: '#6366F1',
  muted: '#9CA3AF'
};

const MetricCard = ({ title, value, subtitle, trend, icon, color = 'primary' }) => {
  const colorMap = {
    primary: 'bg-blue-50 text-blue-600',
    secondary: 'bg-green-50 text-green-600',
    info: 'bg-purple-50 text-purple-600',
    warning: 'bg-yellow-50 text-yellow-600',
    danger: 'bg-red-50 text-red-600'
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
          {trend !== undefined && trend !== null && (
            <div className={`text-sm mt-2 ${trend >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${colorMap[color]}`}>
          <span className="text-2xl">{icon}</span>
        </div>
      </div>
    </div>
  );
};

const QuickActionCard = ({ title, icon, onClick, color = 'blue' }) => {
  const colorMap = {
    blue: 'hover:bg-blue-50 hover:border-blue-500',
    green: 'hover:bg-green-50 hover:border-green-500',
    purple: 'hover:bg-purple-50 hover:border-purple-500',
    yellow: 'hover:bg-yellow-50 hover:border-yellow-500'
  };

  return (
    <button
      onClick={onClick}
      className={`p-4 bg-white rounded-lg shadow hover:shadow-md transition-all border-2 border-transparent ${colorMap[color]} text-center`}
    >
      <span className="text-2xl">{icon}</span>
      <p className="mt-2 text-sm font-medium text-gray-900">{title}</p>
    </button>
  );
};

const InsightCard = ({ insight }) => {
  const typeIcons = {
    'nutrition': '🥗',
    'activity': '🏃',
    'wellness': '💪',
    'progress': '📈',
    'recommendation': '💡'
  };

  return (
    <div className="border-l-4 border-blue-600 pl-4 py-2">
      <div className="flex items-start">
        <span className="text-xl mr-2">{typeIcons[insight.type] || '📝'}</span>
        <div className="flex-1">
          <h3 className="font-medium text-gray-900">{insight.title || insight.type}</h3>
          <p className="text-sm text-gray-600 mt-1">{insight.content}</p>
          <p className="text-xs text-gray-400 mt-1">
            {new Date(insight.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>
    </div>
  );
};

const EnhancedDashboard = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userData, setUserData] = useState(null);
  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [weightHistory, setWeightHistory] = useState([]);
  const [activityHistory, setActivityHistory] = useState([]);
  const [wellnessHistory, setWellnessHistory] = useState([]);
  const [currentWellness, setCurrentWellness] = useState(null);
  const [latestInsights, setLatestInsights] = useState([]);
  const [bmi, setBmi] = useState(null);
  const [bmiCategory, setBmiCategory] = useState('');
  const [milestones, setMilestones] = useState([]);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState('30d');
  const [nutritionData, setNutritionData] = useState(null);

  useEffect(() => {
    checkAuthAndFetchData();
  }, []);

  useEffect(() => {
    // Handle OAuth token from URL if present
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    if (token) {
      localStorage.setItem('token', token);
      // Clean URL
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const checkAuthAndFetchData = async () => {
    try {
      // Check auth and setup status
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
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    
    try {
      // Fetch all data in parallel with correct API routes
      const requests = [
        api.get('/health-profile'),
        api.get('/summary'),
        api.get('/weights'),
        api.get('/activities'),
        api.get('/wellness-scores/history?limit=30').catch(() => ({ data: [] })),
        api.get('/wellness-scores/calc').catch(() => null),
        api.get('/ai/insights?limit=3').catch(() => ({ data: { insights: [] } })),
        api.get(`/meal-planning/nutrition/daily/${today}`).catch(() => ({ data: null }))
      ];

      const [profileRes, summaryRes, weightsRes, activitiesRes, wellnessRes, insightsRes, nutritionRes] = 
        await Promise.all(requests.map(req => req.catch(err => {
          console.error('Request failed:', err);
          return { data: null };
        })));

      if (profileRes.data) setProfile(profileRes.data);
      if (summaryRes.data) setSummary(summaryRes.data);
      if (weightsRes.data) setWeightHistory(weightsRes.data);
      if (activitiesRes.data) setActivityHistory(activitiesRes.data);
      if (wellnessRes.data) setWellnessHistory(wellnessRes.data);
      if (insightsRes.data) setLatestInsights(Array.isArray(insightsRes.data) ? insightsRes.data : []);
      if (nutritionRes.data) setNutritionData(nutritionRes.data);

      // Calculate BMI
      if (profileRes.data) {
        calculateBMI(profileRes.data, weightsRes.data);
      }

      // Calculate milestones
      if (profileRes.data && summaryRes.data) {
        calculateMilestones(profileRes.data, summaryRes.data);
      }

      // Get current wellness score
      if (wellnessRes.data && wellnessRes.data.length > 0) {
        setCurrentWellness(wellnessRes.data[0]);
      }

    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const calculateBMI = (profileData, weightData) => {
    if (!profileData.height_cm) return;

    // Use most recent weight or profile weight
    const currentWeight = weightData && weightData.length > 0 
      ? weightData[0].weight_kg 
      : profileData.weight_kg;

    if (!currentWeight) return;

    const heightM = profileData.height_cm / 100;
    const calculatedBmi = (currentWeight / (heightM * heightM)).toFixed(1);
    setBmi(calculatedBmi);
    
    // Determine BMI category
    if (calculatedBmi < 18.5) setBmiCategory('Underweight');
    else if (calculatedBmi < 25) setBmiCategory('Normal');
    else if (calculatedBmi < 30) setBmiCategory('Overweight');
    else setBmiCategory('Obese');
  };

  const calculateMilestones = (profileData, summaryData) => {
    const milestonesData = [];
    
    if (profileData && summaryData) {
      // Weight goal milestone
      if (profileData.target_value && summaryData.weight?.currentKg) {
        const startWeight = profileData.starting_weight_kg || profileData.weight_kg;
        const currentWeight = summaryData.weight.currentKg;
        const targetWeight = profileData.target_value;
        
        const totalChange = Math.abs(startWeight - targetWeight);
        const currentChange = Math.abs(startWeight - currentWeight);
        const progress = totalChange > 0 ? (currentChange / totalChange) * 100 : 0;
        
        milestonesData.push({
          label: 'Weight Goal',
          target: `${targetWeight} kg`,
          progress: Math.min(100, Math.round(progress)),
          achieved: Math.abs(currentWeight - targetWeight) < 0.5
        });
      }

      // Activity streak milestone
      if (summaryData.activity?.streak) {
        milestonesData.push({
          label: '7-Day Activity Streak',
          target: '7 days',
          progress: Math.min(100, (summaryData.activity.streak / 7) * 100),
          achieved: summaryData.activity.streak >= 7
        });
      }

      // Wellness score milestone
      if (summaryData.wellness?.latest?.score) {
        milestonesData.push({
          label: 'Wellness Score',
          target: '80+',
          progress: summaryData.wellness.latest.score,
          achieved: summaryData.wellness.latest.score >= 80
        });
      }

      // Consistency milestone
      if (summaryData.activity?.last7d?.daysActive !== undefined) {
        const consistency = (summaryData.activity.last7d.daysActive / 7) * 100;
        milestonesData.push({
          label: 'Weekly Consistency',
          target: 'Active 5+ days',
          progress: Math.round(consistency),
          achieved: summaryData.activity.last7d.daysActive >= 5
        });
      }
    }
    
    setMilestones(milestonesData);
  };

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout');
      localStorage.removeItem('token');
      navigate('/login');
    } catch (err) {
      console.error('Logout error:', err);
      localStorage.removeItem('token');
      navigate('/login');
    }
  };

  const prepareWeightChartData = () => {
    const dataPoints = selectedTimeRange === '7d' ? 7 : selectedTimeRange === '30d' ? 30 : 90;
    return weightHistory
      .slice(0, dataPoints)
      .reverse()
      .map(entry => ({
        date: new Date(entry.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        weight: parseFloat(entry.weight_kg),
        target: profile?.target_value ? parseFloat(profile.target_value) : null
      }));
  };

  const prepareActivityChartData = () => {
    return activityHistory
      .slice(0, 7)
      .reverse()
      .map(entry => ({
        date: new Date(entry.date).toLocaleDateString('en-US', { weekday: 'short' }),
        minutes: entry.duration_minutes,
        calories: entry.calories_burned || 0
      }));
  };

  const prepareWellnessRadarData = () => {
    const latest = currentWellness || wellnessHistory[0];
    if (!latest) return [];
    
    return [
      { metric: 'Activity', value: latest.activity_score || 0, fullMark: 100 },
      { metric: 'Nutrition', value: latest.nutrition_score || 0, fullMark: 100 },
      { metric: 'Sleep', value: latest.sleep_score || 0, fullMark: 100 },
      { metric: 'Progress', value: latest.weight_progress_score || 0, fullMark: 100 },
      { metric: 'Overall', value: latest.wellnessScore || 0, fullMark: 100 }
    ];
  };

  const prepareNutritionPieData = () => {
    if (!nutritionData?.nutritional_summary) return [];
    
    const { protein, carbs, fats } = nutritionData.nutritional_summary;
    return [
      { name: 'Protein', value: protein || 0, color: COLORS.primary },
      { name: 'Carbs', value: carbs || 0, color: COLORS.secondary },
      { name: 'Fats', value: fats || 0, color: COLORS.tertiary }
    ];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your wellness data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={fetchAllData}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">
                🏃‍♂️ Wellness Tracker
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/meal-planning')}
                className="text-gray-700 hover:text-gray-900 font-medium"
              >
                🍽️ Meals
              </button>
              <button
                onClick={() => navigate('/activities')}
                className="text-gray-700 hover:text-gray-900 font-medium"
              >
                💪 Activity
              </button>
              <button
                onClick={() => navigate('/insights')}
                className="text-gray-700 hover:text-gray-900 font-medium"
              >
                🧠 Insights
              </button>
              <button
                onClick={() => navigate('/export')}
                className="text-gray-700 hover:text-gray-900 font-medium"
              >
                📊 Export
              </button>
              
              <div className="relative">
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="flex items-center space-x-2 text-gray-700 hover:text-gray-900"
                >
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                    {userData?.email?.charAt(0).toUpperCase()}
                  </div>
                </button>
                
                {showProfileMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50">
                    <div className="px-4 py-2 text-sm text-gray-700 border-b">
                      {userData?.email}
                    </div>
                    <button
                      onClick={() => {
                        navigate('/profile');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      👤 Profile
                    </button>
                    <button
                      onClick={() => {
                        navigate('/settings');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      ⚙️ Settings
                    </button>
                    <button
                      onClick={() => {
                        navigate('/privacy');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      🔒 Privacy Settings
                    </button>
                    <button
                      onClick={() => {
                        navigate('/setup');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      🔧 Setup Wizard
                    </button>
                    <hr className="my-1" />
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-100"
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

        <div className="grid grid-cols-1 gap-6 mb-8">
          <NutritionalDashboardWidget />
        </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Message */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900">
            Welcome back, {userData?.email?.split('@')[0]}!
          </h2>
          <p className="text-gray-600 mt-2">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>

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
            subtitle={`${summary?.activity?.last7d?.totalMinutes || 0} min total`}
            icon="🏃"
            color="warning"
          />
        </div>

        {/* Time Range Selector */}
        <div className="flex justify-end mb-4">
          <div className="bg-white rounded-lg shadow px-2 py-1">
            <button
              onClick={() => setSelectedTimeRange('7d')}
              className={`px-3 py-1 rounded ${selectedTimeRange === '7d' ? 'bg-blue-600 text-white' : 'text-gray-700'}`}
            >
              7 Days
            </button>
            <button
              onClick={() => setSelectedTimeRange('30d')}
              className={`px-3 py-1 rounded ${selectedTimeRange === '30d' ? 'bg-blue-600 text-white' : 'text-gray-700'}`}
            >
              30 Days
            </button>
            <button
              onClick={() => setSelectedTimeRange('90d')}
              className={`px-3 py-1 rounded ${selectedTimeRange === '90d' ? 'bg-blue-600 text-white' : 'text-gray-700'}`}
            >
              90 Days
            </button>
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Weight Progress Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Weight Progress</h2>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={prepareWeightChartData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis domain={['dataMin - 2', 'dataMax + 2']} />
                <Tooltip />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="weight" 
                  stroke={COLORS.primary} 
                  strokeWidth={2}
                  name="Weight (kg)"
                />
                {profile?.target_value && (
                  <Line 
                    type="monotone" 
                    dataKey="target" 
                    stroke={COLORS.danger} 
                    strokeDasharray="5 5"
                    name="Target"
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Activity Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Weekly Activity</h2>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={prepareActivityChartData()}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis yAxisId="left" />
                <YAxis yAxisId="right" orientation="right" />
                <Tooltip />
                <Legend />
                <Bar 
                  yAxisId="left"
                  dataKey="minutes" 
                  fill={COLORS.secondary}
                  name="Minutes"
                />
                <Bar 
                  yAxisId="right"
                  dataKey="calories" 
                  fill={COLORS.tertiary}
                  name="Calories"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Wellness and Nutrition Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Wellness Radar Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Wellness Components</h2>
            <ResponsiveContainer width="100%" height={250}>
              <RadarChart data={prepareWellnessRadarData()}>
                <PolarGrid />
                <PolarAngleAxis dataKey="metric" />
                <PolarRadiusAxis domain={[0, 100]} />
                <Radar 
                  name="Score" 
                  dataKey="value" 
                  stroke={COLORS.info} 
                  fill={COLORS.info} 
                  fillOpacity={0.6} 
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          {/* Nutrition Breakdown */}
          {nutritionData && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Today's Nutrition</h2>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={prepareNutritionPieData()}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={entry => `${entry.name}: ${entry.value}g`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {prepareNutritionPieData().map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="mt-4 text-center">
                <p className="text-sm text-gray-600">
                  Total Calories: {nutritionData.nutritional_summary?.calories || 0}
                </p>
              </div>
            </div>
          )}

          {/* Milestones */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Milestones</h2>
            <div className="space-y-4">
              {milestones.map((milestone, index) => (
                <div key={index}>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-medium text-gray-700">{milestone.label}</span>
                    <span className="text-sm text-gray-500">{milestone.target}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2.5">
                    <div 
                      className={`h-2.5 rounded-full ${
                        milestone.achieved ? 'bg-green-600' : 'bg-blue-600'
                      }`}
                      style={{ width: `${milestone.progress}%` }}
                    ></div>
                  </div>
                  {milestone.achieved && (
                    <span className="text-xs text-green-600 mt-1">✓ Achieved</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Latest Insights */}
        {latestInsights.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Latest AI Insights</h2>
              <button
                onClick={() => navigate('/insights')}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                View All →
              </button>
            </div>
            <div className="space-y-3">
              {latestInsights.slice(0, 3).map((insight, index) => (
                <InsightCard key={index} insight={insight} />
              ))}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <QuickActionCard
              title="Log Weight"
              icon="⚖️"
              onClick={() => navigate('/weights')}
              color="blue"
            />
            <QuickActionCard
              title="Log Activity"
              icon="🏃"
              onClick={() => navigate('/activities')}
              color="green"
            />
            <QuickActionCard
              title="Plan Meals"
              icon="🍽️"
              onClick={() => navigate('/meal-planning')}
              color="purple"
            />
            <QuickActionCard
              title="Get Insights"
              icon="🧠"
              onClick={() => navigate('/insights')}
              color="yellow"
            />
          </div>
        </div>

        {/* Recent Activity */}
        {activityHistory.length > 0 && (
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Activities</h2>
            <div className="space-y-2">
              {activityHistory.slice(0, 5).map((activity, index) => (
                <div key={index} className="flex justify-between items-center py-2 border-b last:border-0">
                  <div>
                    <p className="font-medium text-gray-900">{activity.activity_type}</p>
                    <p className="text-sm text-gray-500">
                      {new Date(activity.date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-gray-900">{activity.duration_minutes} min</p>
                    <p className="text-sm text-gray-500">{activity.calories_burned} cal</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedDashboard;