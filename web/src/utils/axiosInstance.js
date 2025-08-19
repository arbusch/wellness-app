import axios from "axios";

const axiosInstance = axios.create({
  baseURL: "/",
  withCredentials: true, // so refresh token cookie is sent (if you switch to cookies later)
});

// Token helpers (kept as you had them)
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

// Attach Authorization on requests
axiosInstance.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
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
  // Keep your current refresh contract: POST /auth/refresh with { refreshToken }
  const rt = getRefreshToken();
  if (!rt) throw new Error("No refresh token");
  const res = await axios.post("/auth/refresh", { refreshToken: rt }, { withCredentials: true });
  const newAccessToken = res?.data?.accessToken;
  const newRefreshToken = res?.data?.refreshToken; // if your backend returns a new one; optional
  if (!newAccessToken) throw new Error("Refresh did not return accessToken");
  setAccessToken(newAccessToken);
  if (newRefreshToken) setRefreshToken(newRefreshToken);
  return newAccessToken;
}

// 401 handler with queueing
axiosInstance.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err?.config;
    const status = err?.response?.status;

    if (status !== 401 || original?._retry) {
      return Promise.reject(err);
    }
    if (original?.url?.includes("/auth/refresh")) {
      // Don't retry refresh itself
      return Promise.reject(err);
    }

    original._retry = true;

    // If not already refreshing, start it
    if (!isRefreshing) {
      isRefreshing = true;
      refreshPromise = performRefresh()
        .then((token) => {
          onRefreshed(token);
          return token;
        })
        .catch((e) => {
          // Clear tokens and redirect to login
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

    // Queue this request until refresh completes
    const newToken = await new Promise((resolve, reject) => {
      subscribeTokenRefresh((token) => resolve(token));
    });

    // Update the Authorization header and retry
    original.headers = original.headers || {};
    original.headers.Authorization = `Bearer ${newToken}`;
    return axiosInstance(original);
  }
);

export function logout() {
  setAccessToken(null);
  setRefreshToken(null);
  window.location.href = "/login";
}

export default axiosInstance;