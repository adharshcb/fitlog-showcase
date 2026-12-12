"use client";

import { useState, useEffect } from "react";
import { useChat } from "@/app/context/ChatContext";

interface QuickLogSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (msg: string) => void;
  initialMode?: "menu" | "set" | "meal" | "weight";
}

type QuickActionType = "menu" | "set" | "meal" | "weight";

export default function QuickLogSheet({
  isOpen,
  onClose,
  onSuccess,
  initialMode = "menu",
}: QuickLogSheetProps) {
  const [activeMode, setActiveMode] = useState<QuickActionType>(initialMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { toggleMobileChat } = useChat();

  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => {
        setActiveMode(initialMode);
        setError(null);
      });
    }
  }, [isOpen, initialMode]);

  // Set form state
  const [exercise, setExercise] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [reps, setReps] = useState("");
  const [rir, setRir] = useState("");

  // Meal form state
  const [mealType, setMealType] = useState("Lunch");
  const [foodDescription, setFoodDescription] = useState("");
  const [calories, setCalories] = useState("");
  const [proteinG, setProteinG] = useState("");
  const [carbsG, setCarbsG] = useState("");
  const [fatG, setFatG] = useState("");

  // Weight form state
  const [weightValue, setWeightValue] = useState("");
  const [weightNotes, setWeightNotes] = useState("");

  if (!isOpen) return null;

  const handleClose = () => {
    setActiveMode("menu");
    setError(null);
    onClose();
  };

  const handleLogSet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exercise.trim()) {
      setError("Please enter an exercise name");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/fitness/sets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exercise: exercise.trim(),
          weight_kg: weightKg ? parseFloat(weightKg) : null,
          reps: reps ? parseInt(reps) : null,
          rir: rir ? parseInt(rir) : null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.set) {
        onSuccess?.(`Logged set for ${exercise.trim()}!`);
        setExercise("");
        setWeightKg("");
        setReps("");
        setRir("");
        handleClose();
      } else {
        setError(data.error || "Failed to log set");
      }
    } catch {
      setError("Network error logging set");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!foodDescription.trim() || !calories || !proteinG || !carbsG || !fatG) {
      setError("Please enter the food and all macro values");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/fitness/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meal_type: mealType,
          foods: [
            {
              food_name: foodDescription.trim(),
              calories: parseFloat(calories),
              protein_g: parseFloat(proteinG),
              carbs_g: parseFloat(carbsG),
              fat_g: parseFloat(fatG),
            },
          ],
        }),
      });
      const data = await res.json();
      if (res.ok && data.meal) {
        onSuccess?.(`Logged ${mealType}!`);
        setFoodDescription("");
        setCalories("");
        setProteinG("");
        setCarbsG("");
        setFatG("");
        handleClose();
      } else {
        setError(data.error || "Failed to log meal");
      }
    } catch {
      setError("Network error logging meal");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!weightValue.trim()) {
      setError("Please enter your weight");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/fitness/body-metrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metric_type: "weight_kg",
          value: parseFloat(weightValue),
          notes: weightNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.metric) {
        onSuccess?.(`Logged weight: ${weightValue} kg`);
        setWeightValue("");
        setWeightNotes("");
        handleClose();
      } else {
        setError(data.error || "Failed to log weight");
      }
    } catch {
      setError("Network error logging weight");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bottom-sheet-backdrop" onClick={handleClose}>
      <div className="bottom-sheet-container" onClick={(e) => e.stopPropagation()}>
        <div className="bottom-sheet-handle" />

        {/* Header with back or close */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          {activeMode !== "menu" ? (
            <button
              type="button"
              onClick={() => setActiveMode("menu")}
              className="btn btn-ghost btn-xs"
              style={{ display: "flex", alignItems: "center", gap: "4px" }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
              <span>Back</span>
            </button>
          ) : (
            <h3 style={{ fontSize: "17px", fontWeight: "700" }}>Quick Action</h3>
          )}

          <button
            type="button"
            onClick={handleClose}
            style={{
              background: "rgba(255, 255, 255, 0.08)",
              border: "none",
              borderRadius: "50%",
              width: "28px",
              height: "28px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-muted)",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>

        {error && (
          <div
            style={{
              background: "var(--danger-bg)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              color: "var(--danger)",
              padding: "10px 14px",
              borderRadius: "var(--radius-sm)",
              fontSize: "13px",
              marginBottom: "14px",
            }}
          >
            {error}
          </div>
        )}

        {/* ── Main Action Menu ── */}
        {activeMode === "menu" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            <button
              type="button"
              onClick={() => setActiveMode("set")}
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
                padding: "20px 14px",
                background: "var(--surface)",
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "12px",
                  background: "var(--accent-bg)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--accent)",
                }}
              >
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6.5 6.5l11 11" />
                  <path d="M21 3l-3.5 3.5" />
                  <path d="M20.5 7l-4 1" />
                  <path d="M16 3.5l1 4" />
                  <path d="M3 21l3.5-3.5" />
                  <path d="M3.5 17l4-1" />
                  <path d="M8 20.5l-1-4" />
                </svg>
              </div>
              <div>
                <div style={{ fontWeight: "700", fontSize: "14px", color: "var(--text)" }}>Log Set</div>
                <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>Weight, reps & RIR</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveMode("meal")}
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
                padding: "20px 14px",
                background: "var(--surface)",
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "12px",
                  background: "var(--accent-bg)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--accent)",
                }}
              >
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                  <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
                  <line x1="6" y1="1" x2="6" y2="4" />
                  <line x1="10" y1="1" x2="10" y2="4" />
                  <line x1="14" y1="1" x2="14" y2="4" />
                </svg>
              </div>
              <div>
                <div style={{ fontWeight: "700", fontSize: "14px", color: "var(--text)" }}>Log Meal</div>
                <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>Full macro tracking</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveMode("weight")}
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
                padding: "20px 14px",
                background: "var(--surface)",
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "12px",
                  background: "var(--amber-bg)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--amber)",
                }}
              >
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
              </div>
              <div>
                <div style={{ fontWeight: "700", fontSize: "14px", color: "var(--text)" }}>Log Weight</div>
                <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>Daily scale check-in</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                handleClose();
                toggleMobileChat();
              }}
              className="card"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
                padding: "20px 14px",
                background: "var(--surface)",
                cursor: "pointer",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: "12px",
                  background: "var(--purple-bg)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--purple)",
                }}
              >
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
                </svg>
              </div>
              <div>
                <div style={{ fontWeight: "700", fontSize: "14px", color: "var(--text)" }}>AI Voice/Chat</div>
                <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>Natural speech logging</div>
              </div>
            </button>
          </div>
        )}

        {/* ── Mode 1: Log Set ── */}
        {activeMode === "set" && (
          <form onSubmit={handleLogSet}>
            <h3 style={{ fontSize: "17px", fontWeight: "700", marginBottom: "14px" }}>Log Workout Set</h3>
            <div className="form-group">
              <label className="form-label">Exercise Name</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Barbell Bench Press"
                value={exercise}
                onChange={(e) => setExercise(e.target.value)}
                autoFocus
              />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
              <div className="form-group">
                <label className="form-label">Weight (kg)</label>
                <input
                  type="number"
                  step="0.5"
                  className="form-input font-mono"
                  placeholder="80"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Reps</label>
                <input
                  type="number"
                  className="form-input font-mono"
                  placeholder="8"
                  value={reps}
                  onChange={(e) => setReps(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">RIR</label>
                <input
                  type="number"
                  className="form-input font-mono"
                  placeholder="2"
                  value={rir}
                  onChange={(e) => setRir(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" disabled={submitting} className="btn btn-lime btn-full" style={{ marginTop: "10px" }}>
              {submitting ? "Saving..." : "✓ Save Set"}
            </button>
          </form>
        )}

        {/* ── Mode 2: Log Meal ── */}
        {activeMode === "meal" && (
          <form onSubmit={handleLogMeal}>
            <h3 style={{ fontSize: "17px", fontWeight: "700", marginBottom: "14px" }}>Log Meal</h3>
            <div className="form-group">
              <label className="form-label">Meal Type</label>
              <select className="form-select" value={mealType} onChange={(e) => setMealType(e.target.value)}>
                <option value="Breakfast">Breakfast</option>
                <option value="Lunch">Lunch</option>
                <option value="Dinner">Dinner</option>
                <option value="Snack">Snack</option>
                <option value="Pre-Workout">Pre-Workout</option>
                <option value="Post-Workout">Post-Workout</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Food Item / Description</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. 200g Chicken Breast with Rice"
                value={foodDescription}
                onChange={(e) => setFoodDescription(e.target.value)}
                autoFocus
              />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div className="form-group">
                <label className="form-label">Calories (kcal)</label>
                <input
                  type="number"
                  className="form-input font-mono"
                  placeholder="550"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Protein (g)</label>
                <input
                  type="number"
                  className="form-input font-mono"
                  placeholder="45"
                  value={proteinG}
                  onChange={(e) => setProteinG(e.target.value)}
                />
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div className="form-group">
                <label className="form-label">Carbohydrates (g)</label>
                <input type="number" className="form-input font-mono" placeholder="60" value={carbsG} onChange={(e) => setCarbsG(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Fat (g)</label>
                <input type="number" className="form-input font-mono" placeholder="18" value={fatG} onChange={(e) => setFatG(e.target.value)} />
              </div>
            </div>
            <button type="submit" disabled={submitting} className="btn btn-lime btn-full" style={{ marginTop: "10px" }}>
              {submitting ? "Saving..." : "✓ Save Meal"}
            </button>
          </form>
        )}

        {/* ── Mode 3: Log Weight ── */}
        {activeMode === "weight" && (
          <form onSubmit={handleLogWeight}>
            <h3 style={{ fontSize: "17px", fontWeight: "700", marginBottom: "14px" }}>Log Body Weight</h3>
            <div className="form-group">
              <label className="form-label">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                className="form-input font-mono"
                placeholder="e.g. 78.4"
                value={weightValue}
                onChange={(e) => setWeightValue(e.target.value)}
                autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label">Notes (Optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Fasted morning scale"
                value={weightNotes}
                onChange={(e) => setWeightNotes(e.target.value)}
              />
            </div>
            <button type="submit" disabled={submitting} className="btn btn-lime btn-full" style={{ marginTop: "10px" }}>
              {submitting ? "Saving..." : "✓ Record Weight"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
