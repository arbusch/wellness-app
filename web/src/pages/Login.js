// web/src/pages/Login.js
import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import api from "../utils/axiosInstance";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [unverified, setUnverified] = useState(false);
  const [resent, setResent] = useState("");

  useEffect(() => {
    // Handle OAuth callback error
    const params = new URLSearchParams(location.search);
    const oauthError = params.get('error');

    if (oauthError === 'oauth_failed') {
      setError('OAuth login failed. Please try again.');
    } else if (oauthError === 'no_user') {
      setError('OAuth authentication failed. No user data received.');
    } else if (oauthError === 'no_token') {
      setError('OAuth authentication failed. No token received.');
    }
  }, [location]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setUnverified(false);
    setResent("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setUnverified(false);
    setResent("");

    try {
      const res = await api.post("/auth/login", form);
      const data = res.data;

      // Handle email unverified
      if (data.emailUnverified) {
        setUnverified(true);
        return;
      }

      // Handle OAuth-only account
      if (data.oauth_provider) {
        setError(data.error);
        return;
      }

      // Handle 2FA requirement
      if (data.twoFactorRequired) {
        localStorage.setItem("pendingEmail", form.email);
        navigate("/verify-2fa");
        return;
      }

      // Save tokens
      localStorage.setItem("token", data.accessToken);
      if (data.refreshToken) localStorage.setItem("refreshToken", data.refreshToken);

      // Check privacy consent
      if (!data.user?.privacyConsentGiven) {
        navigate("/privacy-consent");
      } else if (!data.user?.setupComplete) {
        navigate("/setup");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      console.error("Login error:", err);
      setError(err.response?.data?.error || err.message || "Login failed");
    }
  };

  const handleResend = async () => {
    setError("");
    setResent("");

    try {
      await api.post("/auth/resend-verification", { email: form.email });
      setResent("Verification email resent! Check your inbox.");
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Failed to resend");
    }
  };

  const handleOAuthLogin = (provider) => {
    // Use relative URL or environment variable
    const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';
    window.location.href = `${API_URL}/auth/${provider}`;
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded shadow-md w-96"
      >
        <h2 className="text-xl font-bold mb-4">Login</h2>

        {error && <p className="text-red-500 text-sm mb-2">{error}</p>}
        {resent && <p className="text-green-600 text-sm mb-2">{resent}</p>}

        <input
          className="border p-2 w-full mb-2"
          type="email"
          name="email"
          placeholder="Email"
          value={form.email}
          onChange={handleChange}
          required
        />
        <input
          className="border p-2 w-full mb-4"
          type="password"
          name="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
          required
        />

        <Link
          to="/forgot-password"
          className="text-sm text-blue-500 hover:underline mt-2 text-center block"
        >
          Forgot your password?
        </Link>

        <button className="bg-blue-500 text-white w-full py-2 rounded mt-2">
          Login
        </button>

        <div className="my-4 flex items-center">
          <hr className="flex-1 border-gray-300" />
          <span className="px-3 text-gray-500 text-sm">OR</span>
          <hr className="flex-1 border-gray-300" />
        </div>

        <button
          type="button"
          onClick={() => handleOAuthLogin('google')}
          className="w-full mb-2 py-2 px-4 border border-gray-300 rounded bg-white hover:bg-gray-50 flex items-center justify-center"
        >
          <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Continue with Google
        </button>

        <button
          type="button"
          onClick={() => handleOAuthLogin('github')}
          className="w-full py-2 px-4 border border-gray-300 rounded bg-gray-900 hover:bg-gray-800 text-white flex items-center justify-center"
        >
          <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
          </svg>
          Continue with GitHub
        </button>

        {unverified && (
          <div className="mt-4">
            <p className="text-sm text-gray-600 mb-2">
              Didn't get the verification email?
            </p>
            <button
              type="button"
              onClick={handleResend}
              className="bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded w-full"
            >
              Resend Verification Email
            </button>
          </div>
        )}

        <div className="mt-4 text-center">
          <p className="text-gray-600 mb-2">Don't have an account?</p>
          <Link
            to="/register"
            className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded inline-block"
          >
            Create Account
          </Link>
        </div>
      </form>
    </div>
  );
}