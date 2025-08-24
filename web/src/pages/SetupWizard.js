// web/src/pages/SetupWizard.js
import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../utils/axiosInstance";

const TOTAL_STEPS = 5;

// Step indicator component
function StepIndicator({ currentStep, totalSteps }) {
  return (
    <div className="flex items-center justify-center mb-8">
      {[...Array(totalSteps)].map((_, index) => (
        <React.Fragment key={index}>
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
              index < currentStep
                ? "bg-green-500 text-white"
                : index === currentStep
                ? "bg-indigo-600 text-white"
                : "bg-gray-200 text-gray-500"
            }`}
          >
            {index < currentStep ? "✓" : index + 1}
          </div>
          {index < totalSteps - 1 && (
            <div
              className={`w-16 h-1 mx-2 ${
                index < currentStep ? "bg-green-500" : "bg-gray-200"
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

// Quick setup option
function QuickSetupCard({ onSelect }) {
  return (
    <div className="bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-xl text-white">
      <h3 className="text-xl font-bold mb-2">Quick Setup ⚡</h3>
      <p className="mb-4 opacity-90">
        Get started in under 2 minutes with just the essentials
      </p>
      <ul className="space-y-2 mb-4 text-sm">
        <li>✓ Basic health metrics</li>
        <li>✓ Primary goal</li>
        <li>✓ Activity target</li>
      </ul>
      <button
        onClick={() => onSelect('quick')}
        className="w-full bg-white text-indigo-600 py-2 rounded-lg font-semibold hover:bg-gray-100"
      >
        Start Quick Setup
      </button>
    </div>
  );
}

// Detailed setup option
function DetailedSetupCard({ onSelect }) {
  return (
    <div className="bg-white border-2 border-gray-200 p-6 rounded-xl">
      <h3 className="text-xl font-bold mb-2">Detailed Setup 📊</h3>
      <p className="mb-4 text-gray-600">
        Provide comprehensive information for personalized insights
      </p>
      <ul className="space-y-2 mb-4 text-sm text-gray-600">
        <li>✓ Complete health profile</li>
        <li>✓ Dietary preferences</li>
        <li>✓ Fitness assessment</li>
        <li>✓ Advanced goals</li>
      </ul>
      <button
        onClick={() => onSelect('detailed')}
        className="w-full bg-gray-900 text-white py-2 rounded-lg font-semibold hover:bg-gray-800"
      >
        Start Detailed Setup
      </button>
    </div>
  );
}

export default function SetupWizard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [setupMode, setSetupMode] = useState(null); // 'quick' or 'detailed'
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [tokensProcessed, setTokensProcessed] = useState(false);
  
  const [form, setForm] = useState({
    // Basic info (Step 1)
    height_cm: "",
    weight_kg: "",
    birthdate: "",
    gender: "",
    
    // Goals (Step 2)
    goal_type: "weight_loss",
    target_value: "",
    activity_target_days: 3,
    
    // Lifestyle (Step 3 - detailed only)
    occupation: "",
    activity_level: "moderate",
    time_preference: "morning",
    
    // Dietary (Step 4 - detailed only)
    dietary_preferences: [],
    dietary_restrictions: [],
    
    // Fitness (Step 5 - detailed only)
    fitness_level: "beginner",
    exercise_types: [],
    session_duration: "30-60",
  });

  useEffect(() => {
    // Handle OAuth callback tokens FIRST
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    const refresh = params.get('refresh');
    
    if (token && refresh && !tokensProcessed) {
      console.log('Processing OAuth tokens...');
      localStorage.setItem('token', decodeURIComponent(token));
      localStorage.setItem('refreshToken', decodeURIComponent(refresh));
      setTokensProcessed(true);
      
      // Clean URL after storing tokens
      window.history.replaceState({}, document.title, '/setup');
      
      // Now fetch profile with the new tokens
      setTimeout(() => {
        fetchExistingProfile();
      }, 100);
    } else if (!token && !refresh) {
      // No OAuth tokens, normal flow
      fetchExistingProfile();
    }
  }, [location, tokensProcessed]);

  const fetchExistingProfile = async () => {
    try {
      setLoading(true);
      const res = await api.get("/setup");
      const { profile, setupComplete } = res.data;

      if (setupComplete && profile) {
        // Already completed setup
        const shouldEdit = window.confirm(
          "You've already completed setup. Would you like to edit your profile?"
        );
        if (!shouldEdit) {
          navigate("/dashboard");
          return;
        }
      }

      if (profile) {
        setForm(prev => ({
          ...prev,
          height_cm: profile.height_cm || "",
          weight_kg: profile.weight_kg || "",
          birthdate: profile.birthdate || "",
          gender: profile.gender || "",
          goal_type: profile.goal_type || "weight_loss",
          target_value: profile.target_value || "",
          activity_target_days: profile.activity_target_days || 3,
          occupation: profile.occupation || "",
          activity_level: profile.activity_level || "moderate",
          dietary_preferences: profile.dietary_preferences || [],
          dietary_restrictions: profile.dietary_restrictions || [],
        }));
      }
    } catch (err) {
      console.error("Failed to fetch profile:", err);
      if (err.response?.status === 401) {
        // If unauthorized, check if we have tokens
        const token = localStorage.getItem('token');
        if (!token) {
          navigate('/login');
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const validateStep = () => {
    const newErrors = {};
    
    if (step === 1) {
      if (!form.height_cm || form.height_cm <= 0) {
        newErrors.height_cm = "Please enter a valid height";
      }
      if (!form.weight_kg || form.weight_kg <= 0) {
        newErrors.weight_kg = "Please enter a valid weight";
      }
    }
    
    if (step === 2) {
      if (!form.target_value || form.target_value <= 0) {
        newErrors.target_value = "Please enter a target weight";
      }
      if (form.activity_target_days < 0 || form.activity_target_days > 7) {
        newErrors.activity_target_days = "Days must be between 0 and 7";
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const saveProgress = async (isLastStep = false) => {
    if (!validateStep()) return false;
    
    setSaving(true);
    try {
      const payload = {
        ...form,
        height_cm: form.height_cm ? Number(form.height_cm) : null,
        weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
        starting_weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
        target_value: form.target_value ? Number(form.target_value) : null,
        activity_target_days: Number(form.activity_target_days),
        last_step: isLastStep,
      };

      const res = await api.post("/setup", payload);
      
      if (res.data.setupComplete) {
        navigate("/dashboard");
      }
      
      return true;
    } catch (err) {
      console.error("Failed to save setup:", err);
      setErrors({ general: "Failed to save. Please try again." });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    const maxStep = setupMode === 'quick' ? 2 : TOTAL_STEPS - 1;
    
    if (step === maxStep) {
      const saved = await saveProgress(true);
      if (saved) {
        navigate("/dashboard");
      }
    } else {
      const saved = await saveProgress(false);
      if (saved) {
        setStep(s => s + 1);
        setErrors({});
      }
    }
  };

  const handleBack = () => {
    setStep(s => Math.max(0, s - 1));
    setErrors({});
  };

  const handleSkip = () => {
    const maxStep = setupMode === 'quick' ? 2 : TOTAL_STEPS - 1;
    if (step === maxStep) {
      saveProgress(true);
    } else {
      setStep(s => s + 1);
    }
  };

  const calculateBMI = () => {
    if (form.height_cm && form.weight_kg) {
      const bmi = (form.weight_kg / Math.pow(form.height_cm / 100, 2)).toFixed(1);
      return { value: bmi, category: getBMICategory(bmi) };
    }
    return null;
  };

  const getBMICategory = (bmi) => {
    if (bmi < 18.5) return { text: "Underweight", color: "text-blue-600" };
    if (bmi < 25) return { text: "Normal", color: "text-green-600" };
    if (bmi < 30) return { text: "Overweight", color: "text-yellow-600" };
    return { text: "Obese", color: "text-red-600" };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Setup mode selection
  if (!setupMode) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="max-w-4xl w-full">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Welcome to Your Wellness Journey! 🌟
            </h1>
            <p className="text-gray-600">
              Choose how you'd like to set up your profile
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 gap-6">
            <QuickSetupCard onSelect={setSetupMode} />
            <DetailedSetupCard onSelect={setSetupMode} />
          </div>
          
          <div className="text-center mt-8">
            <button
              onClick={() => navigate("/dashboard")}
              className="text-gray-500 hover:text-gray-700"
            >
              Skip for now →
            </button>
          </div>
        </div>
      </div>
    );
  }

  const maxStep = setupMode === 'quick' ? 2 : TOTAL_STEPS - 1;
  const bmi = calculateBMI();

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">
            {setupMode === 'quick' ? 'Quick Setup' : 'Detailed Setup'}
          </h1>
          <p className="text-gray-600 mt-2">
            Step {step + 1} of {maxStep + 1}
          </p>
        </div>

        {/* Step Indicator */}
        <StepIndicator currentStep={step} totalSteps={maxStep + 1} />

        {/* Error Message */}
        {errors.general && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">
            {errors.general}
          </div>
        )}

        {/* Form Content */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          {/* Step 0: Mode-specific welcome */}
          {step === 0 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold mb-4">Let's Get Started!</h2>
              <div className="bg-indigo-50 p-4 rounded-lg">
                <p className="text-sm text-indigo-900">
                  {setupMode === 'quick' 
                    ? "We'll collect just the essentials to get you started. You can always add more details later!"
                    : "We'll gather comprehensive information to provide you with the most personalized wellness experience."}
                </p>
              </div>
              <div className="text-center pt-4">
                <button
                  onClick={() => setStep(1)}
                  className="px-8 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  Let's Begin
                </button>
              </div>
            </div>
          )}

          {/* Step 1: Basic Info */}
          {step === 1 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold mb-4">Basic Information</h2>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Height (cm) *
                  </label>
                  <input
                    type="number"
                    value={form.height_cm}
                    onChange={(e) => setForm({ ...form, height_cm: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg ${
                      errors.height_cm ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="170"
                  />
                  {errors.height_cm && (
                    <p className="text-red-500 text-xs mt-1">{errors.height_cm}</p>
                  )}
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Weight (kg) *
                  </label>
                  <input
                    type="number"
                    value={form.weight_kg}
                    onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg ${
                      errors.weight_kg ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="70"
                  />
                  {errors.weight_kg && (
                    <p className="text-red-500 text-xs mt-1">{errors.weight_kg}</p>
                  )}
                </div>
              </div>

              {bmi && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600">Your BMI:</p>
                  <p className="text-2xl font-bold">
                    {bmi.value} <span className={`text-lg ${bmi.category.color}`}>
                      ({bmi.category.text})
                    </span>
                  </p>
                </div>
              )}

              {setupMode === 'detailed' && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Birth Date
                      </label>
                      <input
                        type="date"
                        value={form.birthdate}
                        onChange={(e) => setForm({ ...form, birthdate: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Gender
                      </label>
                      <select
                        value={form.gender}
                        onChange={(e) => setForm({ ...form, gender: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      >
                        <option value="">Select...</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                        <option value="prefer_not_to_say">Prefer not to say</option>
                      </select>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Step 2: Goals */}
          {step === 2 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold mb-4">Your Wellness Goals</h2>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Primary Goal *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'weight_loss', label: 'Lose Weight', icon: '📉' },
                    { value: 'muscle_gain', label: 'Build Muscle', icon: '💪' },
                    { value: 'maintenance', label: 'Maintain Health', icon: '⚖️' },
                    { value: 'fitness', label: 'Improve Fitness', icon: '🏃' }
                  ].map(goal => (
                    <button
                      key={goal.value}
                      onClick={() => setForm({ ...form, goal_type: goal.value })}
                      className={`p-3 rounded-lg border-2 text-left ${
                        form.goal_type === goal.value
                          ? 'border-indigo-600 bg-indigo-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <span className="text-2xl mr-2">{goal.icon}</span>
                      <span className="font-medium">{goal.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Target Weight (kg) *
                </label>
                <input
                  type="number"
                  value={form.target_value}
                  onChange={(e) => setForm({ ...form, target_value: e.target.value })}
                  className={`w-full px-3 py-2 border rounded-lg ${
                    errors.target_value ? 'border-red-500' : 'border-gray-300'
                  }`}
                  placeholder="65"
                />
                {errors.target_value && (
                  <p className="text-red-500 text-xs mt-1">{errors.target_value}</p>
                )}
                {form.weight_kg && form.target_value && (
                  <p className="text-sm text-gray-600 mt-1">
                    Goal: {Math.abs(form.weight_kg - form.target_value).toFixed(1)} kg 
                    {form.weight_kg > form.target_value ? ' loss' : ' gain'}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Weekly Activity Target (days)
                </label>
                <div className="flex items-center space-x-4">
                  <input
                    type="range"
                    min="0"
                    max="7"
                    value={form.activity_target_days}
                    onChange={(e) => setForm({ ...form, activity_target_days: e.target.value })}
                    className="flex-1"
                  />
                  <span className="w-12 text-center font-semibold">
                    {form.activity_target_days}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Recommended: 3-5 days per week
                </p>
              </div>
            </div>
          )}

          {/* Step 3: Lifestyle (Detailed only) */}
          {setupMode === 'detailed' && step === 3 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold mb-4">Lifestyle & Preferences</h2>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Occupation Type
                </label>
                <select
                  value={form.occupation}
                  onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Select...</option>
                  <option value="sedentary">Sedentary (Desk job)</option>
                  <option value="light">Light Activity (Teacher, Salesperson)</option>
                  <option value="moderate">Moderate Activity (Nurse, Server)</option>
                  <option value="active">Active (Construction, Trainer)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Activity Level
                </label>
                <div className="space-y-2">
                  {[
                    { value: 'sedentary', label: 'Sedentary', desc: 'Little to no exercise' },
                    { value: 'light', label: 'Light', desc: '1-2 days per week' },
                    { value: 'moderate', label: 'Moderate', desc: '3-5 days per week' },
                    { value: 'active', label: 'Active', desc: '6-7 days per week' },
                    { value: 'very_active', label: 'Very Active', desc: 'Twice a day' }
                  ].map(level => (
                    <label key={level.value} className="flex items-start cursor-pointer">
                      <input
                        type="radio"
                        name="activity_level"
                        value={level.value}
                        checked={form.activity_level === level.value}
                        onChange={(e) => setForm({ ...form, activity_level: e.target.value })}
                        className="mt-1 mr-3"
                      />
                      <div>
                        <span className="font-medium">{level.label}</span>
                        <p className="text-sm text-gray-500">{level.desc}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Dietary (Detailed only) */}
          {setupMode === 'detailed' && step === 4 && (
            <div className="space-y-6">
              <h2 className="text-xl font-semibold mb-4">Dietary Information</h2>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Dietary Preferences
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Vegetarian', 'Vegan', 'Pescatarian', 'Keto', 'Paleo', 'Mediterranean'].map(pref => (
                    <label key={pref} className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.dietary_preferences.includes(pref.toLowerCase())}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setForm({ 
                              ...form, 
                              dietary_preferences: [...form.dietary_preferences, pref.toLowerCase()]
                            });
                          } else {
                            setForm({ 
                              ...form, 
                              dietary_preferences: form.dietary_preferences.filter(p => p !== pref.toLowerCase())
                            });
                          }
                        }}
                        className="mr-2"
                      />
                      <span>{pref}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Dietary Restrictions/Allergies
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {['Gluten', 'Dairy', 'Nuts', 'Shellfish', 'Eggs', 'Soy'].map(restriction => (
                    <label key={restriction} className="flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.dietary_restrictions.includes(restriction.toLowerCase())}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setForm({ 
                              ...form, 
                              dietary_restrictions: [...form.dietary_restrictions, restriction.toLowerCase()]
                            });
                          } else {
                            setForm({ 
                              ...form, 
                              dietary_restrictions: form.dietary_restrictions.filter(r => r !== restriction.toLowerCase())
                            });
                          }
                        }}
                        className="mr-2"
                      />
                      <span>{restriction}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <button
              onClick={handleBack}
              disabled={step === 0}
              className={`px-4 py-2 rounded-lg ${
                step === 0
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Back
            </button>

            <button
              onClick={handleSkip}
              className="px-4 py-2 text-gray-500 hover:text-gray-700"
            >
              Skip
            </button>

            <button
              onClick={handleNext}
              disabled={saving}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : step === maxStep ? 'Complete Setup' : 'Next'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}