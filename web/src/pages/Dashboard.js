// web/src/pages/Dashboard.js
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios, { logout } from "../utils/axiosInstance";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    const fetchUser = async () => {
      try {
        const res = await axios.get("/auth/user/me");
        setUser(res.data);

        // Redirect to setup if first time
        if (res.data.firstTimeLogin) {
          navigate("/setup");
        }
      } catch {
        localStorage.removeItem("token");
        localStorage.removeItem("refreshToken");
        navigate("/login");
      }
    };

    fetchUser();
  }, [navigate]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-6 space-y-6">
      <header className="text-center space-y-2">
        <h1 className="text-3xl font-bold text-blue-600">Welcome</h1>
        <p className="text-gray-700">Logged in as: {user.email}</p>
        <p className="text-gray-700">
          2FA Status: {user.two_factor_enabled ? "Enabled" : "Disabled"}
        </p>
      </header>

      <section className="w-full max-w-3xl">
        <h2 className="text-lg font-medium text-gray-800 mb-3">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            className="bg-indigo-600 text-white px-4 py-3 rounded hover:bg-indigo-700"
            onClick={() => navigate("/insights")}
          >
            Go to AI Insights
          </button>

          <button
            className="bg-sky-600 text-white px-4 py-3 rounded hover:bg-sky-700"
            onClick={() => navigate("/summary")}
          >
            View Health Summary
          </button>

          <button
            className="bg-blue-600 text-white px-4 py-3 rounded hover:bg-blue-700"
            onClick={() => navigate("/profile")}
          >
            Go to Profile
          </button>

          <button
            className="bg-emerald-600 text-white px-4 py-3 rounded hover:bg-emerald-700"
            onClick={() => navigate("/setup")}
          >
            Open Setup Wizard
          </button>

          {!user.two_factor_enabled ? (
            <button
              className="bg-violet-600 text-white px-4 py-3 rounded hover:bg-violet-700"
              onClick={() => navigate("/enable-2fa")}
            >
              Enable 2FA
            </button>
          ) : (
            <button
              className="bg-violet-600 text-white px-4 py-3 rounded hover:bg-violet-700"
              onClick={() => navigate("/verify-2fa")}
            >
              Verify 2FA
            </button>
          )}
        </div>
      </section>

      <button
        className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
        onClick={() => logout()}
      >
        Logout
      </button>
    </div>
  );
}