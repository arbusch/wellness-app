// web/src/components/MealPlanCalendar.jsx
import React, { useState } from 'react';

export default function MealPlanCalendar({ mealPlan, onMealSwap, onMealRegenerate, onDateSelect }) {
  const [draggedMeal, setDraggedMeal] = useState(null);
  const [selectedMeal, setSelectedMeal] = useState(null);

  // Group meals by date
  const mealsByDate = {};
  mealPlan?.meals?.forEach(meal => {
    const date = new Date(meal.scheduled_time).toISOString().split('T')[0];
    if (!mealsByDate[date]) {
      mealsByDate[date] = [];
    }
    mealsByDate[date].push(meal);
  });

  // Sort meals by time within each day
  Object.keys(mealsByDate).forEach(date => {
    mealsByDate[date].sort((a, b) => 
      new Date(a.scheduled_time) - new Date(b.scheduled_time)
    );
  });

  const handleDragStart = (meal) => {
    setDraggedMeal(meal);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (e, targetMeal) => {
    e.preventDefault();
    if (draggedMeal && targetMeal && draggedMeal.id !== targetMeal.id) {
      onMealSwap(draggedMeal.id, targetMeal.id);
    }
    setDraggedMeal(null);
  };

  const handleDateClick = (dateStr) => {
    // Only call onDateSelect if it's provided as a function
    if (typeof onDateSelect === 'function') {
      onDateSelect(dateStr);
    }
  };

  const getMealTypeIcon = (mealType) => {
    switch (mealType) {
      case 'breakfast': return '🌅';
      case 'lunch': return '☀️';
      case 'dinner': return '🌙';
      case 'snack': return '🍎';
      default: return '🍽️';
    }
  };

  const getMealTypeColor = (mealType) => {
    switch (mealType) {
      case 'breakfast': return 'bg-yellow-50 border-yellow-200';
      case 'lunch': return 'bg-blue-50 border-blue-200';
      case 'dinner': return 'bg-purple-50 border-purple-200';
      case 'snack': return 'bg-green-50 border-green-200';
      default: return 'bg-gray-50 border-gray-200';
    }
  };

  const startDate = new Date(mealPlan?.start_date);
  const endDate = new Date(mealPlan?.end_date);
  const days = [];
  
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    days.push(new Date(d));
  }

  return (
    <div className="space-y-4">
      {/* Week View */}
      <div className="grid grid-cols-1 lg:grid-cols-7 gap-4">
        {days.map((day) => {
          const dateStr = day.toISOString().split('T')[0];
          const dayMeals = mealsByDate[dateStr] || [];
          const dayName = day.toLocaleDateString('en-US', { weekday: 'short' });
          const dayNum = day.getDate();
          
          return (
            <div key={dateStr} className="bg-white rounded-lg border">
              <div 
                className="p-3 bg-gray-50 border-b cursor-pointer hover:bg-gray-100"
                onClick={() => handleDateClick(dateStr)}
              >
                <div className="text-center">
                  <div className="font-semibold">{dayName}</div>
                  <div className="text-sm text-gray-600">{dayNum}</div>
                </div>
              </div>
              
              <div className="p-2 space-y-2 min-h-[200px]">
                {dayMeals.map((meal) => (
                  <div
                    key={meal.id}
                    draggable
                    onDragStart={() => handleDragStart(meal)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, meal)}
                    className={`p-2 rounded cursor-move border ${getMealTypeColor(meal.meal_type)} hover:shadow-md transition-shadow`}
                    onClick={() => setSelectedMeal(meal)}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg">{getMealTypeIcon(meal.meal_type)}</span>
                      <div className="dropdown relative">
                        <button 
                          className="text-gray-400 hover:text-gray-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            // Toggle dropdown visibility
                            const dropdown = e.currentTarget.nextElementSibling;
                            if (dropdown) {
                              dropdown.classList.toggle('hidden');
                            }
                          }}
                        >
                          ⋮
                        </button>
                        <div className="dropdown-content hidden absolute right-0 mt-1 w-32 bg-white rounded shadow-lg z-10">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (typeof onMealRegenerate === 'function') {
                                onMealRegenerate(meal.id);
                              }
                              // Hide dropdown
                              e.currentTarget.parentElement.classList.add('hidden');
                            }}
                            className="block w-full text-left px-3 py-2 text-sm hover:bg-gray-100"
                          >
                            Regenerate
                          </button>
                        </div>
                      </div>
                    </div>
                    <div className="mt-1">
                      <div className="text-xs font-medium text-gray-700 truncate">
                        {meal.recipe?.title || meal.custom_meal?.title || 'Meal'}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {meal.nutritional_info?.calories || 0} cal
                      </div>
                    </div>
                  </div>
                ))}
                
                {dayMeals.length === 0 && (
                  <div className="text-center text-gray-400 text-sm py-8">
                    No meals planned
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Meal Detail */}
      {selectedMeal && (
        <div className="bg-white rounded-lg shadow-lg p-4 mt-4">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-lg font-semibold">
                {selectedMeal.recipe?.title || selectedMeal.custom_meal?.title || 'Meal'}
              </h3>
              <p className="text-sm text-gray-600 mt-1">
                {getMealTypeIcon(selectedMeal.meal_type)} {selectedMeal.meal_type} • 
                {new Date(selectedMeal.scheduled_time).toLocaleString()}
              </p>
            </div>
            <button
              onClick={() => setSelectedMeal(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>
          
          {selectedMeal.nutritional_info && (
            <div className="mt-4 grid grid-cols-4 gap-2">
              <div className="text-center p-2 bg-gray-50 rounded">
                <div className="text-xs text-gray-500">Calories</div>
                <div className="font-semibold">{selectedMeal.nutritional_info.calories}</div>
              </div>
              <div className="text-center p-2 bg-gray-50 rounded">
                <div className="text-xs text-gray-500">Protein</div>
                <div className="font-semibold">{selectedMeal.nutritional_info.protein}g</div>
              </div>
              <div className="text-center p-2 bg-gray-50 rounded">
                <div className="text-xs text-gray-500">Carbs</div>
                <div className="font-semibold">{selectedMeal.nutritional_info.carbs}g</div>
              </div>
              <div className="text-center p-2 bg-gray-50 rounded">
                <div className="text-xs text-gray-500">Fats</div>
                <div className="font-semibold">{selectedMeal.nutritional_info.fats}g</div>
              </div>
            </div>
          )}
          
          {selectedMeal.recipe?.description && (
            <div className="mt-4">
              <h4 className="font-medium mb-2">Description</h4>
              <p className="text-sm text-gray-600">{selectedMeal.recipe.description}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}