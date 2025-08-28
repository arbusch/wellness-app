// web/src/components/RecipeCard.jsx
import React from 'react';

export default function RecipeCard({ recipe, onSelect }) {
  const getDifficultyColor = (level) => {
    switch (level) {
      case 'easy': return 'text-green-600';
      case 'medium': return 'text-yellow-600';
      case 'hard': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div 
      className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow cursor-pointer"
      onClick={() => onSelect(recipe)}
    >
      {recipe.img && (
        <img 
          src={recipe.img} 
          alt={recipe.title}
          className="w-full h-48 object-cover rounded-t-lg"
        />
      )}
      
      <div className="p-4">
        <h3 className="font-semibold text-lg mb-2">{recipe.title}</h3>
        
        <div className="flex flex-wrap gap-2 mb-3">
          {recipe.dietary_tags?.map((tag) => (
            <span 
              key={tag}
              className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded"
            >
              {tag}
            </span>
          ))}
        </div>
        
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">
          {recipe.summary}
        </p>
        
        <div className="flex justify-between items-center text-sm">
          <div className="flex items-center space-x-3">
            <span className="flex items-center">
              ⏱️ {recipe.time} min
            </span>
            <span className={`flex items-center ${getDifficultyColor(recipe.difficulty_level)}`}>
              📊 {recipe.difficulty_level}
            </span>
          </div>
          <div className="flex items-center space-x-1">
            <span className="text-yellow-500">★</span>
            <span>{recipe.rating?.toFixed(1) || 'N/A'}</span>
          </div>
        </div>
        
        <div className="mt-3 pt-3 border-t grid grid-cols-4 gap-2 text-xs text-center">
          <div>
            <div className="font-semibold">{recipe.nutritional_info?.calories || 0}</div>
            <div className="text-gray-500">cal</div>
          </div>
          <div>
            <div className="font-semibold">{recipe.nutritional_info?.protein || 0}g</div>
            <div className="text-gray-500">protein</div>
          </div>
          <div>
            <div className="font-semibold">{recipe.nutritional_info?.carbs || 0}g</div>
            <div className="text-gray-500">carbs</div>
          </div>
          <div>
            <div className="font-semibold">{recipe.nutritional_info?.fats || 0}g</div>
            <div className="text-gray-500">fats</div>
          </div>
        </div>
      </div>
    </div>
  );
}