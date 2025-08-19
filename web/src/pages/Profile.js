import React, { useEffect, useState } from "react";
import axios from "../utils/axiosInstance";

const Profile = () => {
  const [email, setEmail] = useState("");
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [qrCodeUrl, setQrCodeUrl] = useState(null);
  const [twoFAToken, setTwoFAToken] = useState("");
  const [step, setStep] = useState("idle");
  const [error, setError] = useState(null);

  const fetchProfile = async () => {
    try {
      const res = await axios.get("/auth/user/me");
      setEmail(res.data.email);
      setTwoFAEnabled(res.data.two_factor_enabled);
    } catch (err) {
      setError("Failed to fetch profile");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleEnable2FA = async () => {
    try {
      setError(null);
      setStep("enabling");
      const res = await axios.post("/auth/enable-2fa", {});
      setQrCodeUrl(res.data.qrCodeUrl);
      setStep("awaitingConfirmation");
    } catch (err) {
      setError("Failed to start 2FA setup");
      setStep("idle");
    }
  };

  const handleConfirm2FA = async () => {
    try {
      setError(null);
      await axios.post("/auth/confirm-2fa", { token: twoFAToken });
      setTwoFAEnabled(true);
      setStep("idle");
      setQrCodeUrl(null);
      setTwoFAToken("");
    } catch (err) {
      setError("Invalid 2FA code");
    }
  };

  const handleDisable2FA = async () => {
    try {
      setError(null);
      await axios.post("/auth/disable-2fa", {});
      setTwoFAEnabled(false);
      alert("2FA disabled successfully.");
    } catch (err) {
      setError("Failed to disable 2FA");
    }
  };

  return (
    <div className="max-w-lg mx-auto mt-10 p-6 bg-white shadow-lg rounded-xl">
      <h2 className="text-2xl font-semibold mb-4">User Profile</h2>
      {loading ? (
        <p>Loading...</p>
      ) : error ? (
        <p className="text-red-600">{error}</p>
      ) : (
        <>
          <p className="mb-2">
            <strong>Email:</strong> {email}
          </p>
          <p className="mb-4">
            <strong>2FA Status:</strong> {twoFAEnabled ? "Enabled ✅" : "Disabled ❌"}
          </p>

          {!twoFAEnabled && step === "idle" && (
            <button
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              onClick={handleEnable2FA}
            >
              Enable Two-Factor Authentication
            </button>
          )}

          {twoFAEnabled && (
            <button
              className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
              onClick={handleDisable2FA}
            >
              Disable Two-Factor Authentication
            </button>
          )}

          {step === "awaitingConfirmation" && (
            <div className="mt-4">
              <p>
                Scan the QR code with your authenticator app and enter the 6-digit code:
              </p>
              {qrCodeUrl && (
                <img
                  src={qrCodeUrl}
                  alt="2FA QR Code"
                  className="my-4 w-48 h-48"
                />
              )}
              <input
                type="text"
                placeholder="Enter 2FA code"
                value={twoFAToken}
                onChange={(e) => setTwoFAToken(e.target.value)}
                className="border px-3 py-2 rounded w-full mb-2"
              />
              <button
                onClick={handleConfirm2FA}
                className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
              >
                Confirm & Enable 2FA
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Profile;
