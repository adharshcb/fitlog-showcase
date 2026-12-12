"use client";

import React, { useState } from "react";

interface FoodItem {
  id?: string;
  food_name: string;
  quantity?: number | null;
  unit?: string | null;
  calories?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  fibre_g?: number | null;
  is_estimated?: boolean;
}

interface MealLogData {
  meal?: {
    id?: string;
    meal_type?: string;
    logged_at?: string;
  };
  food_logs?: FoodItem[];
  foods?: FoodItem[];
}

interface MealLogWidgetProps {
  actionData: unknown;
  inputArgs?: Record<string, unknown>;
  onDeleted?: (mealId: string) => void;
}

export default function MealLogWidget({
  actionData,
  inputArgs,
  onDeleted,
}: MealLogWidgetProps) {
  const [deleted, setDeleted] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const rawData = actionData as MealLogData;
  const mealType =
    rawData?.meal?.meal_type ||
    (inputArgs?.meal_type as string) ||
    "Meal";

  const mealId = rawData?.meal?.id;
  const foodLogs: FoodItem[] =
    rawData?.food_logs ||
    rawData?.foods ||
    (inputArgs?.foods as FoodItem[]) ||
    [];

  // Calculate totals
  const totalCals = foodLogs.reduce((sum, f) => sum + (f.calories || 0), 0);
  const totalProtein = Math.round(foodLogs.reduce((sum, f) => sum + (f.protein_g || 0), 0) * 10) / 10;
  const totalCarbs = Math.round(foodLogs.reduce((sum, f) => sum + (f.carbs_g || 0), 0) * 10) / 10;
  const totalFat = Math.round(foodLogs.reduce((sum, f) => sum + (f.fat_g || 0), 0) * 10) / 10;

  // Macro calorie ratios
  const proteinCals = totalProtein * 4;
  const carbsCals = totalCarbs * 4;
  const fatCals = totalFat * 9;
  const macroCalSum = Math.max(1, proteinCals + carbsCals + fatCals);

  const proteinPct = Math.round((proteinCals / macroCalSum) * 100);
  const carbsPct = Math.round((carbsCals / macroCalSum) * 100);
  const fatPct = Math.max(0, 100 - proteinPct - carbsPct);

  const handleDelete = async () => {
    if (!mealId || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/fitness/meals/${mealId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleted(true);
        if (onDeleted) onDeleted(mealId);
      }
    } catch {
      // ignore
    } finally {
      setDeleting(false);
    }
  };

  if (deleted) {
    return (
      <div className="genui-deleted-banner">
        <span>🗑️ Meal log deleted</span>
      </div>
    );
  }

  return (
    <div className="genui-card genui-meal-card">
      {/* Header */}
      <div className="genui-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span className="genui-icon-badge">🥗</span>
          <div>
            <strong className="genui-title" style={{ textTransform: "capitalize" }}>
              {mealType} Logged
            </strong>
            <span className="genui-subtitle">
              {foodLogs.length} item{foodLogs.length !== 1 ? "s" : ""} • AI Macro Estimation
            </span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          <span className="badge badge-amber" style={{ fontSize: "11px", fontWeight: 700 }}>
            {totalCals} kcal
          </span>
          {mealId && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="genui-delete-btn"
              title="Delete this meal"
            >
              {deleting ? "…" : "✕"}
            </button>
          )}
        </div>
      </div>

      {/* Macro Ratio Bar */}
      <div style={{ margin: "10px 0 12px" }}>
        <div className="genui-macro-bar">
          <div
            className="genui-macro-segment genui-macro-p"
            style={{ width: `${proteinPct}%` }}
            title={`Protein: ${totalProtein}g (${proteinPct}%)`}
          />
          <div
            className="genui-macro-segment genui-macro-c"
            style={{ width: `${carbsPct}%` }}
            title={`Carbs: ${totalCarbs}g (${carbsPct}%)`}
          />
          <div
            className="genui-macro-segment genui-macro-f"
            style={{ width: `${fatPct}%` }}
            title={`Fat: ${totalFat}g (${fatPct}%)`}
          />
        </div>

        <div className="genui-macro-legend">
          <span className="genui-legend-item">
            <span className="genui-dot genui-dot-p" />
            <strong>{totalProtein}g</strong> P ({proteinPct}%)
          </span>
          <span className="genui-legend-item">
            <span className="genui-dot genui-dot-c" />
            <strong>{totalCarbs}g</strong> C ({carbsPct}%)
          </span>
          <span className="genui-legend-item">
            <span className="genui-dot genui-dot-f" />
            <strong>{totalFat}g</strong> F ({fatPct}%)
          </span>
        </div>
      </div>

      {/* Itemized Food List */}
      {foodLogs.length > 0 && (
        <div className="genui-food-list">
          {foodLogs.map((item, idx) => (
            <div key={idx} className="genui-food-item">
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span className="genui-bullet">•</span>
                <span style={{ fontWeight: 600, color: "var(--text)" }}>{item.food_name}</span>
                {item.quantity && (
                  <span className="text-dim" style={{ fontSize: "11px" }}>
                    ({item.quantity} {item.unit || "portion"})
                  </span>
                )}
              </div>
              <div className="genui-food-macros">
                <span className="font-mono text-muted">{item.calories || 0} kcal</span>
                <span className="badge badge-cyan" style={{ fontSize: "10px", padding: "1px 5px" }}>
                  {item.protein_g || 0}g P
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer */}
      <div className="genui-footer-pill">
        <span>✅ Stored to Today&apos;s Nutrition &amp; Macro Log</span>
      </div>
    </div>
  );
}
