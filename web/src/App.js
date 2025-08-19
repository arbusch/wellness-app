import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Dashboard from "./pages/Dashboard";
import AIInsights from "./pages/AIInsights";
import Verify2FA from "./pages/Verify2FA";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Enable2FA from "./pages/Enable2FA";
import Profile from "./pages/Profile";
import VerifiedSuccess from './pages/VerifiedSuccess';
import VerifiedFailed from './pages/VerifiedFailed';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import HealthSummary from './pages/HealthSummary';
import SetupWizard from './pages/SetupWizard';


function App() {
  return (
    <Router>
      <Routes>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/insights" element={<AIInsights />} />
        <Route path="/verify-2fa" element={<Verify2FA />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/enable-2fa" element={<Enable2FA />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/" element={<Login />} />
        <Route path="/verified-success" element={<VerifiedSuccess />} />
        <Route path="/verified-failed" element={<VerifiedFailed />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/summary" element={<HealthSummary />} />
        <Route path="/setup" element={<SetupWizard />} />
      </Routes>
    </Router>
  );
}

export default App;
