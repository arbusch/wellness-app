// web/src/pages/MealPlanning.js
// COMPLETE WORKING VERSION - All features functional + AI Recipe Generation + Custom Meals + FIXED INPUT BUG

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Calendar, Clock, ShoppingCart, RefreshCw, Plus, Search, Filter, X, 
  ChevronLeft, ChevronRight, Eye, Sparkles, History, ArrowLeftRight, Edit
} from 'lucide-react';
import api from '../utils/api';
import toast from 'react-hot-toast';
import RecipeDisplay from '../components/RecipeDisplay';

// ==================== MODAL COMPONENTS (MOVED OUTSIDE TO FIX INPUT BUG) ====================

// Recipe Modal Component
const RecipeModal = ({ showRecipeModal, selectedRecipe, setShowRecipeModal, setSelectedRecipe }) => {
  if (!showRecipeModal || !selectedRecipe) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-hidden">
      <div className="bg-white rounded-lg w-full max-w-6xl max-h-[90vh] overflow-y-auto relative">
        <button
          onClick={() => {
            setShowRecipeModal(false);
            setSelectedRecipe(null);
          }}
          className="absolute top-4 right-4 z-10 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100"
        >
          <X size={24} />
        </button>
        <RecipeDisplay recipeId={selectedRecipe.id} />
      </div>
    </div>
  );
};

