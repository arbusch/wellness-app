// /web/src/pages/SetupWizard.js
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../utils/axiosInstance";

const totalSteps = 3;

export default function SetupWizard() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    height_cm: "",
    weight_kg: "",
    starting_weight_kg: "",
    target_value: "",
    activity_target_days: 3,
    goal_type: "weight_loss",
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/setup");
        const { profile, setupComplete } = res.data;

        if (setupComplete) {
          navigate("/dashboard");
          return;
        }

        if (profile) {
          setForm((f) => ({
            ...f,
            height_cm: profile.height_cm ?? "",
            weight_kg: profile.weight_kg ?? "",
            starting_weight_kg: profile.starting_weight_kg ?? profile.weight_kg ?? "",
            target_value: profile.target_value ?? profile.weight_kg ?? "",
            activity_target_days: profile.activity_target_days ?? 3,
            goal_type: profile.goal_type || "weight_loss",
          }));
        }
      } catch (err) {
        console.error("Failed to fetch setup profile:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [navigate]);

  const saveStep = async (lastStep = false) => {
    setLoading(true);
    try {
      const payload = {
        ...form,
        height_cm: form.height_cm ? Number(form.height_cm) : null,
        weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
        starting_weight_kg: form.starting_weight_kg ? Number(form.starting_weight_kg) : null,
        target_value: form.target_value ? Number(form.target_value) : null,
        activity_target_days: form.activity_target_days ? Number(form.activity_target_days) : 3,
        last_step: lastStep,
      };

      const res = await api.post("/setup", payload);

      if (res.data.setupComplete) {
        localStorage.setItem("setupCompleted", "true");
        navigate("/dashboard");
      }
    } catch (err) {
      console.error("Failed to save setup step:", err);
    } finally {
      setLoading(false);
    }
  };

  const next = async () => {
    if (step === totalSteps - 1) {
      await saveStep(true); // mark last step
    } else {
      await saveStep(false);
      setStep((s) => s + 1);
    }
  };

  const skip = () => setStep((s) => Math.min(totalSteps - 1, s + 1));

  if (loading) return <div>Loading setup...</div>;

  return (
    <div className="max-w-md mx-auto p-4">
      <h2 className="text-xl font-semibold mb-4">Setup ({step + 1}/{totalSteps})</h2>
      <progress className="w-full mb-4" value={step + 1} max={totalSteps} />

      {step === 0 && (
        <div>
          <p>Let's get your basic info.</p>
          <input
            type="number"
            placeholder="Height (cm)"
            value={form.height_cm}
            onChange={(e) => setForm({ ...form, height_cm: e.target.value })}
            className="block w-full mb-2"
          />
          <input
            type="number"
            placeholder="Weight (kg)"
            value={form.weight_kg}
            onChange={(e) => setForm({ ...form, weight_kg: e.target.value })}
            className="block w-full mb-2"
          />
        </div>
      )}

      {step === 1 && (
        <div>
          <p>What's your goal?</p>
          <select
            value={form.goal_type || "weight_loss"}
            onChange={(e) => setForm({ ...form, goal_type: e.target.value })}
            className="block w-full mb-2"
          >
            <option value="weight_loss">Weight loss</option>
            <option value="muscle_gain">Muscle gain</option>
            <option value="maintenance">Maintenance</option>
          </select>
          <input
            type="number"
            placeholder="Target weight (kg)"
            value={form.target_value}
            onChange={(e) => setForm({ ...form, target_value: e.target.value })}
            className="block w-full mb-2"
          />
        </div>
      )}

      {step === 2 && (
        <div>
          <p>How many activity days per week?</p>
          <input
            type="number"
            min="1"
            max="7"
            value={form.activity_target_days}
            onChange={(e) => setForm({ ...form, activity_target_days: e.target.value })}
            className="block w-full mb-2"
          />
        </div>
      )}

      <div className="flex justify-between">
        <button onClick={skip} disabled={loading} className="text-gray-500">
          Skip
        </button>
        <button onClick={next} disabled={loading} className="bg-indigo-600 px-4 py-2 text-white rounded">
          {step === totalSteps - 1 ? "Finish" : "Next"}
        </button>
      </div>
    </div>
  );
}
