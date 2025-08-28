// web/src/pages/MealPlanning.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/axiosInstance';
import MealPlanCalendar from '../components/MealPlanCalendar';
import RecipeCard from '../components/RecipeCard';
import ShoppingListView from '../components/ShoppingListView';
import NutritionalAnalysis from '../components/NutritionalAnalysis';
import DietaryPreferencesModal from '../components/DietaryPreferencesModal';

export default function MealPlanning() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('plan');
  const [preferences, setPreferences] = useState(null);
  const [showPreferencesModal, setShowPreferencesModal] = useState(false);
  const [currentMealPlan, setCurrentMealPlan] = useState(null);
  const [recipes, setRecipes] = useState([]);
  const [shoppingList, setShoppingList] = useState(null);
  const [nutritionData, setNutritionData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [planDuration, setPlanDuration] = useState('weekly'); // Add state for plan duration
  const [generatingPlan, setGeneratingPlan] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    try {
      const [prefsRes, plansRes] = await Promise.all([
        api.get('/api/meal-planning/preferences'),
        api.get('/api/meal-planning/meal-plans?active_only=true')
      ]);

      setPreferences(prefsRes.data);
      
      if (plansRes.data.length > 0) {
        setCurrentMealPlan(plansRes.data[0]);
        fetchNutritionData(new Date().toISOString().split('T')[0]);
      } else if (!prefsRes.data || !prefsRes.data.calorie_target) {
        setShowPreferencesModal(true);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      // Show preferences modal if no preferences exist
      if (err.response?.status === 404 || !preferences) {
        setShowPreferencesModal(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchNutritionData = async (date) => {
    try {
      const res = await api.get(`/api/meal-planning/nutrition/daily/${date}`);
      setNutritionData(res.data);
    } catch (err) {
      console.error('Error fetching nutrition:', err);
    }
  };

  const generateMealPlan = async () => {
    if (!preferences || !preferences.calorie_target) {
      alert('Please set your dietary preferences first!');
      setShowPreferencesModal(true);
      return;
    }

    setGeneratingPlan(true);
    try {
      const res = await api.post('/api/meal-planning/meal-plans/generate', {
        duration: planDuration,
        start_date: selectedDate,
        regenerate_existing: true // Replace existing plans
      });
      
      setCurrentMealPlan(res.data.meal_plan);
      await fetchNutritionData(selectedDate);
      
      // Show success message
      alert(`${planDuration === 'daily' ? 'Daily' : 'Weekly'} meal plan generated successfully!`);
    } catch (err) {
      console.error('Error generating meal plan:', err);
      alert('Failed to generate meal plan. Please check your preferences and try again.');
    } finally {
      setGeneratingPlan(false);
    }
  };

  const generateShoppingList = async () => {
    if (!currentMealPlan) {
      alert('No meal plan available. Please generate a meal plan first.');
      return;
    }
    
    setLoading(true);
    try {
      const res = await api.post('/api/meal-planning/shopping-lists/generate', {
        meal_plan_id: currentMealPlan.id
      });
      
      setShoppingList(res.data.shopping_list);
      setActiveTab('shopping');
    } catch (err) {
      console.error('Error generating shopping list:', err);
      alert('Failed to generate shopping list.');
    } finally {
      setLoading(false);
    }
  };

  const searchRecipes = async (query) => {
    try {
      const res = await api.get('/api/meal-planning/recipes/search', {
        params: { query, limit: 20 }
      });
      setRecipes(res.data.recipes);
    } catch (err) {
      console.error('Error searching recipes:', err);
    }
  };

  const handleMealSwap = async (meal1Id, meal2Id) => {
    try {
      await api.post('/api/meal-planning/meals/swap', {
        meal1_id: meal1Id,
        meal2_id: meal2Id
      });
      
      // Refresh meal plan
      const res = await api.get(`/api/meal-planning/meal-plans/${currentMealPlan.id}`);
      setCurrentMealPlan(res.data);
      alert('Meals swapped successfully!');
    } catch (err) {
      console.error('Error swapping meals:', err);
      alert('Failed to swap meals.');
    }
  };

  const handleMealRegenerate = async (mealId) => {
    try {
      const res = await api.post(`/api/meal-planning/meals/${mealId}/regenerate`);
      
      // Refresh meal plan
      const planRes = await api.get(`/api/meal-planning/meal-plans/${currentMealPlan.id}`);
      setCurrentMealPlan(planRes.data);
      alert('Meal regenerated successfully!');
    } catch (err) {
      console.error('Error regenerating meal:', err);
      alert('Failed to regenerate meal.');
    }
  };

  const handleSavePreferences = async (newPreferences) => {
    try {
      const res = await api.put('/api/meal-planning/preferences', newPreferences);
      setPreferences(res.data);
      setShowPreferencesModal(false);
      alert('Preferences saved successfully!');
    } catch (err) {
      console.error('Error saving preferences:', err);
      alert('Failed to save preferences.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading meal planning...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Meal Planning</h1>
              <p className="text-sm text-gray-600">
                Plan your meals, track nutrition, and generate shopping lists
              </p>
            </div>
            <button
              onClick={() => navigate('/dashboard')}
              className="text-gray-600 hover:text-gray-900"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </header>

      {/* Preferences Bar */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between">
            <div className="text-sm">
              {preferences ? (
                <span>
                  Daily Target: {preferences.calorie_target} cal | 
                  Restrictions: {preferences.dietary_restrictions?.join(', ') || 'None'} | 
                  Allergies: {preferences.allergies?.join(', ') || 'None'}
                </span>
              ) : (
                <span className="text-red-600">No preferences set</span>
              )}
            </div>
            <button
              onClick={() => setShowPreferencesModal(true)}
              className="text-sm bg-indigo-600 text-white px-3 py-1 rounded hover:bg-indigo-700"
            >
              Edit Preferences
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {['plan', 'recipes', 'shopping', 'nutrition'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-3 px-1 border-b-2 font-medium text-sm capitalize ${
                  activeTab === tab
                    ? 'border-indigo-500 text-indigo-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'shopping' ? 'Shopping List' : tab}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'plan' && (
          <div>
            {/* Generation Controls */}
            <div className="bg-white rounded-lg shadow p-4 mb-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Plan Duration
                    </label>
                    <select
                      value={planDuration}
                      onChange={(e) => setPlanDuration(e.target.value)}
                      className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="mt-1 block w-full pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm rounded-md"
                    />
                  </div>
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={generateMealPlan}
                    disabled={generatingPlan}
                    className={`px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 ${
                      generatingPlan ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    {generatingPlan ? 'Generating...' : `Generate ${planDuration === 'daily' ? 'Daily' : 'Weekly'} Plan`}
                  </button>
                  {currentMealPlan && (
                    <button
                      onClick={generateShoppingList}
                      className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                    >
                      Generate Shopping List
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Meal Plan Display */}
            {currentMealPlan ? (
              <div>
                <h2 className="text-xl font-semibold mb-4">{currentMealPlan.name}</h2>
                <MealPlanCalendar 
                  mealPlan={currentMealPlan}
                  onMealSwap={handleMealSwap}
                  onMealRegenerate={handleMealRegenerate}
                />
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-600 mb-4">No meal plan generated yet</p>
                <button
                  onClick={generateMealPlan}
                  disabled={generatingPlan}
                  className="px-6 py-3 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
                >
                  Generate Your First Meal Plan
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'recipes' && (
          <div>
            <div className="mb-4">
              <input
                type="text"
                placeholder="Search recipes..."
                onChange={(e) => searchRecipes(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {recipes.map(recipe => (
                <RecipeCard key={recipe.id} recipe={recipe} />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'shopping' && (
          <div>
            {shoppingList ? (
              <ShoppingListView 
                shoppingList={shoppingList}
                onUpdate={(items) => {
                  // Update shopping list items
                  api.put(`/api/meal-planning/shopping-lists/${shoppingList.id}`, { items })
                    .then(() => alert('Shopping list updated!'))
                    .catch(err => console.error('Error updating shopping list:', err));
                }}
              />
            ) : (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-600 mb-4">No shopping list generated</p>
                {currentMealPlan && (
                  <button
                    onClick={generateShoppingList}
                    className="px-6 py-3 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    Generate Shopping List
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === 'nutrition' && (
          <div>
            {nutritionData ? (
              <NutritionalAnalysis data={nutritionData} />
            ) : (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <p className="text-gray-600">No nutrition data available</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Preferences Modal */}
      {showPreferencesModal && (
        <DietaryPreferencesModal
          preferences={preferences}
          onSave={handleSavePreferences}
          onClose={() => setShowPreferencesModal(false)}
        />
      )}
    </div>
  );
}