// Portion Adjustment Modal
const PortionAdjustmentModal = ({ showPortionModal, portionData, setShowPortionModal }) => {
  if (!showPortionModal || !portionData) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
          <h3 className="text-xl font-bold">Adjusted Portions</h3>
          <button
            onClick={() => setShowPortionModal(false)}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Serving Adjustment</h4>
            <p className="text-sm text-gray-700">
              Original: {portionData.original_servings} servings → 
              New: {portionData.new_servings} servings 
              (×{portionData.ratio.toFixed(2)})
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-3">Adjusted Ingredients</h4>
            <div className="space-y-2">
              {portionData.adjusted_ingredients.map((ing, idx) => (
                <div key={idx} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                  <span>{ing.name}</span>
                  <span className="font-medium">{ing.quantity} {ing.unit}</span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-semibold mb-3">Adjusted Nutrition</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 bg-green-50 rounded">
                <div className="text-sm text-gray-600">Calories</div>
                <div className="text-lg font-bold">{portionData.adjusted_nutrition.calories}</div>
              </div>
              <div className="p-3 bg-blue-50 rounded">
                <div className="text-sm text-gray-600">Protein</div>
                <div className="text-lg font-bold">{portionData.adjusted_nutrition.protein}g</div>
              </div>
              <div className="p-3 bg-yellow-50 rounded">
                <div className="text-sm text-gray-600">Carbs</div>
                <div className="text-lg font-bold">{portionData.adjusted_nutrition.carbs}g</div>
              </div>
              <div className="p-3 bg-purple-50 rounded">
                <div className="text-sm text-gray-600">Fats</div>
                <div className="text-lg font-bold">{portionData.adjusted_nutrition.fats}g</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Portion Input Modal
const PortionInputModal = ({ 
  showPortionInput, 
  selectedRecipeForPortion, 
  newServingCount, 
  setNewServingCount,
  setShowPortionInput,
  adjustPortions 
}) => {
  if (!showPortionInput || !selectedRecipeForPortion) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-md">
        <div className="p-6">
          <h3 className="text-xl font-bold mb-4">Adjust Serving Size</h3>
          <p className="text-gray-600 mb-4">
            Recipe: <span className="font-medium">{selectedRecipeForPortion.title}</span>
          </p>
          <p className="text-sm text-gray-500 mb-4">
            Current servings: {selectedRecipeForPortion.servings}
          </p>
          
          <div className="mb-6">
            <label className="block text-sm font-medium mb-2">New Serving Count</label>
            <input
              type="number"
              min="1"
              max="20"
              value={newServingCount}
              onChange={(e) => setNewServingCount(parseInt(e.target.value) || 1)}
              className="w-full px-4 py-2 border rounded-lg text-lg"
            />
          </div>

          <div className="flex space-x-3">
            <button
              onClick={() => setShowPortionInput(false)}
              className="flex-1 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              onClick={() => adjustPortions(selectedRecipeForPortion.id, newServingCount)}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Calculate
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Ingredient Substitution Modal
const IngredientSubstitutionModal = ({
  showSubstituteModal,
  selectedRecipeForSub,
  selectedIngredient,
  substitutionResults,
  loading,
  setShowSubstituteModal,
  substituteIngredient
}) => {
  if (!showSubstituteModal || !selectedRecipeForSub) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
          <h3 className="text-xl font-bold">Substitute Ingredients</h3>
          <button
            onClick={() => setShowSubstituteModal(false)}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6">
          <div className="mb-4">
            <h4 className="font-semibold mb-2">Recipe: {selectedRecipeForSub.title}</h4>
            <p className="text-sm text-gray-600">Click on any ingredient to find substitutes</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h5 className="font-medium mb-3">Ingredients</h5>
              <div className="space-y-2">
                {selectedRecipeForSub.ingredients?.map((ing, idx) => (
                  <button
                    key={idx}
                    onClick={() => substituteIngredient(selectedRecipeForSub.id, ing.name)}
                    className={`w-full text-left p-3 rounded-lg border transition-all ${
                      selectedIngredient === ing.name
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                    }`}
                    disabled={loading}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{ing.name}</span>
                      <span className="text-sm text-gray-500">
                        {ing.quantity} {ing.unit}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h5 className="font-medium mb-3">
                {selectedIngredient ? `Substitutes for ${selectedIngredient}` : 'Substitutes'}
              </h5>
              {loading ? (
                <div className="text-center py-8 text-gray-500">Loading substitutes...</div>
              ) : substitutionResults.length > 0 ? (
                <div className="space-y-3">
                  {substitutionResults.map((sub, idx) => (
                    <div key={idx} className="p-4 bg-green-50 rounded-lg border border-green-200">
                      <div className="flex justify-between items-start mb-2">
                        <h6 className="font-semibold text-green-800">{sub.name}</h6>
                        <span className="text-xs bg-green-200 text-green-800 px-2 py-1 rounded">
                          {sub.quantity_ratio || sub.ratio}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 mb-1">{sub.notes}</p>
                      {sub.nutritional_impact && (
                        <p className="text-xs text-gray-600 italic">
                          Nutrition: {sub.nutritional_impact}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  Select an ingredient to see substitutes
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Custom Meal Modal - FIXED
const CustomMealModal = ({ 
  showCustomMealModal, 
  customMealForm, 
  setCustomMealForm,
  setShowCustomMealModal,
  addCustomMeal 
}) => {
  if (!showCustomMealModal) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b p-4 flex justify-between items-center">
          <h3 className="text-xl font-bold">Add Custom Meal</h3>
          <button
            onClick={() => setShowCustomMealModal(false)}
            className="p-2 hover:bg-gray-100 rounded-full"
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Meal Title *</label>
            <input
              type="text"
              value={customMealForm.title}
              onChange={(e) => setCustomMealForm({ ...customMealForm, title: e.target.value })}
              placeholder="e.g., Homemade Smoothie Bowl"
              className="w-full px-4 py-2 border rounded-lg"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description</label>
            <textarea
              value={customMealForm.description}
              onChange={(e) => setCustomMealForm({ ...customMealForm, description: e.target.value })}
              placeholder="Optional description of the meal..."
              rows="3"
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Meal Type</label>
              <select
                value={customMealForm.meal_type}
                onChange={(e) => setCustomMealForm({ ...customMealForm, meal_type: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Scheduled Time</label>
              <input
                type="datetime-local"
                value={customMealForm.scheduled_time}
                onChange={(e) => setCustomMealForm({ ...customMealForm, scheduled_time: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
          </div>

          <div>
            <h4 className="font-medium mb-3">Nutritional Information (Optional)</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Calories</label>
                <input
                  type="number"
                  value={customMealForm.nutritional_info.calories}
                  onChange={(e) => setCustomMealForm({
                    ...customMealForm,
                    nutritional_info: {
                      ...customMealForm.nutritional_info,
                      calories: parseInt(e.target.value) || 0
                    }
                  })}
                  min="0"
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Protein (g)</label>
                <input
                  type="number"
                  value={customMealForm.nutritional_info.protein}
                  onChange={(e) => setCustomMealForm({
                    ...customMealForm,
                    nutritional_info: {
                      ...customMealForm.nutritional_info,
                      protein: parseInt(e.target.value) || 0
                    }
                  })}
                  min="0"
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Carbs (g)</label>
                <input
                  type="number"
                  value={customMealForm.nutritional_info.carbs}
                  onChange={(e) => setCustomMealForm({
                    ...customMealForm,
                    nutritional_info: {
                      ...customMealForm.nutritional_info,
                      carbs: parseInt(e.target.value) || 0
                    }
                  })}
                  min="0"
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm text-gray-600 mb-1">Fats (g)</label>
                <input
                  type="number"
                  value={customMealForm.nutritional_info.fats}
                  onChange={(e) => setCustomMealForm({
                    ...customMealForm,
                    nutritional_info: {
                      ...customMealForm.nutritional_info,
                      fats: parseInt(e.target.value) || 0
                    }
                  })}
                  min="0"
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
            </div>
          </div>

          <div className="flex space-x-3 pt-4">
            <button
              onClick={() => setShowCustomMealModal(false)}
              className="flex-1 px-4 py-2 bg-gray-200 rounded-lg hover:bg-gray-300"
            >
              Cancel
            </button>
            <button
              onClick={addCustomMeal}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Add Custom Meal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== MAIN COMPONENT ====================

const MealPlanning = () => {
  const navigate = useNavigate();
  
  // State Management
  const [preferences, setPreferences] = useState(null);
  const [currentMealPlan, setCurrentMealPlan] = useState(null);
  const [meals, setMeals] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFilters, setSearchFilters] = useState({
    dietary_tags: [],
    max_calories: '',
    meal_type: ''
  });
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('planner');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [dailyNutrition, setDailyNutrition] = useState({
    totals: { calories: 0, protein: 0, carbs: 0, fats: 0 },
    meals: []
  });
  const [showPreferences, setShowPreferences] = useState(false);
  const [editingMeal, setEditingMeal] = useState(null);
  const [alternatives, setAlternatives] = useState([]);
  const [shoppingList, setShoppingList] = useState(null);
  const [useAI, setUseAI] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState(null);
  const [showRecipeModal, setShowRecipeModal] = useState(false);
  
  // Swap functionality state
  const [swapMode, setSwapMode] = useState(false);
  const [selectedMealForSwap, setSelectedMealForSwap] = useState(null);
  
  // Version history state
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [mealPlanVersions, setMealPlanVersions] = useState([]);
  
  // Portion adjustment state
  const [showPortionModal, setShowPortionModal] = useState(false);
  const [showPortionInput, setShowPortionInput] = useState(false);
  const [portionData, setPortionData] = useState(null);
  const [selectedRecipeForPortion, setSelectedRecipeForPortion] = useState(null);
  const [newServingCount, setNewServingCount] = useState(2);
  
  // Ingredient substitution state
  const [showSubstituteModal, setShowSubstituteModal] = useState(false);
  const [selectedRecipeForSub, setSelectedRecipeForSub] = useState(null);
  const [selectedIngredient, setSelectedIngredient] = useState(null);
  const [substitutionResults, setSubstitutionResults] = useState([]);
  
  // Dropdown state
  const [showRegenerateDropdown, setShowRegenerateDropdown] = useState(false);

  // Custom meal state
  const [showCustomMealModal, setShowCustomMealModal] = useState(false);
  const [customMealForm, setCustomMealForm] = useState({
    title: '',
    description: '',
    meal_type: 'lunch',
    scheduled_time: new Date().toISOString().slice(0, 16),
    nutritional_info: {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0
    }
  });

  // Dietary restrictions and allergies lists
  const DIETARY_RESTRICTIONS = [
    'vegan', 'vegetarian', 'pescatarian', 'gluten-free', 'dairy-free',
    'keto', 'paleo', 'whole30', 'low-carb', 'low-fat',
    'mediterranean', 'diabetic-friendly', 'low-sodium', 'high-protein'
  ];

  const ALLERGIES = [
    'peanuts', 'tree-nuts', 'milk', 'eggs', 'soy',
    'wheat', 'fish', 'shellfish', 'sesame', 'mustard'
  ];

  const CUISINES = [
    'American', 'Italian', 'Mexican', 'Asian', 'Mediterranean',
    'Indian', 'Thai', 'Japanese', 'French', 'Greek'
  ];

  // Load initial data
  useEffect(() => {
    fetchPreferences();
    fetchActiveMealPlan();
    fetchDailyNutrition(selectedDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch meal plan versions when plan changes
  useEffect(() => {
    if (currentMealPlan?.id) {
      fetchMealPlanVersions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentMealPlan?.id]);

  // Fetch preferences
  const fetchPreferences = async () => {
    try {
      const response = await api.get('/api/meal-planning/preferences');
      setPreferences(response.data);
      
      if (!response.data || !response.data.calorie_target) {
        setShowPreferences(true);
      }
    } catch (error) {
      console.error('Error fetching preferences:', error);
      setShowPreferences(true);
    }
  };

  // Fetch active meal plan
  const fetchActiveMealPlan = async () => {
    try {
      const response = await api.get('/api/meal-planning/meal-plans', {
        params: { active_only: true }
      });
      
      if (response.data && response.data.length > 0) {
        const plan = response.data[0];
        setCurrentMealPlan(plan);
        setMeals(plan.meals || []);
      }
    } catch (error) {
      console.error('Error fetching meal plans:', error);
    }
  };

  // Fetch meal plan versions
  const fetchMealPlanVersions = async () => {
    try {
      const response = await api.get(`/api/meal-planning/plans/${currentMealPlan.id}/versions`);
      setMealPlanVersions(response.data || []);
    } catch (error) {
      console.error('Error fetching versions:', error);
      setMealPlanVersions([]);
    }
  };

  // Fetch daily nutrition
  const fetchDailyNutrition = async (date) => {
    try {
      const response = await api.get(`/api/meal-planning/nutrition/daily/${date}`);
      setDailyNutrition(response.data || {
        totals: { calories: 0, protein: 0, carbs: 0, fats: 0 },
        meals: []
      });
    } catch (err) {
      console.error('Error fetching nutrition:', err);
      setDailyNutrition({
        totals: { calories: 0, protein: 0, carbs: 0, fats: 0 },
        meals: []
      });
    }
  };

  // View recipe details
  const viewRecipeDetails = async (recipeId) => {
    try {
      const response = await api.get(`/api/meal-planning/recipes/${recipeId}`);
      setSelectedRecipe(response.data);
      setShowRecipeModal(true);
    } catch (error) {
      console.error('Error fetching recipe details:', error);
      toast.error('Failed to load recipe details');
    }
  };

  // Search recipes
  const searchRecipes = async () => {
    setLoading(true);
    try {
      const params = {
        query: searchQuery,
        limit: 50
      };
      
      if (searchFilters.dietary_tags?.length > 0) {
        params.dietary_tags = searchFilters.dietary_tags;
      }
      if (searchFilters.max_calories) {
        params.max_calories = searchFilters.max_calories;
      }
      if (searchFilters.meal_type) {
        params.meal_type = searchFilters.meal_type;
      }
      
      const response = await api.get('/api/meal-planning/recipes/search', { params });
      
      const recipesData = Array.isArray(response.data) 
        ? response.data 
        : (response.data.recipes || []);
      
      setRecipes(recipesData);
      
      if (recipesData.length === 0) {
        toast.error('No recipes found matching your criteria');
      }
    } catch (error) {
      console.error('Error searching recipes:', error);
      toast.error('Failed to search recipes');
      setRecipes([]);
    } finally {
      setLoading(false);
    }
  };

  // Generate custom AI recipe
  const generateCustomAIRecipe = async () => {
    if (!preferences) {
      toast.error('Please set up your preferences first');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/api/meal-planning/recipes/generate', {
        preferences,
        meal_type: searchFilters.meal_type || 'lunch',
        cuisine: preferences.cuisine_preferences?.[0] || 'International',
        dietary_restrictions: preferences.dietary_restrictions
      });

      if (response.data.success && response.data.recipe) {
        setRecipes([response.data.recipe, ...recipes]);
        toast.success('AI recipe generated successfully!');
        
        // Optionally view the generated recipe immediately
        setSelectedRecipe(response.data.recipe);
        setShowRecipeModal(true);
      }
    } catch (error) {
      console.error('Error generating AI recipe:', error);
      toast.error(error.response?.data?.error || 'Failed to generate AI recipe. Make sure OpenAI is configured.');
    } finally {
      setLoading(false);
    }
  };

  // Generate meal plan
  const generateMealPlan = async (duration) => {
    if (!preferences || !preferences.calorie_target) {
      toast.error('Please set up your dietary preferences first');
      setShowPreferences(true);
      return;
    }

    setGenerating(true);
    setShowRegenerateDropdown(false);
    
    try {
      const response = await api.post('/api/meal-planning/generate', {
        duration,
        start_date: selectedDate,
        use_ai: useAI
      });
      
      setCurrentMealPlan(response.data.mealPlan);
      setMeals(response.data.mealPlan.meals || []);
      
      const aiText = useAI ? ' (AI-Generated)' : '';
      toast.success(`${duration === 'daily' ? 'Daily' : 'Weekly'} meal plan${aiText} generated successfully!`);
      
      await fetchDailyNutrition(selectedDate);
      await fetchMealPlanVersions();
    } catch (error) {
      console.error('Error generating meal plan:', error);
      toast.error(error.response?.data?.error || 'Failed to generate meal plan');
    } finally {
      setGenerating(false);
    }
  };

  // Save preferences
  const savePreferences = async () => {
    try {
      const response = await api.post('/api/meal-planning/preferences', preferences);
      setPreferences(response.data);
      setShowPreferences(false);
      toast.success('Preferences saved successfully!');
    } catch (error) {
      console.error('Error saving preferences:', error);
      toast.error('Failed to save preferences');
    }
  };

  // Update meal
  const updateMeal = async (mealId, updates) => {
    try {
      const response = await api.put(`/api/meal-planning/meals/${mealId}`, updates);
      
      setMeals(meals.map(m => m.id === mealId ? response.data : m));
      toast.success('Meal updated successfully!');
      
      await fetchDailyNutrition(selectedDate);
    } catch (error) {
      console.error('Error updating meal:', error);
      toast.error('Failed to update meal');
    }
  };

// Handle meal swap
  const handleMealSwap = async (meal1Id, meal2Id) => {
    try {
      const response = await api.post('/api/meal-planning/meals/swap', {
        meal1_id: meal1Id,
        meal2_id: meal2Id
      });
      
      if (response.data.success && response.data.mealPlan) {
        // FIXED: Use the returned meal plan directly - don't refetch
        setCurrentMealPlan(response.data.mealPlan);
        setMeals(response.data.mealPlan.meals || []);
        
        toast.success('Meals swapped successfully!');
        setSwapMode(false);
        setSelectedMealForSwap(null);
        
        // Only refresh nutrition, not the meal plan (which might switch to a different active plan)
        await fetchDailyNutrition(selectedDate);
        
        // Refresh version history if showing
        if (showVersionHistory) {
          await fetchMealPlanVersions();
        }
      }
    } catch (error) {
      console.error('Error swapping meals:', error);
      const errorMessage = error.response?.data?.error || 'Failed to swap meals';
      toast.error(errorMessage);
      setSwapMode(false);
      setSelectedMealForSwap(null);
    }
  };

  // Initiate swap mode
  const initiateSwap = (mealId) => {
    if (swapMode && selectedMealForSwap === mealId) {
      setSwapMode(false);
      setSelectedMealForSwap(null);
      toast('Swap mode cancelled');
    } else if (swapMode && selectedMealForSwap) {
      handleMealSwap(selectedMealForSwap, mealId);
    } else {
      setSwapMode(true);
      setSelectedMealForSwap(mealId);
      toast('Select another meal to swap with');
    }
  };

  // Restore version
  const restoreVersion = async (versionId) => {
    try {
      const response = await api.post(
        `/api/meal-planning/plans/${currentMealPlan.id}/versions/${versionId}/restore`
      );
      
      if (response.data.success && response.data.mealPlan) {
        setCurrentMealPlan(response.data.mealPlan);
        setMeals(response.data.mealPlan.meals || []);
      }
      
      toast.success('Previous version restored!');
      setShowVersionHistory(false);
      
      await fetchDailyNutrition(selectedDate);
      await fetchMealPlanVersions();
    } catch (error) {
      console.error('Error restoring version:', error);
      toast.error('Failed to restore version');
    }
  };

  // Generate alternatives for a meal
  const generateAlternatives = async (mealId) => {
    try {
      const response = await api.get(`/api/meal-planning/meals/${mealId}/alternatives`);
      setAlternatives(response.data.alternatives || []);
      setEditingMeal(mealId);
    } catch (error) {
      console.error('Error generating alternatives:', error);
      toast.error('Failed to generate alternatives');
    }
  };

  // Adjust portions
  const adjustPortions = async (recipeId, servings) => {
    try {
      const response = await api.post('/api/meal-planning/recipes/adjust-portions', {
        recipe_id: recipeId,
        new_servings: servings
      });
      
      setPortionData(response.data);
      setShowPortionModal(true);
      setShowPortionInput(false);
      toast.success('Portions adjusted!');
    } catch (error) {
      console.error('Error adjusting portions:', error);
      toast.error('Failed to adjust portions');
    }
  };

  // Open portion input dialog
  const openPortionInput = (recipe) => {
    setSelectedRecipeForPortion(recipe);
    setNewServingCount(recipe.servings || 2);
    setShowPortionInput(true);
  };

  // Handle ingredient substitution
  const substituteIngredient = async (recipeId, ingredientName) => {
    setLoading(true);
    try {
      const response = await api.post('/api/meal-planning/recipes/substitute', {
        recipe_id: recipeId,
        ingredient_name: ingredientName,
        dietary_restrictions: preferences?.dietary_restrictions || [],
        allergies: preferences?.allergies || [],
        reason: 'User preference'
      });
      
      setSubstitutionResults(response.data.substitutes || []);
      setSelectedIngredient(ingredientName);
      toast.success(`Found ${response.data.substitutes?.length || 0} substitutes for ${ingredientName}`);
    } catch (error) {
      console.error('Error getting substitutes:', error);
      toast.error('Failed to find ingredient substitutes');
    } finally {
      setLoading(false);
    }
  };

  // Open substitution modal
  const openSubstituteModal = (recipe) => {
    setSelectedRecipeForSub(recipe);
    setSubstitutionResults([]);
    setSelectedIngredient(null);
    setShowSubstituteModal(true);
  };

// Add custom meal - FIXED to use returned meal plan
const addCustomMeal = async () => {
  if (!currentMealPlan) {
    toast.error('Please generate a meal plan first');
    return;
  }

  if (!customMealForm.title.trim()) {
    toast.error('Please enter a meal title');
    return;
  }

  try {
    const response = await api.post('/api/meal-planning/meals/custom', {
      meal_plan_id: currentMealPlan.id,
      custom_meal_data: {
        title: customMealForm.title,
        description: customMealForm.description,
        nutritional_info: customMealForm.nutritional_info
      },
      meal_type: customMealForm.meal_type,
      scheduled_time: customMealForm.scheduled_time
    });

    // FIXED: Check for date range error
    if (response.data.error && response.data.details) {
      const details = response.data.details;
      toast.error(
        `${response.data.error}\n\n` +
        `Meal scheduled for: ${details.scheduled_date}\n` +
        `Plan covers: ${details.plan_start} to ${details.plan_end}\n\n` +
        `${details.suggestion}`,
        { duration: 6000 }
      );
      return;
    }

    toast.success('Custom meal added successfully!');
    setShowCustomMealModal(false);
    
    // Reset form
    setCustomMealForm({
      title: '',
      description: '',
      meal_type: 'lunch',
      scheduled_time: new Date().toISOString().slice(0, 16),
      nutritional_info: {
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0
      }
    });

    // FIXED: Use the returned meal plan directly instead of refetching
    if (response.data.success && response.data.mealPlan) {
      setCurrentMealPlan(response.data.mealPlan);
      setMeals(response.data.mealPlan.meals || []);
      
      // Only refresh nutrition
      await fetchDailyNutrition(selectedDate);
      
      // Refresh version history if showing
      if (showVersionHistory) {
        await fetchMealPlanVersions();
      }
    } else {
      // Fallback to refetch if for some reason the response doesn't include mealPlan
      await fetchActiveMealPlan();
      await fetchDailyNutrition(selectedDate);
    }
  } catch (error) {
    console.error('Error adding custom meal:', error);
    
    // Handle validation errors
    if (error.response?.data?.error && error.response?.data?.details) {
      const details = error.response.data.details;
      toast.error(
        `${error.response.data.error}\n\n` +
        `Meal scheduled for: ${details.scheduled_date}\n` +
        `Plan covers: ${details.plan_start} to ${details.plan_end}\n\n` +
        `${details.suggestion}`,
        { duration: 6000 }
      );
    } else {
      toast.error(error.response?.data?.error || 'Failed to add custom meal');
    }
  }
};

  // Generate shopping list
  const generateShoppingList = async () => {
    if (!currentMealPlan) {
      toast.error('No active meal plan');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/api/meal-planning/shopping-list', {
        meal_plan_id: currentMealPlan.id
      });
      
      setShoppingList(response.data);
      setActiveTab('shopping');
      toast.success('Shopping list generated!');
    } catch (error) {
      console.error('Error generating shopping list:', error);
      toast.error('Failed to generate shopping list');
    } finally {
      setLoading(false);
    }
  };

  // Update shopping list item quantity
  const updateItemQuantity = (category, index, newQuantity) => {
    if (!shoppingList) return;
    
    const updatedList = { ...shoppingList };
    if (!updatedList.categorized_items[category]) return;
    
    updatedList.categorized_items[category][index].quantity = parseFloat(newQuantity) || 0;
    
    const itemToUpdate = updatedList.categorized_items[category][index];
    updatedList.items = updatedList.items.map(item => 
      item.name === itemToUpdate.name ? { ...item, quantity: parseFloat(newQuantity) || 0 } : item
    );
    
    setShoppingList(updatedList);
  };

  // Remove item from shopping list
  const removeItem = (category, index) => {
    if (!shoppingList) return;
    
    const updatedList = { ...shoppingList };
    if (!updatedList.categorized_items[category]) return;
    
    const removedItem = updatedList.categorized_items[category][index];
    
    updatedList.categorized_items[category].splice(index, 1);
    updatedList.items = updatedList.items.filter(item => item.name !== removedItem.name);
    
    if (updatedList.categorized_items[category].length === 0) {
      delete updatedList.categorized_items[category];
    }
    
    setShoppingList(updatedList);
  };

  // Toggle item checked status
  const toggleItemChecked = (category, index) => {
    if (!shoppingList) return;
    
    const updatedList = { ...shoppingList };
    if (!updatedList.categorized_items[category]) return;
    
    updatedList.categorized_items[category][index].checked = !updatedList.categorized_items[category][index].checked;
    
    const itemToUpdate = updatedList.categorized_items[category][index];
    updatedList.items = updatedList.items.map(item => 
      item.name === itemToUpdate.name ? { ...item, checked: itemToUpdate.checked } : item
    );
    
    setShoppingList(updatedList);
  };

  // Export shopping list to clipboard
  const exportShoppingList = () => {
    if (!shoppingList) return;
    
    let text = `Shopping List - ${shoppingList.name || 'Meal Plan'}\n\n`;
    
    Object.entries(shoppingList.categorized_items || {}).forEach(([category, items]) => {
      text += `${category.charAt(0).toUpperCase() + category.slice(1)}:\n`;
      items.forEach(item => {
        text += `  ${item.checked ? '✓' : '○'} ${item.name} - ${item.quantity} ${item.unit}\n`;
      });
      text += '\n';
    });
    
    navigator.clipboard.writeText(text);
    toast.success('Shopping list copied to clipboard!');
  };

  // Render preferences form
  const renderPreferencesForm = () => (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
      <h3 className="text-xl font-bold mb-4">Dietary Preferences</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Dietary Restrictions */}
        <div>
          <label className="block text-sm font-medium mb-2">Dietary Restrictions</label>
          <div className="space-y-2 max-h-40 overflow-y-auto border rounded p-2">
            {DIETARY_RESTRICTIONS.map(restriction => (
              <label key={restriction} className="flex items-center">
                <input
                  type="checkbox"
                  checked={preferences?.dietary_restrictions?.includes(restriction) || false}
                  onChange={(e) => {
                    const updated = e.target.checked
                      ? [...(preferences?.dietary_restrictions || []), restriction]
                      : (preferences?.dietary_restrictions || []).filter(r => r !== restriction);
                    setPreferences({ ...preferences, dietary_restrictions: updated });
                  }}
                  className="mr-2"
                />
                {restriction}
              </label>
            ))}
          </div>
        </div>

        {/* Allergies */}
        <div>
          <label className="block text-sm font-medium mb-2">Allergies</label>
          <div className="space-y-2 max-h-40 overflow-y-auto border rounded p-2">
            {ALLERGIES.map(allergy => (
              <label key={allergy} className="flex items-center">
                <input
                  type="checkbox"
                  checked={preferences?.allergies?.includes(allergy) || false}
                  onChange={(e) => {
                    const updated = e.target.checked
                      ? [...(preferences?.allergies || []), allergy]
                      : (preferences?.allergies || []).filter(a => a !== allergy);
                    setPreferences({ ...preferences, allergies: updated });
                  }}
                  className="mr-2"
                />
                {allergy}
              </label>
            ))}
          </div>
        </div>

        {/* Calorie Target */}
        <div>
          <label className="block text-sm font-medium mb-2">Daily Calorie Target</label>
          <input
            type="number"
            value={preferences?.calorie_target || 2000}
            onChange={(e) => setPreferences({ ...preferences, calorie_target: parseInt(e.target.value) })}
            className="w-full px-3 py-2 border rounded"
            min="1000"
            max="5000"
          />
        </div>

        {/* Protein Target */}
        <div>
          <label className="block text-sm font-medium mb-2">Daily Protein Target (g)</label>
          <input
            type="number"
            value={preferences?.protein_target || 100}
            onChange={(e) => setPreferences({ ...preferences, protein_target: parseInt(e.target.value) })}
            className="w-full px-3 py-2 border rounded"
            min="20"
            max="300"
          />
        </div>

        {/* Carbs Target */}
        <div>
          <label className="block text-sm font-medium mb-2">Daily Carbs Target (g)</label>
          <input
            type="number"
            value={preferences?.carbs_target || 250}
            onChange={(e) => setPreferences({ ...preferences, carbs_target: parseInt(e.target.value) })}
            className="w-full px-3 py-2 border rounded"
            min="50"
            max="500"
          />
        </div>

        {/* Fats Target */}
        <div>
          <label className="block text-sm font-medium mb-2">Daily Fats Target (g)</label>
          <input
            type="number"
            value={preferences?.fats_target || 70}
            onChange={(e) => setPreferences({ ...preferences, fats_target: parseInt(e.target.value) })}
            className="w-full px-3 py-2 border rounded"
            min="20"
            max="200"
          />
        </div>

        {/* Meals per Day */}
        <div>
          <label className="block text-sm font-medium mb-2">Meals per Day</label>
          <select
            value={preferences?.meals_per_day || 3}
            onChange={(e) => setPreferences({ ...preferences, meals_per_day: parseInt(e.target.value) })}
            className="w-full px-3 py-2 border rounded"
          >
            <option value={2}>2</option>
            <option value={3}>3</option>
            <option value={4}>4</option>
            <option value={5}>5</option>
          </select>
        </div>

        {/* Snacks per Day */}
        <div>
          <label className="block text-sm font-medium mb-2">Snacks per Day</label>
          <select
            value={preferences?.snacks_per_day || 1}
            onChange={(e) => setPreferences({ ...preferences, snacks_per_day: parseInt(e.target.value) })}
            className="w-full px-3 py-2 border rounded"
          >
            <option value={0}>0</option>
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
          </select>
        </div>

        {/* Cuisine Preferences */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2">Cuisine Preferences</label>
          <div className="flex flex-wrap gap-2">
            {CUISINES.map(cuisine => (
              <label key={cuisine} className="flex items-center bg-gray-100 px-3 py-1 rounded">
                <input
                  type="checkbox"
                  checked={preferences?.cuisine_preferences?.includes(cuisine) || false}
                  onChange={(e) => {
                    const updated = e.target.checked
                      ? [...(preferences?.cuisine_preferences || []), cuisine]
                      : (preferences?.cuisine_preferences || []).filter(c => c !== cuisine);
                    setPreferences({ ...preferences, cuisine_preferences: updated });
                  }}
                  className="mr-2"
                />
                {cuisine}
              </label>
            ))}
          </div>
        </div>

        {/* Disliked Ingredients */}
        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2">Disliked Ingredients (comma-separated)</label>
          <input
            type="text"
            value={Array.isArray(preferences?.disliked_ingredients) 
              ? preferences.disliked_ingredients.join(', ')
              : preferences?.disliked_ingredients || ''}
            onChange={(e) => setPreferences({ ...preferences, disliked_ingredients: e.target.value })}
            placeholder="e.g., mushrooms, olives, cilantro"
            className="w-full px-3 py-2 border rounded"
          />
        </div>
      </div>

      <div className="mt-6 flex justify-end space-x-2">
        <button
          onClick={() => setShowPreferences(false)}
          className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
        >
          Cancel
        </button>
        <button
          onClick={savePreferences}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Save Preferences
        </button>
      </div>
    </div>
  );

  // Render meal plan
  const renderMealPlan = () => {
    if (!currentMealPlan) {
      return (
        <div className="text-center py-12 bg-white rounded-lg shadow">
          <h3 className="text-xl font-semibold mb-4">No Active Meal Plan</h3>
          <p className="text-gray-600 mb-6">Generate a meal plan to get started</p>
          
          <div className="mb-6">
            <label className="flex items-center justify-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={useAI}
                onChange={(e) => setUseAI(e.target.checked)}
                className="w-4 h-4 text-purple-600"
              />
              <Sparkles className={`w-5 h-5 ${useAI ? 'text-purple-600' : 'text-gray-400'}`} />
              <span className={`font-medium ${useAI ? 'text-purple-600' : 'text-gray-600'}`}>
                Use AI for personalized recipes
              </span>
            </label>
          </div>
          
          <div className="flex justify-center space-x-4">
            <button
              onClick={() => generateMealPlan('daily')}
              disabled={generating}
              className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center"
            >
              {generating ? 'Generating...' : 'Generate Daily Plan'}
            </button>
            <button
              onClick={() => generateMealPlan('weekly')}
              disabled={generating}
              className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 flex items-center"
            >
              {generating ? 'Generating...' : 'Generate Weekly Plan'}
            </button>
          </div>
        </div>
      );
    }

    const mealsByDay = {};
    meals.forEach(meal => {
      const date = new Date(meal.scheduled_time).toLocaleDateString();
      if (!mealsByDay[date]) {
        mealsByDay[date] = [];
      }
      mealsByDay[date].push(meal);
    });

    return (
      <div>
        {/* Header with controls */}
        <div className="flex justify-between items-center mb-6 bg-white p-4 rounded-lg shadow">
          <div>
            <h3 className="text-xl font-semibold">{currentMealPlan.name}</h3>
            {currentMealPlan.version && (
              <p className="text-sm text-gray-500">Version {currentMealPlan.version}</p>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {/* Add Custom Meal Button */}
            <button
              onClick={() => setShowCustomMealModal(true)}
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
            >
              <Plus className="inline mr-2" size={16} />
              Add Custom Meal
            </button>

            {/* Swap Mode Toggle */}
            <button
              onClick={() => {
                setSwapMode(!swapMode);
                setSelectedMealForSwap(null);
                if (!swapMode) {
                  toast('Swap mode activated - click meals to swap');
                } else {
                  toast('Swap mode deactivated');
                }
              }}
              className={`px-4 py-2 rounded ${swapMode ? 'bg-purple-600 text-white' : 'bg-gray-200 text-gray-700'} hover:opacity-80`}
            >
              <ArrowLeftRight className="inline mr-2" size={16} />
              {swapMode ? 'Cancel Swap' : 'Swap Meals'}
            </button>
            
            {/* AI Toggle */}
            <label className="flex items-center space-x-2 px-4 py-2 bg-gray-100 rounded cursor-pointer hover:bg-gray-200">
              <input
                type="checkbox"
                checked={useAI}
                onChange={(e) => setUseAI(e.target.checked)}
                className="w-4 h-4"
              />
              <Sparkles className={`w-4 h-4 ${useAI ? 'text-purple-600' : 'text-gray-400'}`} />
              <span className="text-sm">Use AI</span>
            </label>
            
            {/* Version History */}
            <button
              onClick={() => setShowVersionHistory(!showVersionHistory)}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded hover:bg-gray-300"
            >
              <History className="inline mr-2" size={16} />
              History
            </button>
            
            {/* Regenerate Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowRegenerateDropdown(!showRegenerateDropdown)}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                <RefreshCw className="inline mr-2" size={16} />
                Regenerate
              </button>
              
              {showRegenerateDropdown && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border z-10">
                  <button
                    onClick={() => generateMealPlan('daily')}
                    disabled={generating}
                    className="w-full px-4 py-2 text-left hover:bg-gray-100 rounded-t-lg"
                  >
                    Daily Plan
                  </button>
                  <button
                    onClick={() => generateMealPlan('weekly')}
                    disabled={generating}
                    className="w-full px-4 py-2 text-left hover:bg-gray-100 rounded-b-lg"
                  >
                    Weekly Plan
                  </button>
                </div>
              )}
            </div>
            
            {/* Shopping List */}
            <button
              onClick={generateShoppingList}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              <ShoppingCart className="inline mr-2" size={16} />
              Shopping List
            </button>
          </div>
        </div>

        {/* Version History Panel */}
        {showVersionHistory && (
          <div className="mb-6 bg-white rounded-lg shadow p-4">
            <div className="flex justify-between items-center mb-3">
              <h4 className="font-semibold flex items-center">
                <History className="mr-2" size={18} />
                Version History
              </h4>
              {mealPlanVersions.length > 0 && (
                <button
                  onClick={async () => {
                    if (window.confirm(`Are you sure you want to clear all ${mealPlanVersions.length} version${mealPlanVersions.length !== 1 ? 's' : ''}? This cannot be undone.`)) {
                      try {
                        const response = await api.delete(`/api/meal-planning/plans/${currentMealPlan.id}/versions`);
                        
                        if (response.data.success) {
                          toast.success(response.data.message);
                          setMealPlanVersions([]);
                        }
                      } catch (error) {
                        console.error('Error clearing version history:', error);
                        toast.error('Failed to clear version history');
                      }
                    }
                  }}
                  className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 flex items-center"
                >
                  <X className="mr-1" size={14} />
                  Clear History
                </button>
              )}
            </div>
            
            {mealPlanVersions.length > 0 ? (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {mealPlanVersions.map(version => (
                  <div key={version.id} className="flex justify-between items-center p-3 bg-gray-50 rounded hover:bg-gray-100">
                    <div>
                      <div className="font-medium">Version {version.version}</div>
                      <div className="text-sm text-gray-600">
                        {new Date(version.created_at).toLocaleString()}
                      </div>
                      {version.description && (
                        <div className="text-xs text-gray-500 mt-1">{version.description}</div>
                      )}
                    </div>
                    <button
                      onClick={() => restoreVersion(version.id)}
                      className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-sm">No version history available yet</p>
            )}
          </div>
        )}
        {/* Meals Grid */}
        <div className="space-y-6">
          {Object.entries(mealsByDay).map(([date, dayMeals]) => {
            // Sort meals in logical order
            const sortedMeals = [...dayMeals].sort((a, b) => {
              const order = { 
                breakfast: 0, 
                'morning snack': 1,
                lunch: 2, 
                'afternoon snack': 3,
                dinner: 4, 
                'evening snack': 5,
                snack: 6 
              };
              
              const getOrder = (meal) => {
                const type = meal.meal_type.toLowerCase();
                if (type.includes('breakfast')) return order.breakfast;
                if (type.includes('lunch')) return order.lunch;
                if (type.includes('dinner')) return order.dinner;
                if (type.includes('snack')) {
                  const hour = new Date(meal.scheduled_time).getHours();
                  if (hour < 11) return order['morning snack'];
                  if (hour < 16) return order['afternoon snack'];
                  return order['evening snack'];
                }
                return order[type] || 999;
              };
              
              return getOrder(a) - getOrder(b);
            });
            
            return (
              <div key={date} className="bg-white rounded-lg shadow p-6">
                <h4 className="font-semibold text-lg mb-4 text-indigo-600">{date}</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {sortedMeals.map(meal => (
                    <div 
                      key={meal.id} 
                      className={`border rounded-lg p-4 hover:shadow-md transition-all cursor-pointer ${
                        swapMode && selectedMealForSwap === meal.id 
                          ? 'ring-2 ring-purple-500 bg-purple-50' 
                          : swapMode 
                            ? 'hover:ring-2 hover:ring-purple-300' 
                            : ''
                      }`}
                      onClick={() => swapMode && initiateSwap(meal.id)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <span className="inline-block px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-600 uppercase font-medium mb-1">
                            {meal.meal_type}
                          </span>
                          <h5 className="font-medium text-gray-900">
                            {meal.recipe?.title || meal.custom_meal?.title || 'Custom Meal'}
                          </h5>
                        </div>
                        {!swapMode && (
                          <div className="flex space-x-1">
                            {meal.recipe && (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    viewRecipeDetails(meal.recipe.id);
                                  }}
                                  className="text-green-600 hover:text-green-800 p-1"
                                  title="View recipe"
                                >
                                  <Eye size={16} />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openPortionInput(meal.recipe);
                                  }}
                                  className="text-blue-600 hover:text-blue-800 p-1"
                                  title="Adjust portions"
                                >
                                  <Edit size={16} />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openSubstituteModal(meal.recipe);
                                  }}
                                  className="text-purple-600 hover:text-purple-800 p-1"
                                  title="Substitute ingredients"
                                >
                                  <ArrowLeftRight size={16} />
                                </button>
                              </>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                generateAlternatives(meal.id);
                              }}
                              className="text-orange-600 hover:text-orange-800 p-1"
                              title="Find alternatives"
                            >
                              <RefreshCw size={16} />
                            </button>
                          </div>
                        )}
                      </div>
                      
                      {meal.nutritional_info && (
                        <div className="bg-gray-50 rounded p-2 text-xs">
                          <div className="grid grid-cols-2 gap-1">
                            <span className="font-medium">{Math.round(meal.nutritional_info.calories)} cal</span>
                            <span>P: {Math.round(meal.nutritional_info.protein)}g</span>
                            <span>C: {Math.round(meal.nutritional_info.carbs)}g</span>
                            <span>F: {Math.round(meal.nutritional_info.fats)}g</span>
                          </div>
                        </div>
                      )}

                      {editingMeal === meal.id && alternatives.length > 0 && (
                        <div className="mt-3 pt-3 border-t">
                          <p className="text-xs font-medium mb-2">Alternative Options:</p>
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {alternatives.map((alt, idx) => (
                              <button
                                key={idx}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateMeal(meal.id, { recipe_id: alt.id });
                                  setEditingMeal(null);
                                  setAlternatives([]);
                                }}
                                className="block w-full text-left text-xs p-2 hover:bg-blue-50 rounded transition-colors"
                              >
                                {alt.title}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // Render recipe search
  const renderRecipeSearch = () => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold">Recipe Search</h3>
          <button
            onClick={generateCustomAIRecipe}
            disabled={loading}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 flex items-center"
          >
            <Sparkles className="mr-2" size={16} />
            Generate AI Recipe
          </button>
        </div>
        
        <div className="flex space-x-2 mb-4">
          <input
            type="text"
            placeholder="Search recipes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && searchRecipes()}
            className="flex-1 px-4 py-2 border rounded-lg"
          />
          <button
            onClick={searchRecipes}
            disabled={loading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            <Search className="inline mr-2" size={16} />
            Search
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">Meal Type</label>
            <select
              value={searchFilters.meal_type}
              onChange={(e) => setSearchFilters({ ...searchFilters, meal_type: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="">All</option>
              <option value="breakfast">Breakfast</option>
              <option value="lunch">Lunch</option>
              <option value="dinner">Dinner</option>
              <option value="snack">Snack</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-1">Max Calories</label>
            <input
              type="number"
              placeholder="e.g., 500"
              value={searchFilters.max_calories}
              onChange={(e) => setSearchFilters({ ...searchFilters, max_calories: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Dietary Tags</label>
            <select
              multiple
              value={searchFilters.dietary_tags}
              onChange={(e) => {
                const selected = Array.from(e.target.selectedOptions, option => option.value);
                setSearchFilters({ ...searchFilters, dietary_tags: selected });
              }}
              className="w-full px-3 py-2 border rounded-lg"
              size="3"
            >
              {DIETARY_RESTRICTIONS.map(tag => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-8">Loading recipes...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recipes.map(recipe => (
            <div key={recipe.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <h4 className="font-semibold">{recipe.title}</h4>
                  {recipe.source === 'ai_generated' && (
                    <span className="inline-block mt-1 px-2 py-1 text-xs rounded-full bg-purple-100 text-purple-600">
                      <Sparkles className="inline w-3 h-3 mr-1" />
                      AI Recipe
                    </span>
                  )}
                </div>
                <div className="flex space-x-1">
                  <button
                    onClick={() => viewRecipeDetails(recipe.id)}
                    className="text-green-600 hover:text-green-800 p-1"
                    title="View details"
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    onClick={() => openSubstituteModal(recipe)}
                    className="text-purple-600 hover:text-purple-800 p-1"
                    title="Substitute ingredients"
                  >
                    <ArrowLeftRight size={16} />
                  </button>
                </div>
              </div>
              
              <p className="text-sm text-gray-600 mb-2 line-clamp-2">{recipe.summary}</p>
              <div className="flex justify-between items-center text-xs text-gray-500 mb-2">
                <span>{recipe.cuisine}</span>
                <span>{recipe.meal}</span>
                <span>{recipe.time} min</span>
              </div>
              {recipe.nutritional_info && (
                <div className="bg-gray-50 rounded p-2 text-xs mb-2">
                  <div className="grid grid-cols-2 gap-1">
                    <span className="font-medium">{Math.round(recipe.nutritional_info.calories)} cal</span>
                    <span>P: {Math.round(recipe.nutritional_info.protein)}g</span>
                    <span>C: {Math.round(recipe.nutritional_info.carbs)}g</span>
                    <span>F: {Math.round(recipe.nutritional_info.fats)}g</span>
                  </div>
                </div>
              )}
              {recipe.dietary_tags && recipe.dietary_tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {recipe.dietary_tags.slice(0, 3).map(tag => (
                    <span key={tag} className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {recipes.length === 0 && !loading && (
        <div className="text-center py-8 text-gray-500">
          No recipes found. Try adjusting your search criteria.
        </div>
      )}
    </div>
  );

  // Render nutrition tracking
  const renderNutritionTracking = () => {
    const targets = {
      calories: preferences?.calorie_target || 2000,
      protein: preferences?.protein_target || 100,
      carbs: preferences?.carbs_target || 250,
      fats: preferences?.fats_target || 70
    };

    const percentages = {
      calories: dailyNutrition.totals?.calories ? 
        Math.round((dailyNutrition.totals.calories / targets.calories) * 100) : 0,
      protein: dailyNutrition.totals?.protein ? 
        Math.round((dailyNutrition.totals.protein / targets.protein) * 100) : 0,
      carbs: dailyNutrition.totals?.carbs ? 
        Math.round((dailyNutrition.totals.carbs / targets.carbs) * 100) : 0,
      fats: dailyNutrition.totals?.fats ? 
        Math.round((dailyNutrition.totals.fats / targets.fats) * 100) : 0
    };

    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-xl font-semibold mb-4">Daily Nutrition Tracking</h3>
        
        <div className="mb-6">
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              fetchDailyNutrition(e.target.value);
            }}
            className="px-4 py-2 border rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="border rounded-lg p-4">
            <h4 className="font-medium mb-2">Calories</h4>
            <div className="text-2xl font-bold mb-2">
              {Math.round(dailyNutrition.totals?.calories || 0)} / {targets.calories}
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all ${
                  percentages.calories > 110 ? 'bg-red-500' : 
                  percentages.calories > 100 ? 'bg-yellow-500' : 
                  percentages.calories > 80 ? 'bg-green-500' : 
                  'bg-blue-500'
                }`}
                style={{ width: `${Math.min(100, percentages.calories)}%` }}
              />
            </div>
            <div className="text-sm text-gray-600 mt-1">
              {percentages.calories}% of target
            </div>
          </div>

          <div className="border rounded-lg p-4">
            <h4 className="font-medium mb-2">Protein</h4>
            <div className="text-2xl font-bold mb-2">
              {Math.round(dailyNutrition.totals?.protein || 0)}g / {targets.protein}g
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-500 h-2 rounded-full transition-all"
                style={{ width: `${Math.min(100, percentages.protein)}%` }}
              />
            </div>
            <div className="text-sm text-gray-600 mt-1">
              {percentages.protein}% of target
            </div>
          </div>

          <div className="border rounded-lg p-4">
            <h4 className="font-medium mb-2">Carbs</h4>
            <div className="text-2xl font-bold mb-2">
              {Math.round(dailyNutrition.totals?.carbs || 0)}g / {targets.carbs}g
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-yellow-500 h-2 rounded-full transition-all"
                style={{ width: `${Math.min(100, percentages.carbs)}%` }}
              />
            </div>
            <div className="text-sm text-gray-600 mt-1">
              {percentages.carbs}% of target
            </div>
          </div>

          <div className="border rounded-lg p-4">
            <h4 className="font-medium mb-2">Fats</h4>
            <div className="text-2xl font-bold mb-2">
              {Math.round(dailyNutrition.totals?.fats || 0)}g / {targets.fats}g
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-purple-500 h-2 rounded-full transition-all"
                style={{ width: `${Math.min(100, percentages.fats)}%` }}
              />
            </div>
            <div className="text-sm text-gray-600 mt-1">
              {percentages.fats}% of target
            </div>
          </div>
        </div>

        {/* Meals Breakdown */}
        {dailyNutrition.meals && dailyNutrition.meals.length > 0 && (
          <div className="border rounded-lg p-4">
            <h4 className="font-medium mb-3">Today's Meals</h4>
            <div className="space-y-2">
              {dailyNutrition.meals.map((meal, index) => (
                <div key={index} className="flex justify-between items-center py-2 border-b last:border-b-0">
                  <div>
                    <span className="font-medium">{meal.recipe_name}</span>
                    <span className="ml-2 text-sm text-gray-500">({meal.meal_type})</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    {meal.nutrition?.calories || 0} cal | 
                    P: {meal.nutrition?.protein || 0}g | 
                    C: {meal.nutrition?.carbs || 0}g | 
                    F: {meal.nutrition?.fats || 0}g
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Render shopping list
  const renderShoppingList = () => {
    if (!shoppingList) {
      return (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <ShoppingCart className="mx-auto mb-4 text-gray-400" size={48} />
          <h3 className="text-xl font-semibold mb-4">No Shopping List</h3>
          <p className="text-gray-600 mb-6">
            Generate a shopping list from your meal plan to get started.
          </p>
          {currentMealPlan && (
            <button
              onClick={generateShoppingList}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700"
              disabled={loading}
            >
              <ShoppingCart className="inline mr-2" size={20} />
              Generate Shopping List
            </button>
          )}
        </div>
      );
    }

    const categoryIcons = {
      proteins: '🥩',
      dairy: '🥛',
      vegetables: '🥬',
      fruits: '🍎',
      grains: '🌾',
      pantry: '🥫',
      nuts: '🥜',
      spices: '🧂',
      other: '📦'
    };

    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-semibold">{shoppingList.name || 'Shopping List'}</h3>
          <div className="flex space-x-2">
            <button
              onClick={generateShoppingList}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              <RefreshCw className="inline mr-2" size={16} />
              Regenerate
            </button>
            <button
              onClick={exportShoppingList}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              Export
            </button>
          </div>
        </div>

        {Object.entries(shoppingList.categorized_items || {}).map(([category, items]) => {
          if (!items || items.length === 0) return null;
          
          return (
            <div key={category} className="mb-6">
              <h4 className="font-semibold text-lg mb-3 flex items-center">
                <span className="text-2xl mr-2">{categoryIcons[category]}</span>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </h4>
              
              <div className="space-y-2">
                {items.map((item, index) => (
                  <div 
                    key={`${category}-${index}`} 
                    className="flex items-center justify-between py-2 px-3 hover:bg-gray-50 rounded-lg transition-colors"
                  >
                    <div className="flex items-center flex-1">
                      <input
                        type="checkbox"
                        checked={item.checked || false}
                        onChange={() => toggleItemChecked(category, index)}
                        className="mr-3 h-5 w-5 text-green-600"
                      />
                      <span className={`font-medium ${item.checked ? 'line-through text-gray-500' : ''}`}>
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="number"
                        value={item.quantity}
                        onChange={(e) => updateItemQuantity(category, index, e.target.value)}
                        className="w-20 px-2 py-1 border rounded"
                        min="0"
                        step="0.1"
                      />
                      <span className="text-sm text-gray-600 w-16">{item.unit}</span>
                      <button
                        onClick={() => removeItem(category, index)}
                        className="text-red-500 hover:text-red-700 p-1"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        
        <div className="bg-gray-100 rounded-lg p-4 mt-6">
          <div className="flex justify-between items-center">
            <span className="font-semibold">Total Items:</span>
            <span>{shoppingList.items?.length || 0}</span>
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="font-semibold">Checked:</span>
            <span>{shoppingList.items?.filter(i => i.checked).length || 0}</span>
          </div>
          <div className="flex justify-between items-center mt-2">
            <span className="font-semibold">Progress:</span>
            <div className="flex-1 mx-4 bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-500 h-2 rounded-full transition-all"
                style={{ 
                  width: `${shoppingList.items?.length > 0 ? 
                    (shoppingList.items.filter(i => i.checked).length / shoppingList.items.length) * 100 : 0}%` 
                }}
              />
            </div>
            <span>
              {shoppingList.items?.length > 0 ? 
                Math.round((shoppingList.items.filter(i => i.checked).length / shoppingList.items.length) * 100) : 0}%
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Back to Dashboard Button */}
      <button
        onClick={() => navigate('/dashboard')}
        className="mb-4 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors flex items-center"
      >
        <ChevronLeft size={20} className="mr-1" />
        Back to Dashboard
      </button>

      {/* Modals with Props */}
      <RecipeModal 
        showRecipeModal={showRecipeModal}
        selectedRecipe={selectedRecipe}
        setShowRecipeModal={setShowRecipeModal}
        setSelectedRecipe={setSelectedRecipe}
      />
      <PortionAdjustmentModal 
        showPortionModal={showPortionModal}
        portionData={portionData}
        setShowPortionModal={setShowPortionModal}
      />
      <PortionInputModal 
        showPortionInput={showPortionInput}
        selectedRecipeForPortion={selectedRecipeForPortion}
        newServingCount={newServingCount}
        setNewServingCount={setNewServingCount}
        setShowPortionInput={setShowPortionInput}
        adjustPortions={adjustPortions}
      />
      <IngredientSubstitutionModal 
        showSubstituteModal={showSubstituteModal}
        selectedRecipeForSub={selectedRecipeForSub}
        selectedIngredient={selectedIngredient}
        substitutionResults={substitutionResults}
        loading={loading}
        setShowSubstituteModal={setShowSubstituteModal}
        substituteIngredient={substituteIngredient}
      />
      <CustomMealModal 
        showCustomMealModal={showCustomMealModal}
        customMealForm={customMealForm}
        setCustomMealForm={setCustomMealForm}
        setShowCustomMealModal={setShowCustomMealModal}
        addCustomMeal={addCustomMeal}
      />
      
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Meal Planning</h1>
        <button
          onClick={() => setShowPreferences(!showPreferences)}
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
        >
          {showPreferences ? 'Hide' : 'Edit'} Preferences
        </button>
      </div>

      {showPreferences && renderPreferencesForm()}

      <div className="mb-6">
        <div className="border-b">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('planner')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'planner'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Meal Planner
            </button>
            <button
              onClick={() => setActiveTab('recipes')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'recipes'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Recipe Search
            </button>
            <button
              onClick={() => setActiveTab('nutrition')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'nutrition'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Nutrition Tracking
            </button>
            <button
              onClick={() => setActiveTab('shopping')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'shopping'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              Shopping List
            </button>
          </nav>
        </div>
      </div>

      <div className="min-h-[500px]">
        {activeTab === 'planner' && renderMealPlan()}
        {activeTab === 'recipes' && renderRecipeSearch()}
        {activeTab === 'nutrition' && renderNutritionTracking()}
        {activeTab === 'shopping' && renderShoppingList()}
      </div>
    </div>
  );
};

export default MealPlanning;