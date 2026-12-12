"use client";

import React, { useState } from "react";

interface WorkoutSetData {
  id?: string;
  set_order?: number;
  weight_kg?: number | null;
  reps?: number | null;
  rir?: number | null;
  rpe?: number | null;
  notes?: string | null;
  raw_input?: string | null;
  exercise?: {
    name?: string;
    muscle_group?: string | null;
  } | string;
}

interface WorkoutSetWidgetProps {
  actionData: unknown;
  inputArgs?: Record<string, unknown>;
  onDeleted?: (setId: string) => void;
}

export default function WorkoutSetWidget({
  actionData,
  inputArgs,
  onDeleted,
}: WorkoutSetWidgetProps) {
  const [deleted, setDeleted] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [customWeight, setCustomWeight] = useState<number | null>(null);

  // Extract set data from either action result payload or input args
  const rawSet = (actionData as { set?: WorkoutSetData; exercise?: { name?: string; muscle_group?: string } })?.set || (actionData as WorkoutSetData);
  const exerciseObj = (actionData as { exercise?: { name?: string; muscle_group?: string } })?.exercise;
  
  const exerciseName =
    typeof rawSet?.exercise === "string"
      ? rawSet.exercise
      : rawSet?.exercise?.name ||
        exerciseObj?.name ||
        (inputArgs?.exercise as string) ||
        "Workout Set";

  const muscleGroup =
    typeof rawSet?.exercise === "object" && rawSet?.exercise?.muscle_group
      ? rawSet.exercise.muscle_group
      : exerciseObj?.muscle_group || null;

  const setId = rawSet?.id;
  const setOrder = rawSet?.set_order ?? (inputArgs?.set_order as number) ?? 1;
  const initialWeight = rawSet?.weight_kg ?? (inputArgs?.weight_kg as number) ?? null;
  const weight = customWeight !== null ? customWeight : initialWeight;
  const reps = rawSet?.reps ?? (inputArgs?.reps as number) ?? null;
  const rir = rawSet?.rir ?? (inputArgs?.rir as number) ?? null;
  const rawInput = rawSet?.raw_input ?? (inputArgs?.raw_input as string) ?? null;

  // Calculate volume & estimated 1RM (Brzycki formula)
  const volume = (weight ?? 0) * (reps ?? 0);
  const e1RM =
    weight && reps && reps > 0 && reps < 37
      ? Math.round(weight * (36 / (37 - reps)) * 10) / 10
      : null;

  const handleDelete = async () => {
    if (!setId || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/fitness/sets/${setId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleted(true);
        if (onDeleted) onDeleted(setId);
      }
    } catch {
      // ignore
    } finally {
      setDeleting(false);
    }
  };

  const handleAdjustWeight = async (delta: number) => {
    const newW = Math.max(0, Math.round(((weight ?? 0) + delta) * 10) / 10);
    setCustomWeight(newW);
    if (setId) {
      try {
        await fetch(`/api/fitness/sets/${setId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ weight_kg: newW }),
        });
      } catch {
        // silent sync
      }
    }
  };

  if (deleted) {
    return (
      <div className="genui-deleted-banner">
        <span>🗑️ Set deleted from workout</span>
      </div>
    );
  }

  return (
    <div className="genui-card genui-set-card">
      <div className="genui-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span className="genui-icon-badge">🏋️</span>
          <div>
            <strong className="genui-title">{exerciseName}</strong>
            {muscleGroup && (
              <span className="genui-subtitle">{muscleGroup}</span>
            )}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span className="badge badge-cyan" style={{ fontSize: "10px", padding: "2px 6px" }}>
            Set #{setOrder}
          </span>
          {setId && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="genui-delete-btn"
              title="Delete this set"
            >
              {deleting ? "…" : "✕"}
            </button>
          )}
        </div>
      </div>

      {rawInput && (
        <div className="genui-raw-quote">
          &ldquo;{rawInput}&rdquo;
        </div>
      )}

      {/* Metrics Row */}
      <div className="genui-metrics-grid">
        <div className="genui-metric-box">
          <span className="genui-metric-label">Weight</span>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span className="genui-metric-val">
              {weight !== null ? `${weight} kg` : "BW"}
            </span>
            <div className="genui-steppers">
              <button
                type="button"
                className="genui-step-btn"
                onClick={() => handleAdjustWeight(-2.5)}
                title="-2.5kg"
              >
                -
              </button>
              <button
                type="button"
                className="genui-step-btn"
                onClick={() => handleAdjustWeight(+2.5)}
                title="+2.5kg"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div className="genui-metric-box">
          <span className="genui-metric-label">Reps</span>
          <span className="genui-metric-val">
            {reps !== null ? `${reps} reps` : "—"}
          </span>
        </div>

        <div className="genui-metric-box">
          <span className="genui-metric-label">Intensity</span>
          {rir !== null ? (
            <span className="badge badge-green" style={{ fontSize: "11px" }}>
              RIR {rir}
            </span>
          ) : (
            <span className="text-dim" style={{ fontSize: "12px" }}>—</span>
          )}
        </div>

        {volume > 0 && (
          <div className="genui-metric-box">
            <span className="genui-metric-label">Volume</span>
            <span className="font-mono text-muted" style={{ fontSize: "13px", fontWeight: 700 }}>
              {volume.toLocaleString()} kg
            </span>
          </div>
        )}
      </div>

      {/* Footer Details */}
      {e1RM && e1RM > 0 && (
        <div className="genui-footer-pill">
          <span>⚡ Est. 1RM: <strong>{e1RM} kg</strong></span>
          <span className="text-dim">• Stored &amp; Synced to Today&apos;s Workout</span>
        </div>
      )}
    </div>
  );
}
