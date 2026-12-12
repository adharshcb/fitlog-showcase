"use client";

import React from "react";
import { CoachingContext } from "@/lib/services/fitness/context";

interface CoachingContextWidgetProps {
  actionData: unknown;
}

export default function CoachingContextWidget({ actionData }: CoachingContextWidgetProps) {
  const context = actionData as CoachingContext;
  if (!context) return null;

  const today = context.today;
  const trainingContext = context.training_context;
  const nextWorkout = trainingContext?.suggested_next_workout_type;
  const lastWorkout = trainingContext?.last_completed_workout;

  return (
    <div className="genui-card genui-context-card">
      <div className="genui-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span className="genui-icon-badge">⚡</span>
          <div>
            <strong className="genui-title">Training &amp; Nutrition Snapshot</strong>
            <span className="genui-subtitle">
              {new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })}
            </span>
          </div>
        </div>
      </div>

      <div className="genui-metrics-grid" style={{ marginTop: "10px" }}>
        {/* Workout Snapshot */}
        <div className="genui-metric-box">
          <span className="genui-metric-label">Today&apos;s Workout</span>
          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
            <span className="genui-metric-val" style={{ fontSize: "15px" }}>
              {today?.workouts?.length ? `${today.workouts[0]?.workout_type || "Workout"} Session` : "Rest / Not Started"}
            </span>
          </div>
          <span className="text-dim" style={{ fontSize: "11px", marginTop: "2px" }}>
            {today?.total_sets || 0} set(s) completed
          </span>
        </div>

        {/* Nutrition Snapshot */}
        <div className="genui-metric-box">
          <span className="genui-metric-label">Calories Today</span>
          <div style={{ display: "flex", alignItems: "baseline", gap: "4px", marginTop: "2px" }}>
            <span className="genui-metric-val" style={{ fontSize: "18px", color: "var(--gold)" }}>
              {today?.nutrition?.total_calories || 0}
            </span>
            <span className="text-dim" style={{ fontSize: "11px" }}>kcal</span>
          </div>
          <span className="text-dim" style={{ fontSize: "11px", marginTop: "2px" }}>
            {today?.nutrition?.total_protein_g || 0}g Protein • {today?.nutrition?.meal_count || 0} meal(s)
          </span>
        </div>
      </div>

      {/* Suggested next workout / PPL split pill */}
      {nextWorkout && (
        <div className="genui-footer-pill" style={{ marginTop: "10px" }}>
          <span>🏋️ Suggested Next in Split: <strong style={{ color: "var(--accent)" }}>{nextWorkout}</strong></span>
          {lastWorkout && (
            <span className="text-dim" style={{ fontSize: "10px" }}>
              (Last: {lastWorkout.workout_type || "Workout"})
            </span>
          )}
        </div>
      )}
    </div>
  );
}
