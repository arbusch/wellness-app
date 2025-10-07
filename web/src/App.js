// web/src/App.js - Updated version with meal planning
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import EnhancedDashboard from "./pages/EnhancedDashboard";
import EnhancedAIInsights from "./pages/EnhancedAIInsights";
import EnhancedHealthSummary from "./pages/EnhancedHealthSummary";
import MealPlanning from "./pages/MealPlanning";
import Verify2FA from "./pages/Verify2FA";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Enable2FA from "./pages/Enable2FA";
import Profile from "./pages/Profile";
import VerifiedSuccess from './pages/VerifiedSuccess';
import VerifiedFailed from './pages/VerifiedFailed';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import SetupWizard from './pages/SetupWizard';
import PrivacyConsent from './pages/PrivacyConsent';
import PrivacySettings from './pages/PrivacySettings';
import RateLimitTest from './pages/RateLimitTest';
import OAuthCallback from './pages/OAuthCallback';
import { LogWeight, LogActivity } from './pages/LogForms';
import Assistant from './pages/Assistant';

function App() {
  return (
    <Router>
      <Routes>
        {/* Main app pages */}
        <Route path="/dashboard" element={<EnhancedDashboard />} />
        <Route path="/insights" element={<EnhancedAIInsights />} />
        <Route path="/summary" element={<EnhancedHealthSummary />} />
        <Route path="/meal-planning" element={<MealPlanning />} />
        
        {/* Authentication routes */}
        <Route path="/verify-2fa" element={<Verify2FA />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/enable-2fa" element={<Enable2FA />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/" element={<Login />} />
        <Route path="/assistant" element={<Assistant />} />  {/* ✅ NEW */}

        
        {/* Privacy routes */}
        <Route path="/privacy-consent" element={<PrivacyConsent />} />
        <Route path="/privacy-settings" element={<PrivacySettings />} />
        
        {/* OAuth callback */}
        <Route path="/oauth/callback" element={<OAuthCallback />} />
        
        {/* Verification routes */}
        <Route path="/verified-success" element={<VerifiedSuccess />} />
        <Route path="/verified-failed" element={<VerifiedFailed />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        
        {/* Setup and logging */}
        <Route path="/setup" element={<SetupWizard />} />
        <Route path="/weights" element={<LogWeight />} />
        <Route path="/activities" element={<LogActivity />} />
        
        {/* Testing */}
        <Route path="/rate-limit-test" element={<RateLimitTest />} />
      </Routes>
    </Router>
  );
}

export default App;