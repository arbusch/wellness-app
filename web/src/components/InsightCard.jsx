// web/src/components/InsightCard.jsx
import React, { useState } from "react";
import PriorityChip from "./PriorityChip";

export default function InsightCard({ item }) {
  const [open, setOpen] = useState(false);
  if (!item) return null;

  return (
    <article className="rounded-lg border border-gray-200 p-4 bg-white">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <PriorityChip priority={item.priority} />
            {item.alignsWithGoal === false && (
              <span className="text-xs px-2 py-0.5 rounded bg-red-100 text-red-700">
                May not align with goal
              </span>
            )}
          </div>
          <p className="font-medium">{item.recommendation}</p>
        </div>
        <button
          onClick={() => setOpen((o) => !o)}
          className="text-sm text-indigo-600 hover:underline shrink-0"
        >
          {open ? "Hide details" : "Show details"}
        </button>
      </div>

      {open && (
        <div className="mt-2 text-sm text-gray-700">
          <p className="leading-relaxed">{item.reasoning}</p>
        </div>
      )}
    </article>
  );
}
