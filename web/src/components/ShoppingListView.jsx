// web/src/components/ShoppingListView.jsx
import React, { useState } from 'react';
import api from '../utils/axiosInstance';

export default function ShoppingListView({ shoppingList, onGenerateNew }) {
  const [items, setItems] = useState(shoppingList?.items || []);
  const [editMode, setEditMode] = useState(false);

  // Group items by category
  const categorizedItems = {};
  items.forEach(item => {
    const category = item.category || 'Other';
    if (!categorizedItems[category]) {
      categorizedItems[category] = [];
    }
    categorizedItems[category].push(item);
  });

  const handleItemCheck = (itemId) => {
    setItems(items.map(item => {
      // Create unique item identifier
      const uniqueId = `${item.ingredient_id}_${item.name}`;
      return uniqueId === itemId 
        ? { ...item, checked: !item.checked }
        : item;
    }));
  };

  const handleQuantityChange = (itemId, newQuantity) => {
    setItems(items.map(item => {
      const uniqueId = `${item.ingredient_id}_${item.name}`;
      return uniqueId === itemId 
        ? { ...item, quantity: parseFloat(newQuantity) || 0 }
        : item;
    }));
  };

  const handleRemoveItem = (itemId) => {
    setItems(items.filter(item => {
      const uniqueId = `${item.ingredient_id}_${item.name}`;
      return uniqueId !== itemId;
    }));
  };

  const handleSave = async () => {
    if (!shoppingList) return;
    
    try {
      await api.put(`/api/meal-planning/shopping-lists/${shoppingList.id}`, {
        items
      });
      setEditMode(false);
    } catch (err) {
      console.error('Error saving shopping list:', err);
    }
  };

  const getCategoryIcon = (category) => {
    const icons = {
      'dairy': '🥛',
      'protein': '🥩',
      'vegetables': '🥬',
      'fruits': '🍎',
      'grains': '🌾',
      'pantry': '🥫',
      'spices': '🧂',
      'other': '📦'
    };
    return icons[category.toLowerCase()] || '📦';
  };

  const formatQuantity = (quantity, unit) => {
    if (unit === 'gram' && quantity >= 1000) {
      return `${(quantity / 1000).toFixed(1)} kg`;
    }
    if (unit === 'milliliter' && quantity >= 1000) {
      return `${(quantity / 1000).toFixed(1)} L`;
    }
    return `${quantity} ${unit}`;
  };

  if (!shoppingList) {
    return (
      <div className="bg-white rounded-lg shadow p-6 text-center">
        <h3 className="text-lg font-semibold mb-4">No Shopping List</h3>
        <p className="text-gray-600 mb-6">
          Generate a shopping list from your meal plan to get started.
        </p>
        <button
          onClick={onGenerateNew}
          className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
        >
          Generate Shopping List
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow">
      <div className="p-4 border-b">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold">{shoppingList.name}</h3>
          <div className="space-x-2">
            <button
              onClick={() => setEditMode(!editMode)}
              className={`px-4 py-2 rounded ${
                editMode 
                  ? 'bg-gray-600 text-white hover:bg-gray-700' 
                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {editMode ? 'Cancel' : 'Edit'}
            </button>
            {editMode && (
              <button
                onClick={handleSave}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              >
                Save Changes
              </button>
            )}
          </div>
        </div>
        <p className="text-sm text-gray-600 mt-1">
          Generated: {new Date(shoppingList.generated_date || shoppingList.createdAt).toLocaleDateString()}
        </p>
      </div>

      <div className="p-4 space-y-6">
        {Object.entries(categorizedItems).map(([category, categoryItems]) => (
          <div key={category}>
            <h4 className="font-medium text-gray-700 mb-3 flex items-center">
              <span className="text-xl mr-2">{getCategoryIcon(category)}</span>
              {category}
              <span className="ml-2 text-sm text-gray-500">
                ({categoryItems.length} items)
              </span>
            </h4>
            
            <div className="space-y-2">
              {categoryItems.map((item, index) => {
                // Create unique identifier for each item
                const uniqueId = `${item.ingredient_id}_${item.name}`;
                
                return (
                  <div 
                    key={`${category}_${uniqueId}_${index}`}
                    className={`flex items-center justify-between p-2 rounded ${
                      item.checked ? 'bg-gray-50 opacity-50' : 'bg-white hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center flex-1">
                      <input
                        type="checkbox"
                        checked={item.checked || false}
                        onChange={() => handleItemCheck(uniqueId)}
                        className="mr-3 h-4 w-4 text-indigo-600"
                      />
                      <span className={item.checked ? 'line-through' : ''}>
                        {item.name}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      {editMode ? (
                        <>
                          <input
                            type="number"
                            value={item.quantity || ''}
                            onChange={(e) => handleQuantityChange(uniqueId, e.target.value)}
                            className="w-20 px-2 py-1 border rounded text-sm"
                            step="0.1"
                            min="0"
                          />
                          <span className="text-sm text-gray-500">{item.unit}</span>
                          <button
                            onClick={() => handleRemoveItem(uniqueId)}
                            className="text-red-500 hover:text-red-700"
                          >
                            ✕
                          </button>
                        </>
                      ) : (
                        <span className="text-sm text-gray-600">
                          {formatQuantity(item.quantity, item.unit)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="p-4 border-t bg-gray-50">
        <div className="flex justify-between items-center">
          <div>
            <span className="font-medium">Progress: </span>
            <span className="text-gray-600">
              {items.filter(i => i.checked).length} / {items.length} items
            </span>
          </div>
          <div className="w-32 bg-gray-200 rounded-full h-2">
            <div 
              className="bg-green-600 h-2 rounded-full transition-all"
              style={{ 
                width: items.length > 0 
                  ? `${(items.filter(i => i.checked).length / items.length) * 100}%`
                  : '0%'
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}