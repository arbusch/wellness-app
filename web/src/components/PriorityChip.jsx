// web/src/components/PriorityChip.jsx
import React from "react";

const LABELS = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

export default function PriorityChip({ priority = "low" }) {
  const label = LABELS[priority] || "Low";
  const classes =
    priority === "high"
      ? "bg-red-100 text-red-700 border-red-200"
      : priority === "medium"
      ? "bg-amber-100 text-amber-700 border-amber-200"
      : "bg-emerald-100 text-emerald-700 border-emerald-200";

  return (
    <span className={`text-xs px-2 py-0.5 rounded border inline-block ${classes}`}>
      {label} Priority
    </span>
  );
}