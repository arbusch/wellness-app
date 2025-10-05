// web/src/components/RecipeDisplay.js
import React, { useState, useEffect } from 'react';
import { Clock, Users, ChefHat, Flame } from 'lucide-react';
import api from '../utils/api';

const RecipeDisplay = ({ recipeId }) => {
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (recipeId) {
      fetchRecipe();
    }
  }, [recipeId]);

  const fetchRecipe = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get(`/api/meal-planning/recipes/${recipeId}`);
      setRecipe(response.data);
    } catch (err) {
      console.error('Error fetching recipe:', err);
      setError('Failed to load recipe');
    } finally {
      setLoading(false);
    }
  };

  const parseIngredients = (ingredients) => {
    if (!ingredients) return [];
    if (typeof ingredients === 'string') {
      try {
        return JSON.parse(ingredients);
      } catch {
        return [];
      }
    }
    return ingredients;
  };

  const parsePreparation = (preparation) => {
    if (!preparation) return [];
    if (typeof preparation === 'string') {
      try {
        return JSON.parse(preparation);
      } catch {
        return [];
      }
    }
    return preparation;
  };

  const parseDietaryTags = (tags) => {
    if (!tags) return [];
    if (typeof tags === 'string') {
      try {
        return JSON.parse(tags);
      } catch {
        return [];
      }
    }
    return tags;
  };

  const parseNutrition = (nutrition) => {
    if (!nutrition) return { calories: 0, protein: 0, carbs: 0, fats: 0 };
    if (typeof nutrition === 'string') {
      try {
        return JSON.parse(nutrition);
      } catch {
        return { calories: 0, protein: 0, carbs: 0, fats: 0 };
      }
    }
    return nutrition;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No recipe selected</p>
      </div>
    );
  }

  const ingredients = parseIngredients(recipe.ingredients);
  const preparation = parsePreparation(recipe.preparation);
  const dietaryTags = parseDietaryTags(recipe.dietary_tags);
  const nutrition = parseNutrition(recipe.nutritional_info);

  const totalNutrients = nutrition.protein + nutrition.carbs + nutrition.fats;
  const macroPercentages = {
    protein: totalNutrients > 0 ? Math.round((nutrition.protein * 4 / (nutrition.calories || 1)) * 100) : 0,
    carbs: totalNutrients > 0 ? Math.round((nutrition.carbs * 4 / (nutrition.calories || 1)) * 100) : 0,
    fats: totalNutrients > 0 ? Math.round((nutrition.fats * 9 / (nutrition.calories || 1)) * 100) : 0
  };

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">{recipe.title}</h1>
        <p className="text-gray-600 mb-4">{recipe.summary}</p>
        
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center">
            <Clock className="w-4 h-4 mr-1" />
            <span>{recipe.time} min</span>
          </div>
          <div className="flex items-center">
            <Users className="w-4 h-4 mr-1" />
            <span>{recipe.servings} servings</span>
          </div>
          <div className="flex items-center">
            <ChefHat className="w-4 h-4 mr-1" />
            <span>{recipe.difficulty_level}</span>
          </div>
          <div className="flex items-center">
            <span>Cuisine: <strong>{recipe.cuisine}</strong></span>
          </div>
        </div>

        {/* Dietary tags */}
        {dietaryTags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {dietaryTags.map((tag, index) => (
              <span
                key={index}
                className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Two column layout */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Ingredients */}
        <div>
          <h2 className="text-xl font-semibold mb-3">Ingredients</h2>
          <ul className="space-y-2">
            {ingredients.map((ing, index) => (
              <li key={index} className="flex items-start">
                <span className="text-blue-600 mr-2">•</span>
                <span>
                  <strong>{ing.name}</strong>
                  {ing.quantity && ` ${ing.quantity}`}
                  {ing.unit && ` ${ing.unit}`}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Nutritional Information */}
        <div>
          <h2 className="text-xl font-semibold mb-3">Nutritional Information</h2>
          
          {/* Calories */}
          <div className="text-center mb-4">
            <div className="text-4xl font-bold text-blue-600">{nutrition.calories}</div>
            <div className="text-gray-600">Calories</div>
          </div>

          {/* Macronutrient Distribution */}
          <div className="mb-4">
            <h3 className="text-sm font-semibold mb-2">Macronutrient Distribution</h3>
            <div className="flex h-6 rounded-full overflow-hidden">
              {macroPercentages.protein > 0 && (
                <div 
                  className="bg-blue-500 flex items-center justify-center text-xs text-white"
                  style={{ width: `${macroPercentages.protein}%` }}
                >
                  {macroPercentages.protein > 10 && 'Protein'}
                </div>
              )}
              {macroPercentages.carbs > 0 && (
                <div 
                  className="bg-green-500 flex items-center justify-center text-xs text-white"
                  style={{ width: `${macroPercentages.carbs}%` }}
                >
                  {macroPercentages.carbs > 10 && 'Carbs'}
                </div>
              )}
              {macroPercentages.fats > 0 && (
                <div 
                  className="bg-yellow-500 flex items-center justify-center text-xs text-white"
                  style={{ width: `${macroPercentages.fats}%` }}
                >
                  {macroPercentages.fats > 10 && 'Fats'}
                </div>
              )}
            </div>
            <div className="flex justify-between mt-2 text-xs">
              <span>Protein {macroPercentages.protein}%</span>
              <span>Carbs {macroPercentages.carbs}%</span>
              <span>Fats {macroPercentages.fats}%</span>
            </div>
          </div>

          {/* Macro Details */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-blue-50 rounded p-2">
              <div className="font-semibold text-blue-600">Protein</div>
              <div className="text-xl font-bold">{nutrition.protein}g</div>
              <div className="text-xs text-gray-600">{nutrition.protein * 4} cal</div>
            </div>
            <div className="bg-green-50 rounded p-2">
              <div className="font-semibold text-green-600">Carbs</div>
              <div className="text-xl font-bold">{nutrition.carbs}g</div>
              <div className="text-xs text-gray-600">{nutrition.carbs * 4} cal</div>
            </div>
            <div className="bg-yellow-50 rounded p-2">
              <div className="font-semibold text-yellow-600">Fats</div>
              <div className="text-xl font-bold">{nutrition.fats}g</div>
              <div className="text-xs text-gray-600">{nutrition.fats * 9} cal</div>
            </div>
          </div>

          {/* Nutritional Values Chart */}
          <div className="mt-4">
            <h3 className="text-sm font-semibold mb-2">Nutritional Values</h3>
            <div className="space-y-2">
              {['Calories', 'Protein', 'Carbs', 'Fats'].map((nutrient) => {
                const value = nutrition[nutrient.toLowerCase()] || 0;
                const max = nutrient === 'Calories' ? 600 : 100;
                const percentage = (value / max) * 100;
                
                return (
                  <div key={nutrient} className="flex items-center">
                    <div className="w-20 text-xs">{nutrient}</div>
                    <div className="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                      <div 
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                      />
                    </div>
                    <div className="text-xs w-16 text-right">
                      {value}{nutrient === 'Calories' ? '' : 'g'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Preparation Steps */}
      <div className="mb-6">
        <h2 className="text-xl font-semibold mb-3">Preparation Steps</h2>
        <ol className="space-y-3">
          {preparation.map((step, index) => (
            <li key={index} className="flex">
              <span className="flex-shrink-0 w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-semibold mr-3">
                {index + 1}
              </span>
              <div className="flex-1">
                <p className="text-gray-700">
                  {typeof step === 'string' ? step : step.description || step.step}
                </p>
                {step.ingredients && (
                  <p className="text-sm text-gray-500 mt-1">Using: {step.ingredients}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* Daily Values */}
      <div className="border-t pt-4">
        <h3 className="text-sm font-semibold mb-2">% Daily Values*</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
          <div>Calories <strong>{Math.round((nutrition.calories / 2000) * 100)}%</strong></div>
          <div>Protein <strong>{Math.round((nutrition.protein / 50) * 100)}%</strong></div>
          <div>Carbohydrates <strong>{Math.round((nutrition.carbs / 300) * 100)}%</strong></div>
          <div>Fats <strong>{Math.round((nutrition.fats / 65) * 100)}%</strong></div>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          *Percent Daily Values are based on a 2,000 calorie diet
        </p>
      </div>
    </div>
  );
};

export default RecipeDisplay;