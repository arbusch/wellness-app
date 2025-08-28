// web/src/components/DietaryPreferencesModal.jsx
import React, { useState, useEffect } from 'react';

export default function DietaryPreferencesModal({ preferences, onSave, onClose }) {
  const [formData, setFormData] = useState({
    dietary_restrictions: [],
    allergies: [],
    disliked_ingredients: [],
    cuisine_preferences: [],
    calorie_target: 2000,
    protein_target: 50,
    carbs_target: 250,
    fats_target: 65,
    meals_per_day: 3,
    snacks_per_day: 0
  });

  // Common options for dropdowns
  const dietaryOptions = ['vegan', 'vegetarian', 'pescatarian', 'keto', 'paleo', 'gluten-free', 'dairy-free', 'low-carb', 'low-fat'];
  const allergyOptions = ['nuts', 'peanuts', 'dairy', 'eggs', 'soy', 'wheat', 'shellfish', 'fish', 'sesame'];
  const cuisineOptions = ['Italian', 'Mexican', 'Asian', 'American', 'Mediterranean', 'French', 'Indian', 'Thai', 'Japanese', 'Chinese'];

  useEffect(() => {
    if (preferences) {
      setFormData({
        dietary_restrictions: preferences.dietary_restrictions || [],
        allergies: preferences.allergies || [],
        disliked_ingredients: preferences.disliked_ingredients || [],
        cuisine_preferences: preferences.cuisine_preferences || [],
        calorie_target: preferences.calorie_target || 2000,
        protein_target: preferences.protein_target || 50,
        carbs_target: preferences.carbs_target || 250,
        fats_target: preferences.fats_target || 65,
        meals_per_day: preferences.meals_per_day || 3,
        snacks_per_day: preferences.snacks_per_day || 0
      });
    }
  }, [preferences]);

  const handleCheckboxChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: prev[field].includes(value)
        ? prev[field].filter(item => item !== value)
        : [...prev[field], value]
    }));
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  const calculateMacroCalories = () => {
    const proteinCal = formData.protein_target * 4;
    const carbsCal = formData.carbs_target * 4;
    const fatsCal = formData.fats_target * 9;
    return proteinCal + carbsCal + fatsCal;
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-3xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Dietary Preferences
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Dietary Restrictions */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Dietary Restrictions
              </label>
              <div className="grid grid-cols-3 gap-2">
                {dietaryOptions.map(option => (
                  <label key={option} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.dietary_restrictions.includes(option)}
                      onChange={() => handleCheckboxChange('dietary_restrictions', option)}
                      className="mr-2"
                    />
                    <span className="text-sm capitalize">{option}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Allergies */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Allergies
              </label>
              <div className="grid grid-cols-3 gap-2">
                {allergyOptions.map(option => (
                  <label key={option} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.allergies.includes(option)}
                      onChange={() => handleCheckboxChange('allergies', option)}
                      className="mr-2"
                    />
                    <span className="text-sm capitalize">{option}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Disliked Ingredients */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Disliked Ingredients (comma-separated)
              </label>
              <input
                type="text"
                value={formData.disliked_ingredients.join(', ')}
                onChange={(e) => handleInputChange('disliked_ingredients', 
                  e.target.value.split(',').map(s => s.trim()).filter(s => s)
                )}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="e.g., mushrooms, olives, cilantro"
              />
            </div>

            {/* Cuisine Preferences */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Preferred Cuisines
              </label>
              <div className="grid grid-cols-3 gap-2">
                {cuisineOptions.map(option => (
                  <label key={option} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={formData.cuisine_preferences.includes(option)}
                      onChange={() => handleCheckboxChange('cuisine_preferences', option)}
                      className="mr-2"
                    />
                    <span className="text-sm">{option}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Nutritional Targets */}
            <div>
              <h4 className="font-medium text-gray-700 mb-2">Nutritional Targets</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Daily Calories
                  </label>
                  <input
                    type="number"
                    value={formData.calorie_target}
                    onChange={(e) => handleInputChange('calorie_target', parseInt(e.target.value))}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"
                    min="1200"
                    max="4000"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Protein (g)
                  </label>
                  <input
                    type="number"
                    value={formData.protein_target}
                    onChange={(e) => handleInputChange('protein_target', parseInt(e.target.value))}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"
                    min="0"
                    max="300"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Carbs (g)
                  </label>
                  <input
                    type="number"
                    value={formData.carbs_target}
                    onChange={(e) => handleInputChange('carbs_target', parseInt(e.target.value))}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"
                    min="0"
                    max="500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Fats (g)
                  </label>
                  <input
                    type="number"
                    value={formData.fats_target}
                    onChange={(e) => handleInputChange('fats_target', parseInt(e.target.value))}
                    className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"
                    min="0"
                    max="200"
                  />
                </div>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                Calculated calories from macros: {calculateMacroCalories()} cal
              </p>
            </div>

            {/* Meal Frequency */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Meals per Day
                </label>
                <select
                  value={formData.meals_per_day}
                  onChange={(e) => handleInputChange('meals_per_day', parseInt(e.target.value))}
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="2">2</option>
                  <option value="3">3</option>
                  <option value="4">4</option>
                  <option value="5">5</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Snacks per Day
                </label>
                <select
                  value={formData.snacks_per_day}
                  onChange={(e) => handleInputChange('snacks_per_day', parseInt(e.target.value))}
                  className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="0">0</option>
                  <option value="1">1</option>
                  <option value="2">2</option>
                  <option value="3">3</option>
                </select>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
              >
                Save Preferences
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}