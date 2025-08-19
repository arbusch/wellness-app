import { useState, useEffect } from "react";

export default function Verify2FA() {
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const storedEmail = localStorage.getItem("pendingEmail");
    if (!storedEmail) {
      window.location.href = "/login";
    } else {
      setEmail(storedEmail);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch("/auth/login/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "2FA failed");

      localStorage.setItem("token", data.accessToken);
      localStorage.removeItem("pendingEmail");
      window.location.href = "/dashboard";
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded shadow-md w-80">
        <h2 className="text-xl font-bold mb-4">Enter 2FA Token</h2>
        {error && <p className="text-red-500 text-sm mb-2">{error}</p>}

        <input
          className="border p-2 w-full mb-4"
          type="text"
          placeholder="Enter 2FA code"
          value={token}
          onChange={(e) => setToken(e.target.value)}
        />
        <button className="bg-blue-500 text-white w-full py-2 rounded">
          Verify
        </button>
      </form>
    </div>
  );
}
