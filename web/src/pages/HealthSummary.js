// web/src/pages/HealthSummary.js
import React, { useEffect, useState } from "react";
import api from "../utils/axiosInstance";

function Stat({ label, value, sub }) {
  return (
    <div className="rounded border p-4 bg-white">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="text-2xl font-semibold">{value ?? "—"}</div>
      {sub && <div className="text-xs text-gray-500 mt-1">{sub}</div>}
    </div>
  );
}

export default function HealthSummary() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const res = await api.get("/summary");
        if (!isMounted) return;
        setData(res.data);
      } catch (e) {
        console.error(e);
        setErr(e?.response?.data?.error || "Failed to load summary");
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, []);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-4">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-48 bg-gray-200 rounded" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="h-24 bg-gray-200 rounded" />
            <div className="h-24 bg-gray-200 rounded" />
            <div className="h-24 bg-gray-200 rounded" />
          </div>
          <div className="h-64 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  if (err) {
    return (
      <div className="max-w-5xl mx-auto p-4">
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {err}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { profile, weight, activity, wellness } = data;

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
      <header>
        <h1 className="text-2xl md:text-3xl font-semibold">Health Summary</h1>
        <p className="text-sm text-gray-600">
          A quick snapshot of your weight trend, activity, and wellness scores.
        </p>
      </header>

      {/* Weight snapshot */}
      <section className="space-y-3">
        <h2 className="text-lg font-medium">Weight</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Stat label="Start (kg)" value={weight.startKg} />
          <Stat label="Current (kg)" value={weight.currentKg} />
          <Stat
            label="Change"
            value={
              weight.changeKg == null
                ? "—"
                : `${weight.changeKg > 0 ? "+" : ""}${weight.changeKg} kg`
            }
            sub={
              weight.changePct == null ? null : `${weight.changePct > 0 ? "+" : ""}${weight.changePct}%`
            }
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Stat label="30-day delta" value={
            weight.last30dDeltaKg == null ? "—" : `${weight.last30dDeltaKg > 0 ? "+" : ""}${weight.last30dDeltaKg} kg`
          } />
          <Stat label="Goal (kg)" value={profile.goalKg ?? "—"} />
          <Stat label="Progress to goal" value={
            weight.progressToGoalPct == null ? "—" : `${weight.progressToGoalPct}%`
          } />
        </div>
        <div className="text-sm text-gray-600">
          Trend: <span className="font-medium">{weight.trend}</span> • Entries: {weight.historyCount}
        </div>
      </section>

      {/* Activity */}
      <section className="space-y-3">
        <h2 className="text-lg font-medium">Activity</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Stat label="Last 7d sessions" value={activity.last7d.sessions} sub={`${activity.last7d.daysActive} active days`} />
          <Stat label="Avg session (7d)" value={`${activity.last7d.avgSessionMin} min`} />
          <Stat label="Target days / week" value={profile.activityTargetDays ?? "—"} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Stat label="Last 30d sessions" value={activity.last30d.sessions} sub={`${activity.last30d.daysActive} active days`} />
          <Stat label="Avg session (30d)" value={`${activity.last30d.avgSessionMin} min`} />
          <div className="rounded border p-4 bg-white">
            <div className="text-sm text-gray-500">Most common (30d)</div>
            <div className="text-sm">
              {Object.keys(activity.last30d.byType).length
                ? Object.entries(activity.last30d.byType)
                    .sort((a,b) => b[1] - a[1])
                    .slice(0,3)
                    .map(([k,v]) => `${k} (${v})`)
                    .join(", ")
                : "—"}
            </div>
          </div>
        </div>
      </section>

      {/* Wellness */}
      <section className="space-y-3">
        <h2 className="text-lg font-medium">Wellness</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <Stat label="Latest score" value={wellness.latest ? wellness.latest.score : "—"} />
          <Stat label="Δ last 7d" value={wellness.delta7d == null ? "—" : (wellness.delta7d > 0 ? `+${wellness.delta7d}` : `${wellness.delta7d}`)} />
          <Stat label="Δ last 30d" value={wellness.delta30d == null ? "—" : (wellness.delta30d > 0 ? `+${wellness.delta30d}` : `${wellness.delta30d}`)} />
        </div>
        <div className="text-sm text-gray-600">
          Samples: {wellness.samples} • Averages (7d: {wellness.averageLast7d ?? "—"} vs {wellness.averagePrev7d ?? "—"}), (30d: {wellness.averageLast30d ?? "—"} vs {wellness.averagePrev30d ?? "—"})
        </div>
      </section>
    </div>
  );
}
