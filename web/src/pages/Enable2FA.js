// src/pages/Enable2FA.js
import { useState, useEffect } from "react";

export default function Enable2FA() {
  const [qrCodeUrl, setQrCodeUrl] = useState(null);
  const [secret, setSecret] = useState(null);
  const [token, setToken] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const accessToken = localStorage.getItem("token");

  useEffect(() => {
    async function fetchQRCode() {
      try {
        const res = await fetch("/auth/enable-2fa", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        });
        const data = await res.json();
        setQrCodeUrl(data.qrCodeUrl);
        setSecret(data.secret);
      } catch (err) {
        setError("Could not load QR code.");
      }
    }

    fetchQRCode();
  }, [accessToken]);

  const handleConfirm = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/auth/confirm-2fa", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({ token }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to confirm 2FA");

      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-6 rounded shadow-md w-96">
        <h2 className="text-xl font-bold mb-4">Enable 2FA</h2>
        {error && <p className="text-red-500 mb-2">{error}</p>}
        {message && <p className="text-green-500 mb-2">{message}</p>}
        {qrCodeUrl && <img src={qrCodeUrl} alt="QR Code" className="mb-4" />}
        <p className="text-sm text-gray-500 mb-2">Secret: {secret}</p>
        <form onSubmit={handleConfirm}>
          <input
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="border p-2 w-full mb-4"
            placeholder="Enter 6-digit code"
          />
          <button className="bg-blue-500 text-white w-full py-2 rounded">Confirm</button>
        </form>
      </div>
    </div>
  );
}
