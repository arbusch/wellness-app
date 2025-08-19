// /web/src/pages/Login.js

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../utils/axiosInstance"; // use Axios instance if you have one for auth

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [unverified, setUnverified] = useState(false);
  const [resent, setResent] = useState("");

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

      // Handle 2FA requirement
      if (data.twoFactorRequired) {
        localStorage.setItem("pendingEmail", form.email);
        navigate("/verify-2fa");
        return;
      }

      // Save tokens
      localStorage.setItem("token", data.accessToken);
      if (data.refreshToken) localStorage.setItem("refreshToken", data.refreshToken);

      // Redirect based on setup_complete
      if (data.user?.setupComplete) {
        navigate("/dashboard");
      } else {
        navigate("/setup");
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
      // eslint-disable-next-line no-unused-vars
      const res = await api.post("/auth/resend-verification", { email: form.email });
      setResent("Verification email resent! Check your inbox.");
    } catch (err) {
      setError(err.response?.data?.error || err.message || "Failed to resend");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded shadow-md w-80"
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
        />
        <input
          className="border p-2 w-full mb-4"
          type="password"
          name="password"
          placeholder="Password"
          value={form.password}
          onChange={handleChange}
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

        {unverified && (
          <div className="mt-4">
            <p className="text-sm text-gray-600 mb-2">
              Didn’t get the verification email?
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
            className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded"
          >
            Create Account
          </Link>
        </div>
      </form>
    </div>
  );
}
