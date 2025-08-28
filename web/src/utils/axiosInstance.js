// web/src/utils/axiosInstance.js
import axios from "axios";

// Use relative URLs to work with the proxy configuration
// The proxy in package.json will forward these to http://localhost:4000
const axiosInstance = axios.create({
  baseURL: "/",  // Use relative URL to work with proxy
  withCredentials: true,
});

// Token helpers
function getAccessToken() {
  return localStorage.getItem("token");
}
function setAccessToken(t) {
  if (t) localStorage.setItem("token", t);
  else localStorage.removeItem("token");
}
function getRefreshToken() {
  return localStorage.getItem("refreshToken");
}
function setRefreshToken(t) {
  if (t) localStorage.setItem("refreshToken", t);
  else localStorage.removeItem("refreshToken");
}

// Rate limit state management
const rateLimitState = {
  endpoints: new Map(), // Track rate limit state per endpoint
  isLimited: (url) => {
    const state = rateLimitState.endpoints.get(url);
    if (!state) return false;
    return state.resetTime > Date.now();
  },
  setLimit: (url, resetTime) => {
    rateLimitState.endpoints.set(url, { resetTime, hitAt: Date.now() });
  },
  clearLimit: (url) => {
    rateLimitState.endpoints.delete(url);
  },
  getRemainingTime: (url) => {
    const state = rateLimitState.endpoints.get(url);
    if (!state) return 0;
    const remaining = Math.max(0, state.resetTime - Date.now());
    return Math.ceil(remaining / 1000); // Return seconds
  }
};

// Attach Authorization on requests
axiosInstance.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  // Check if endpoint is rate limited
  const endpoint = config.url;
  if (rateLimitState.isLimited(endpoint)) {
    const remaining = rateLimitState.getRemainingTime(endpoint);
    const error = new Error(`Rate limited. Please wait ${remaining} seconds.`);
    error.isRateLimited = true;
    error.endpoint = endpoint;
    error.retryAfter = remaining;
    return Promise.reject(error);
  }
  
  return config;
});

// Single-flight refresh handling
let isRefreshing = false;
let refreshPromise = null;
const refreshSubscribers = [];

function subscribeTokenRefresh(cb) {
  refreshSubscribers.push(cb);
}
function onRefreshed(newToken) {
  refreshSubscribers.forEach((cb) => cb(newToken));
  refreshSubscribers.length = 0;
}

async function performRefresh() {
  const rt = getRefreshToken();
  if (!rt) {
    console.log('No refresh token available, redirecting to login');
    window.location.href = "/login";
    throw new Error("No refresh token");
  }
  
  try {
    // Use relative URL for refresh endpoint
    const res = await axios.post("/auth/refresh", { refreshToken: rt }, { withCredentials: true });
    const newAccessToken = res?.data?.accessToken;
    const newRefreshToken = res?.data?.refreshToken;
    
    if (!newAccessToken) {
      throw new Error("Refresh did not return accessToken");
    }
    
    setAccessToken(newAccessToken);
    if (newRefreshToken) setRefreshToken(newRefreshToken);
    
    return newAccessToken;
  } catch (error) {
    console.error('Token refresh failed:', error);
    setAccessToken(null);
    setRefreshToken(null);
    window.location.href = "/login";
    throw error;
  }
}

// Response interceptor for 401 and 429 handling
axiosInstance.interceptors.response.use(
  (res) => {
    // Clear rate limit if request succeeded
    if (res.config?.url) {
      rateLimitState.clearLimit(res.config.url);
    }
    return res;
  },
  async (err) => {
    const original = err?.config;
    const status = err?.response?.status;

    // Handle rate limiting (429)
    if (status === 429) {
      const errorData = err.response.data;
      const resetTime = errorData.retryAfter ? new Date(errorData.retryAfter).getTime() : Date.now() + 60000;
      
      // Store rate limit info
      if (original?.url) {
        rateLimitState.setLimit(original.url, resetTime);
      }
      
      // Enhanced error object for UI
      const rateLimitError = new Error(errorData.error || 'Rate limit exceeded');
      rateLimitError.isRateLimited = true;
      rateLimitError.response = err.response;
      rateLimitError.retryAfter = resetTime;
      rateLimitError.endpoint = original?.url;
      
      // Dispatch custom event for global handling
      window.dispatchEvent(new CustomEvent('rateLimitExceeded', {
        detail: {
          endpoint: original?.url,
          retryAfter: resetTime,
          message: errorData.error
        }
      }));
      
      return Promise.reject(rateLimitError);
    }

    // Handle authentication (401)
    if (status === 401 && !original?._retry) {
      // Don't try to refresh on refresh endpoint itself
      if (original?.url?.includes("/auth/refresh")) {
        setAccessToken(null);
        setRefreshToken(null);
        window.location.href = "/login";
        return Promise.reject(err);
      }

      // Don't retry if we don't have a refresh token
      const rt = getRefreshToken();
      if (!rt) {
        console.log('No refresh token, redirecting to login');
        window.location.href = "/login";
        return Promise.reject(err);
      }

      original._retry = true;

      if (!isRefreshing) {
        isRefreshing = true;
        refreshPromise = performRefresh()
          .then((token) => {
            onRefreshed(token);
            return token;
          })
          .catch((e) => {
            setAccessToken(null);
            setRefreshToken(null);
            window.location.href = "/login";
            throw e;
          })
          .finally(() => {
            isRefreshing = false;
            refreshPromise = null;
          });
      }

      return new Promise((resolve) => {
        subscribeTokenRefresh((token) => {
          original.headers = original.headers || {};
          original.headers.Authorization = `Bearer ${token}`;
          resolve(axiosInstance(original));
        });
      });
    }

    return Promise.reject(err);
  }
);

// Helper functions
export function logout() {
  setAccessToken(null);
  setRefreshToken(null);
  rateLimitState.endpoints.clear();
  window.location.href = "/login";
}

export function isEndpointRateLimited(endpoint) {
  return rateLimitState.isLimited(endpoint);
}

export function getRateLimitRemaining(endpoint) {
  return rateLimitState.getRemainingTime(endpoint);
}

export function clearRateLimits() {
  rateLimitState.endpoints.clear();
}

// Global rate limit event listener setup
export function setupRateLimitListener(callback) {
  const handler = (event) => callback(event.detail);
  window.addEventListener('rateLimitExceeded', handler);
  return () => window.removeEventListener('rateLimitExceeded', handler);
}

export default axiosInstance;