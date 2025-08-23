// web/src/pages/RateLimitTest.js
import React, { useState, useEffect } from 'react';
import api from '../utils/axiosInstance';

export default function RateLimitTest() {
  const [testResults, setTestResults] = useState({
    general: { requests: 0, limited: false, remaining: 60, resetTime: null },
    ai: { requests: 0, limited: false, remaining: 10, resetTime: null },
    auth: { requests: 0, limited: false, remaining: 5, resetTime: null },
    export: { requests: 0, limited: false, remaining: 5, resetTime: null }
  });

  const [logs, setLogs] = useState([]);
  const [testing, setTesting] = useState(false);

  // Add log entry
  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [{
      message,
      type,
      timestamp,
      id: Date.now()
    }, ...prev].slice(0, 50)); // Keep last 50 logs
  };

  // Update test result
  const updateResult = (endpoint, update) => {
    setTestResults(prev => ({
      ...prev,
      [endpoint]: { ...prev[endpoint], ...update }
    }));
  };

  // Test General Rate Limit (60/min)
  const testGeneralLimit = async () => {
    addLog('🚀 Starting General Rate Limit Test (60 req/min)', 'info');
    setTesting(true);
    
    let successCount = 0;
    let limitHit = false;

    for (let i = 1; i <= 65; i++) {
      try {
        const response = await api.get('/health');
        successCount++;
        
        // Check headers
        const remaining = response.headers['ratelimit-remaining'];
        if (remaining !== undefined) {
          updateResult('general', { 
            requests: i, 
            remaining: parseInt(remaining) 
          });
        }
        
        addLog(`✅ Request ${i}: Success (Remaining: ${remaining})`, 'success');
      } catch (error) {
        if (error.response?.status === 429) {
          limitHit = true;
          updateResult('general', { 
            limited: true, 
            resetTime: error.response.data.retryAfter 
          });
          addLog(`🚫 Request ${i}: Rate Limited!`, 'error');
          break;
        } else {
          addLog(`❌ Request ${i}: ${error.message}`, 'error');
        }
      }
      
      // Small delay to make it visible
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    addLog(`Test Complete: ${successCount} successful, Rate limit ${limitHit ? 'HIT ✓' : 'NOT hit ✗'}`, limitHit ? 'success' : 'warning');
    setTesting(false);
  };

  // Test AI Rate Limit (10/min)
  const testAILimit = async () => {
    addLog('🤖 Starting AI Rate Limit Test (10 req/min)', 'info');
    setTesting(true);
    
    let successCount = 0;
    let limitHit = false;

    for (let i = 1; i <= 12; i++) {
      try {
        await api.post('/ai/insight', {
          userData: {
            goals: { type: 'weight_loss' },
            dietaryRestrictions: []
          },
          type: 'general'
        });
        successCount++;
        updateResult('ai', { requests: i, remaining: 10 - i });
        addLog(`✅ AI Request ${i}: Success`, 'success');
      } catch (error) {
        if (error.response?.status === 429) {
          limitHit = true;
          updateResult('ai', { 
            limited: true, 
            resetTime: error.response.data.retryAfter 
          });
          addLog(`🚫 AI Request ${i}: Rate Limited!`, 'error');
          break;
        } else if (error.response?.status === 401) {
          addLog(`⚠️ AI Request ${i}: Not authenticated`, 'warning');
          break;
        } else {
          addLog(`❌ AI Request ${i}: ${error.message}`, 'error');
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    addLog(`AI Test Complete: ${successCount} successful, Rate limit ${limitHit ? 'HIT ✓' : 'NOT hit'}`, limitHit ? 'success' : 'warning');
    setTesting(false);
  };

  // Test Auth Rate Limit (5/15min)
  const testAuthLimit = async () => {
    addLog('🔐 Starting Auth Rate Limit Test (5 attempts/15min)', 'info');
    setTesting(true);
    
    let attempts = 0;
    let limitHit = false;

    for (let i = 1; i <= 7; i++) {
      try {
        await api.post('/auth/login', {
          email: 'test@test.com',
          password: 'wrong-password'
        });
        attempts++;
        updateResult('auth', { requests: i });
        addLog(`⚠️ Auth Attempt ${i}: Failed login (expected)`, 'warning');
      } catch (error) {
        if (error.response?.status === 429) {
          limitHit = true;
          updateResult('auth', { 
            limited: true, 
            resetTime: error.response.data.retryAfter 
          });
          addLog(`🚫 Auth Attempt ${i}: Rate Limited!`, 'error');
          break;
        } else if (error.response?.status === 401) {
          attempts++;
          updateResult('auth', { requests: i, remaining: 5 - i });
          addLog(`❌ Auth Attempt ${i}: Invalid credentials (expected)`, 'info');
        } else {
          addLog(`❌ Auth Attempt ${i}: ${error.message}`, 'error');
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    addLog(`Auth Test Complete: ${attempts} attempts, Rate limit ${limitHit ? 'HIT ✓' : 'NOT hit'}`, limitHit ? 'success' : 'warning');
    setTesting(false);
  };

  // Test Export Rate Limit (5/hour)
  const testExportLimit = async () => {
    addLog('📦 Starting Export Rate Limit Test (5 exports/hour)', 'info');
    setTesting(true);
    
    let successCount = 0;
    let limitHit = false;

    for (let i = 1; i <= 7; i++) {
      try {
        await api.get('/export');
        successCount++;
        updateResult('export', { requests: i, remaining: 5 - i });
        addLog(`✅ Export ${i}: Success`, 'success');
      } catch (error) {
        if (error.response?.status === 429) {
          limitHit = true;
          updateResult('export', { 
            limited: true, 
            resetTime: error.response.data.retryAfter 
          });
          addLog(`🚫 Export ${i}: Rate Limited!`, 'error');
          break;
        } else if (error.response?.status === 401) {
          addLog(`⚠️ Export ${i}: Not authenticated`, 'warning');
          break;
        } else {
          addLog(`❌ Export ${i}: ${error.message}`, 'error');
        }
      }
      
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    addLog(`Export Test Complete: ${successCount} successful, Rate limit ${limitHit ? 'HIT ✓' : 'NOT hit'}`, limitHit ? 'success' : 'warning');
    setTesting(false);
  };

  // Rapid fire test - make requests as fast as possible
  const rapidFireTest = async () => {
    addLog('💥 Rapid Fire Test - Making 100 requests ASAP!', 'info');
    setTesting(true);
    
    const promises = [];
    let successCount = 0;
    let rateLimitCount = 0;

    // Fire 100 requests simultaneously
    for (let i = 1; i <= 100; i++) {
      promises.push(
        api.get('/health')
          .then(() => {
            successCount++;
            return 'success';
          })
          .catch(error => {
            if (error.response?.status === 429) {
              rateLimitCount++;
              return 'limited';
            }
            return 'error';
          })
      );
    }

    const results = await Promise.all(promises);
    
    addLog(`🏁 Rapid Fire Complete:`, 'info');
    addLog(`   ✅ Successful: ${successCount}`, 'success');
    addLog(`   🚫 Rate Limited: ${rateLimitCount}`, 'error');
    addLog(`   Expected: ~60 successful, ~40 rate limited`, 'info');
    
    updateResult('general', { 
      requests: 100, 
      limited: rateLimitCount > 0,
      remaining: Math.max(0, 60 - successCount)
    });
    
    setTesting(false);
  };

  // Reset counters
  const resetAll = () => {
    setTestResults({
      general: { requests: 0, limited: false, remaining: 60, resetTime: null },
      ai: { requests: 0, limited: false, remaining: 10, resetTime: null },
      auth: { requests: 0, limited: false, remaining: 5, resetTime: null },
      export: { requests: 0, limited: false, remaining: 5, resetTime: null }
    });
    setLogs([]);
    addLog('🔄 Counters reset', 'info');
  };

  // Format time remaining
  const formatTimeRemaining = (resetTime) => {
    if (!resetTime) return '';
    const now = Date.now();
    const reset = new Date(resetTime).getTime();
    const seconds = Math.max(0, Math.ceil((reset - now) / 1000));
    
    if (seconds === 0) return 'Ready!';
    if (seconds < 60) return `${seconds}s`;
    
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}m ${secs}s`;
  };

  // Auto-update timers
  useEffect(() => {
    const interval = setInterval(() => {
      setTestResults(prev => ({ ...prev })); // Force re-render for timer updates
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">🧪 Rate Limit Testing Dashboard</h1>
        
        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* General Limit Card */}
          <div className={`bg-white rounded-lg shadow p-4 ${testResults.general.limited ? 'border-2 border-red-500' : ''}`}>
            <h3 className="font-semibold text-lg mb-2">General API</h3>
            <p className="text-gray-600 text-sm mb-2">60 req/minute</p>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Requests:</span>
                <span className="font-mono">{testResults.general.requests}</span>
              </div>
              <div className="flex justify-between">
                <span>Remaining:</span>
                <span className="font-mono">{testResults.general.remaining}</span>
              </div>
              {testResults.general.limited && (
                <div className="text-red-600 font-semibold">
                  🚫 LIMITED - {formatTimeRemaining(testResults.general.resetTime)}
                </div>
              )}
            </div>
          </div>

          {/* AI Limit Card */}
          <div className={`bg-white rounded-lg shadow p-4 ${testResults.ai.limited ? 'border-2 border-red-500' : ''}`}>
            <h3 className="font-semibold text-lg mb-2">AI Insights</h3>
            <p className="text-gray-600 text-sm mb-2">10 req/minute</p>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Requests:</span>
                <span className="font-mono">{testResults.ai.requests}</span>
              </div>
              <div className="flex justify-between">
                <span>Remaining:</span>
                <span className="font-mono">{testResults.ai.remaining}</span>
              </div>
              {testResults.ai.limited && (
                <div className="text-red-600 font-semibold">
                  🚫 LIMITED - {formatTimeRemaining(testResults.ai.resetTime)}
                </div>
              )}
            </div>
          </div>

          {/* Auth Limit Card */}
          <div className={`bg-white rounded-lg shadow p-4 ${testResults.auth.limited ? 'border-2 border-red-500' : ''}`}>
            <h3 className="font-semibold text-lg mb-2">Authentication</h3>
            <p className="text-gray-600 text-sm mb-2">5 attempts/15min</p>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Attempts:</span>
                <span className="font-mono">{testResults.auth.requests}</span>
              </div>
              <div className="flex justify-between">
                <span>Remaining:</span>
                <span className="font-mono">{Math.max(0, testResults.auth.remaining)}</span>
              </div>
              {testResults.auth.limited && (
                <div className="text-red-600 font-semibold">
                  🚫 LIMITED - {formatTimeRemaining(testResults.auth.resetTime)}
                </div>
              )}
            </div>
          </div>

          {/* Export Limit Card */}
          <div className={`bg-white rounded-lg shadow p-4 ${testResults.export.limited ? 'border-2 border-red-500' : ''}`}>
            <h3 className="font-semibold text-lg mb-2">Data Export</h3>
            <p className="text-gray-600 text-sm mb-2">5 exports/hour</p>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>Exports:</span>
                <span className="font-mono">{testResults.export.requests}</span>
              </div>
              <div className="flex justify-between">
                <span>Remaining:</span>
                <span className="font-mono">{Math.max(0, testResults.export.remaining)}</span>
              </div>
              {testResults.export.limited && (
                <div className="text-red-600 font-semibold">
                  🚫 LIMITED - {formatTimeRemaining(testResults.export.resetTime)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Test Controls */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Test Controls</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            <button
              onClick={testGeneralLimit}
              disabled={testing}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
            >
              Test General
            </button>
            <button
              onClick={testAILimit}
              disabled={testing}
              className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
            >
              Test AI
            </button>
            <button
              onClick={testAuthLimit}
              disabled={testing}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              Test Auth
            </button>
            <button
              onClick={testExportLimit}
              disabled={testing}
              className="px-4 py-2 bg-orange-600 text-white rounded hover:bg-orange-700 disabled:opacity-50"
            >
              Test Export
            </button>
            <button
              onClick={rapidFireTest}
              disabled={testing}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
            >
              💥 Rapid Fire
            </button>
            <button
              onClick={resetAll}
              className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
            >
              Reset All
            </button>
          </div>
          
          {testing && (
            <div className="mt-4 p-3 bg-yellow-100 border border-yellow-400 rounded">
              <p className="text-yellow-800">⏳ Test in progress... Please wait...</p>
            </div>
          )}
        </div>

        {/* Activity Log */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold">Activity Log</h2>
            <button
              onClick={() => setLogs([])}
              className="text-sm text-gray-600 hover:text-gray-800"
            >
              Clear Log
            </button>
          </div>
          
          <div className="h-96 overflow-y-auto border rounded p-3 bg-gray-50">
            {logs.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No activity yet. Click a test button to start!</p>
            ) : (
              <div className="space-y-1">
                {logs.map(log => (
                  <div
                    key={log.id}
                    className={`flex items-start gap-2 text-sm font-mono ${
                      log.type === 'error' ? 'text-red-600' :
                      log.type === 'success' ? 'text-green-600' :
                      log.type === 'warning' ? 'text-yellow-600' :
                      'text-gray-700'
                    }`}
                  >
                    <span className="text-gray-400">{log.timestamp}</span>
                    <span>{log.message}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="font-semibold text-blue-900 mb-2">📝 How to Test:</h3>
          <ol className="list-decimal list-inside space-y-1 text-blue-800">
            <li>Click any test button to trigger requests to that endpoint</li>
            <li>Watch the status cards update in real-time</li>
            <li>When a rate limit is hit, you'll see the card turn red</li>
            <li>The "Rapid Fire" button sends 100 requests instantly to test concurrent limiting</li>
            <li>Wait for the reset timer to expire before testing again</li>
            <li>Check the activity log for detailed request/response information</li>
          </ol>
        </div>
      </div>
    </div>
  );
}