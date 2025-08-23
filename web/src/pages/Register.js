// web/src/pages/Register.js
import { useState } from "react";
import { Link } from "react-router-dom";
import { OAuthButtons } from "../components/OAuthButtons";

export default function Register() {
  const [form, setForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [registered, setRegistered] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (form.password !== form.confirmPassword) {
      return setError("Passwords do not match.");
    }

    if (form.password.length < 6) {
      return setError("Password must be at least 6 characters.");
    }

    try {
      const res = await fetch("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Registration failed");
      }

      setMessage("Registered successfully! Please verify your email before logging in.");
      setRegistered(true);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100">
      <div className="bg-white p-8 rounded-xl shadow-lg w-full max-w-md">
        <div className="text-center mb-6">
          <h2 className="text-3xl font-bold text-gray-900">Create Account</h2>
          <p className="text-gray-600 mt-2">Start your wellness journey today</p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}
        
        {message && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-700 text-sm">{message}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              type="email"
              name="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={handleChange}
              disabled={registered}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              type="password"
              name="password"
              placeholder="Create a password (min 6 characters)"
              value={form.password}
              onChange={handleChange}
              disabled={registered}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Confirm Password
            </label>
            <input
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              type="password"
              name="confirmPassword"
              placeholder="Confirm your password"
              value={form.confirmPassword}
              onChange={handleChange}
              disabled={registered}
              required
            />
          </div>

          <button
            type="submit"
            disabled={registered}
            className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${
              registered 
                ? "bg-gray-400 text-white cursor-not-allowed" 
                : "bg-emerald-600 text-white hover:bg-emerald-700"
            }`}
          >
            {registered ? "Check Your Email" : "Create Account"}
          </button>
        </form>

        {/* OAuth Buttons */}
        {!registered && (
          <div className="mt-6">
            <OAuthButtons />
          </div>
        )}

        <div className="mt-6 text-center border-t pt-6">
          <p className="text-gray-600">Already have an account?</p>
          <Link
            to="/login"
            className="inline-block mt-2 px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
          >
            Sign In
          </Link>
        </div>

        {registered && (
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-600">
              Already verified?{" "}
              <Link to="/login" className="text-indigo-600 hover:text-indigo-700 font-medium">
                Go to Login
              </Link>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}