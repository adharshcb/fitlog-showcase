"use client";

import React, { useState } from "react";
import ExerciseVisualizer from "../fitness/exercise-visualizer/ExerciseVisualizer";

interface SetData {
  id?: string;
  set_order?: number;
  weight_kg?: number | null;
  reps?: number | null;
  rir?: number | null;
  exercise?: { name?: string; muscle_group?: string | null } | string;
}

interface MealData {
  meal?: { id?: string; meal_type?: string };
  food_logs?: Array<{ food_name: string; calories?: number; protein_g?: number }>;
  foods?: Array<{ food_name: string; calories?: number; protein_g?: number }>;
}

interface WeightData {
  id?: string;
  metric_type?: string;
  value?: number;
}

interface ToolExecutionPillProps {
  tool: string;
  actionData: unknown;
  inputArgs?: Record<string, unknown>;
  onDeleted?: () => void;
}

export default function ToolExecutionPill({
  tool,
  actionData,
  inputArgs,
  onDeleted,
}: ToolExecutionPillProps) {
  const [deleted, setDeleted] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  if (deleted) {
    return (
      <div className="tool-pill-deleted">
        <span>Log deleted</span>
      </div>
    );
  }

  // ── Explain Exercise Tool Call ──
  if (tool === "explain_exercise") {
    const exName =
      (actionData as { exercise?: string })?.exercise ||
      (inputArgs?.exercise as string) ||
      "Exercise";
    const cues = (actionData as { cues?: string[] })?.cues;

    return (
      <div style={{ marginTop: "8px" }}>
        <ExerciseVisualizer exerciseName={exName} customCues={cues} />
      </div>
    );
  }

  // ── Log Set / Update Set ──
  if (tool === "log_set" || tool === "update_set") {
    const rawSet =
      (actionData as { set?: SetData; exercise?: { name?: string } })?.set ||
      (actionData as SetData);
    const exerciseObj = (actionData as { exercise?: { name?: string } })?.exercise;
    const exName =
      typeof rawSet?.exercise === "string"
        ? rawSet.exercise
        : rawSet?.exercise?.name ||
          exerciseObj?.name ||
          (inputArgs?.exercise as string) ||
          "Exercise";

    const setId = rawSet?.id;
    const setOrder = rawSet?.set_order ?? (inputArgs?.set_order as number) ?? 1;
    const weight = rawSet?.weight_kg ?? (inputArgs?.weight_kg as number) ?? null;
    const reps = rawSet?.reps ?? (inputArgs?.reps as number) ?? null;
    const rir = rawSet?.rir ?? (inputArgs?.rir as number) ?? null;

    const handleDelete = async () => {
      if (!setId || deleting) return;
      setDeleting(true);
      try {
        const res = await fetch(`/api/fitness/sets/${setId}`, { method: "DELETE" });
        if (res.ok) {
          setDeleted(true);
          if (onDeleted) onDeleted();
        }
      } catch {
        // ignore
      } finally {
        setDeleting(false);
      }
    };

    return (
      <div className="tool-pill-stack">
        <div className="tool-pill tool-pill-set">
          <div className="tool-pill-left">
            <span className="tool-pill-tag">SET #{setOrder}</span>
            <strong className="tool-pill-title">{exName}</strong>
            <span className="tool-pill-metric">
              {weight !== null ? `${weight} kg` : "BW"} × {reps !== null ? `${reps} reps` : "—"}
            </span>
            {rir !== null && <span className="tool-pill-rir">RIR {rir}</span>}
          </div>

          <div className="tool-pill-actions">
            <button
              type="button"
              className="tool-pill-guide-btn"
              onClick={() => setShowGuide((prev) => !prev)}
              title="Toggle Animated Form Guide"
            >
              {showGuide ? "Hide Guide" : "Form Guide"}
            </button>
            {setId && (
              <button
                type="button"
                className="tool-pill-delete-btn"
                onClick={handleDelete}
                disabled={deleting}
                title="Undo log"
              >
                {deleting ? "…" : "Undo"}
              </button>
            )}
          </div>
        </div>

        {/* Embedded SVG Visualizer if user clicks Form Guide */}
        {showGuide && (
          <div style={{ marginTop: "6px" }}>
            <ExerciseVisualizer exerciseName={exName} />
          </div>
        )}
      </div>
    );
  }

  // ── Log Meal ──
  if (tool === "log_meal") {
    const rawData = actionData as MealData;
    const mealType = rawData?.meal?.meal_type || (inputArgs?.meal_type as string) || "Meal";
    const foods = rawData?.food_logs || rawData?.foods || (inputArgs?.foods as Array<{ calories?: number; protein_g?: number }>) || [];
    const mealId = rawData?.meal?.id;

    const totalCals = foods.reduce((sum, f) => sum + (f.calories || 0), 0);
    const totalP = Math.round(foods.reduce((sum, f) => sum + (f.protein_g || 0), 0) * 10) / 10;

    const handleDelete = async () => {
      if (!mealId || deleting) return;
      setDeleting(true);
      try {
        const res = await fetch(`/api/fitness/meals/${mealId}`, { method: "DELETE" });
        if (res.ok) {
          setDeleted(true);
          if (onDeleted) onDeleted();
        }
      } catch {
        // ignore
      } finally {
        setDeleting(false);
      }
    };

    return (
      <div className="tool-pill tool-pill-meal">
        <div className="tool-pill-left">
          <span className="tool-pill-tag" style={{ textTransform: "uppercase" }}>{mealType}</span>
          <span className="tool-pill-metric">
            <strong>{totalCals} kcal</strong> • {totalP}g Protein ({foods.length} items)
          </span>
        </div>

        {mealId && (
          <div className="tool-pill-actions">
            <button
              type="button"
              className="tool-pill-delete-btn"
              onClick={handleDelete}
              disabled={deleting}
              title="Undo meal"
            >
              {deleting ? "…" : "Undo"}
            </button>
          </div>
        )}
      </div>
    );
  }

  // ── Log Weight ──
  if (tool === "log_weight") {
    const raw = actionData as WeightData;
    const value = raw?.value ?? (inputArgs?.value as number) ?? 0;
    const metricId = raw?.id;

    const handleDelete = async () => {
      if (!metricId || deleting) return;
      setDeleting(true);
      try {
        const res = await fetch(`/api/fitness/body-metrics?id=${metricId}`, { method: "DELETE" });
        if (res.ok) {
          setDeleted(true);
          if (onDeleted) onDeleted();
        }
      } catch {
        // ignore
      } finally {
        setDeleting(false);
      }
    };

    return (
      <div className="tool-pill tool-pill-weight">
        <div className="tool-pill-left">
          <span className="tool-pill-tag">WEIGHT</span>
          <span className="tool-pill-metric">
            <strong>{value} kg</strong> recorded
          </span>
        </div>

        {metricId && (
          <div className="tool-pill-actions">
            <button
              type="button"
              className="tool-pill-delete-btn"
              onClick={handleDelete}
              disabled={deleting}
              title="Undo weight"
            >
              {deleting ? "…" : "Undo"}
            </button>
          </div>
        )}
      </div>
    );
  }

  return null;
}
