// web/src/pages/PrivacyConsent.js
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import api from "../utils/axiosInstance";

export default function PrivacyConsent() {
  const navigate = useNavigate();
  const location = useLocation();
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Handle OAuth callback tokens if present
    const params = new URLSearchParams(location.search);
    const token = params.get('token');
    const refresh = params.get('refresh');
    
    if (token && refresh) {
      console.log('Processing OAuth tokens in privacy consent...');
      localStorage.setItem('token', decodeURIComponent(token));
      localStorage.setItem('refreshToken', decodeURIComponent(refresh));
      // Clean URL after storing tokens
      window.history.replaceState({}, document.title, '/privacy-consent');
    }
  }, [location]);

  const handleAccept = async () => {
    if (!accepted) {
      setError("You must accept the privacy policy to continue");
      return;
    }

    try {
      await api.post("/auth/accept-privacy", {
        consent: true,
        version: "1.0"
      });
      
      // Check if user needs setup
      const userRes = await api.get("/auth/user/me");
      if (userRes.data.setupComplete) {
        navigate("/dashboard");
      } else {
        navigate("/setup");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save consent");
    }
  };

  const handleDecline = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-3xl w-full p-6">
        <h1 className="text-2xl font-bold mb-4">Privacy Policy & Data Usage Consent</h1>
        
        <div className="bg-gray-50 rounded p-4 mb-4 max-h-96 overflow-y-auto">
          <h2 className="text-lg font-semibold mb-2">Data We Collect</h2>
          <ul className="list-disc list-inside mb-4 space-y-1">
            <li><strong>Account Information:</strong> Email address, authentication credentials</li>
            <li><strong>Health Profile:</strong> Age, gender, height, weight, BMI</li>
            <li><strong>Fitness Data:</strong> Activity levels, exercise preferences, fitness goals</li>
            <li><strong>Dietary Information:</strong> Dietary preferences and restrictions</li>
            <li><strong>Progress Tracking:</strong> Weight history, activity logs, wellness scores</li>
            <li><strong>AI Interactions:</strong> Health insights generated, recommendations provided</li>
          </ul>

          <h2 className="text-lg font-semibold mb-2">How We Use Your Data</h2>
          <ul className="list-disc list-inside mb-4 space-y-1">
            <li><strong>Personalization:</strong> Generate personalized health insights and recommendations</li>
            <li><strong>Progress Tracking:</strong> Monitor your health and fitness progress over time</li>
            <li><strong>AI Processing:</strong> Anonymized data is processed by AI to provide insights</li>
            <li><strong>Service Improvement:</strong> Aggregate, anonymized data may improve our services</li>
            <li><strong>Communication:</strong> Send you important updates about your account</li>
          </ul>

          <h2 className="text-lg font-semibold mb-2">Data Protection</h2>
          <ul className="list-disc list-inside mb-4 space-y-1">
            <li>All data is encrypted in transit using HTTPS</li>
            <li>Personal data is stored securely with encryption at rest</li>
            <li>AI processing uses anonymized data without personal identifiers</li>
            <li>You can export or delete your data at any time</li>
            <li>We never sell your personal data to third parties</li>
          </ul>

          <h2 className="text-lg font-semibold mb-2">Your Rights</h2>
          <ul className="list-disc list-inside mb-4 space-y-1">
            <li>Access and export all your personal data</li>
            <li>Update or correct your information</li>
            <li>Control data sharing preferences</li>
            <li>Request data deletion</li>
            <li>Withdraw consent at any time</li>
          </ul>

          <p className="text-sm text-gray-600 mt-4">
            By accepting, you consent to the collection and processing of your health data 
            as described above. This is necessary to provide you with personalized health 
            insights and track your wellness journey.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-300 text-red-700 px-4 py-2 rounded mb-4">
            {error}
          </div>
        )}

        <div className="mb-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mr-2"
            />
            <span>
              I have read and accept the privacy policy and consent to data collection
            </span>
          </label>
        </div>

        <div className="flex gap-4">
          <button
            onClick={handleAccept}
            className={`flex-1 py-2 px-4 rounded ${
              accepted
                ? "bg-blue-600 hover:bg-blue-700 text-white"
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
            }`}
            disabled={!accepted}
          >
            Accept and Continue
          </button>
          <button
            onClick={handleDecline}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded"
          >
            Decline and Logout
          </button>
        </div>
      </div>
    </div>
  );
}