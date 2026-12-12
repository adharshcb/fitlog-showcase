"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import ActivityRings from "./components/charts/ActivityRings";
import Toast from "./components/ui/Toast";
import QuickLogSheet from "./components/ui/QuickLogSheet";
import CoachBriefCard from "./components/dashboard/CoachBriefCard";
import { CoachingContext } from "@/lib/services/fitness/context";

export default function TodayDashboard() {
  const [context, setContext] = useState<CoachingContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [toast, setToast] = useState({ msg: "", type: "success" as "success" | "error", show: false });
  const router = useRouter();

  useEffect(() => {
    let active = true;
    async function loadContext() {
      try {
        const res = await fetch("/api/fitness/context");
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (!res.ok) throw new Error("Failed to load context");
        const data: CoachingContext = await res.json();
        if (active) {
          setContext(data);
        }
      } catch {
        if (active) {
          setToast({ msg: "Could not load fitness metrics", type: "error", show: true });
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadContext();
    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return (
      <div className="dash-animate-in" style={{ padding: "40px 16px", textAlign: "center" }}>
        <div className="card" style={{ padding: "40px 20px" }}>
          <div className="pulse-dot" style={{ margin: "0 auto 16px auto", width: "14px", height: "14px" }} />
          <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>Syncing athletic metrics...</p>
        </div>
      </div>
    );
  }

  const today = context?.today;
  const nutrition = today?.nutrition;
  const workouts = today?.workouts || [];
  const trainingContext = context?.training_context;
  const activeSession = workouts.find((w) => !w.ended_at) || (workouts.length > 0 ? workouts[0] : null);
  const latestWeight = context?.latest_weight?.value;
  const todaySetsCount = today?.total_sets || 0;

  // Compute total calories & protein
  const totalCalories = nutrition?.total_calories || 0;
  const totalProtein = nutrition?.total_protein_g || 0;
  const totalCarbs = nutrition?.total_carbs_g || 0;
  const totalFat = nutrition?.total_fat_g || 0;

  const dateFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="dash-animate-in" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* ── Top Athletic Greeting Header ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <div style={{ fontSize: "12px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "6px" }}>
            <span className="pulse-dot" />
            <span>{dateFormatted}</span>
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: "800", marginTop: "2px", letterSpacing: "-0.03em" }}>
            Daily Performance
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setQuickLogOpen(true)}
          className="btn btn-lime btn-sm"
          style={{ display: "flex", alignItems: "center", gap: "5px" }}
        >
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          <span>Log</span>
        </button>
      </div>

      {/* ── 1. Apple-Style Activity Rings ── */}
      <ActivityRings
        calories={{ current: totalCalories, target: 2400 }}
        protein={{ current: totalProtein, target: 160 }}
        sets={{ current: todaySetsCount, target: 16 }}
      />

      <CoachBriefCard />

      {/* ── 2. Live Workout Session Widget (Hevy / WHOOP Style) ── */}
      <div className="card" style={{ borderLeft: "3px solid var(--accent)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: "var(--accent-bg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--accent)",
              }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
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
              <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--text)" }}>
                {activeSession?.workout_type ? `${activeSession.workout_type} Session` : "Training Session"}
              </div>
              <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                {workouts.length > 0 ? `${todaySetsCount} sets logged today` : `Target next: ${trainingContext?.suggested_next_workout_type || "Push"}`}
              </div>
            </div>
          </div>

          <Link href="/workouts" className="btn btn-secondary btn-xs">
            View All →
          </Link>
        </div>

        {/* Set list if active session has sets */}
        {activeSession && activeSession.workout_sets && activeSession.workout_sets.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginBottom: "12px" }}>
            {activeSession.workout_sets.slice(-3).map((s) => (
              <div
                key={s.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 12px",
                  background: "rgba(255, 255, 255, 0.03)",
                  borderRadius: "var(--radius-sm)",
                  fontSize: "13px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "var(--accent)" }}>#{s.set_order}</span>
                  <span style={{ fontWeight: "600" }}>{s.exercises?.name || "Exercise"}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontFamily: "var(--font-mono)", fontSize: "12px" }}>
                  <span style={{ fontWeight: "700", color: "var(--text)" }}>{s.weight_kg} kg</span>
                  <span style={{ color: "var(--text-muted)" }}>× {s.reps}</span>
                  {s.rir !== null && <span className="badge badge-lime" style={{ fontSize: "10px", padding: "1px 5px" }}>RIR {s.rir}</span>}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ fontSize: "12px", color: "var(--text-secondary)", marginBottom: "12px" }}>
            No sets recorded yet today. Hit the Log button or tell ChatGPT to track your lift.
          </p>
        )}

        <div style={{ display: "flex", gap: "8px" }}>
          <button
            type="button"
            onClick={() => setQuickLogOpen(true)}
            className="btn btn-lime btn-sm btn-full"
          >
            + Add Set
          </button>
          <Link href="/workouts" className="btn btn-secondary btn-sm" style={{ flexShrink: 0 }}>
            Session History
          </Link>
        </div>
      </div>

      {/* ── 3. Nutrition & Macro Progress Card ── */}
      <div className="card" style={{ borderLeft: "3px solid var(--cyan)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div
              style={{
                width: "28px",
                height: "28px",
                borderRadius: "8px",
                background: "var(--cyan-bg)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--cyan)",
              }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
                <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
              </svg>
            </div>
            <div>
              <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--text)" }}>Nutrition & Fuel</div>
              <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                {nutrition?.meal_count || 0} meals logged today
              </div>
            </div>
          </div>

          <Link href="/nutrition" className="btn btn-secondary btn-xs">
            All Meals →
          </Link>
        </div>

        {/* Macro Bars Grid */}
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "12px" }}>
          {/* Protein */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "3px" }}>
              <span style={{ fontWeight: "600", color: "var(--cyan)" }}>Protein</span>
              <span style={{ fontFamily: "var(--font-mono)", color: "var(--text)" }}>
                {Math.round(totalProtein)} / 160g
              </span>
            </div>
            <div style={{ height: "6px", background: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${Math.min((totalProtein / 160) * 100, 100)}%`,
                  background: "var(--cyan)",
                  borderRadius: "3px",
                  transition: "width 0.6s ease",
                }}
              />
            </div>
          </div>

          {/* Carbs */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "3px" }}>
              <span style={{ fontWeight: "600", color: "var(--success)" }}>Carbohydrates</span>
              <span style={{ fontFamily: "var(--font-mono)", color: "var(--text)" }}>
                {Math.round(totalCarbs)} / 250g
              </span>
            </div>
            <div style={{ height: "6px", background: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${Math.min((totalCarbs / 250) * 100, 100)}%`,
                  background: "var(--success)",
                  borderRadius: "3px",
                  transition: "width 0.6s ease",
                }}
              />
            </div>
          </div>

          {/* Fat */}
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "3px" }}>
              <span style={{ fontWeight: "600", color: "var(--purple)" }}>Fats</span>
              <span style={{ fontFamily: "var(--font-mono)", color: "var(--text)" }}>
                {Math.round(totalFat)} / 70g
              </span>
            </div>
            <div style={{ height: "6px", background: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
              <div
                style={{
                  height: "100%",
                  width: `${Math.min((totalFat / 70) * 100, 100)}%`,
                  background: "var(--purple)",
                  borderRadius: "3px",
                  transition: "width 0.6s ease",
                }}
              />
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setQuickLogOpen(true)}
          className="btn btn-lime btn-sm btn-full"
        >
          + Log Meal
        </button>
      </div>

      {/* ── 4. Quick Body & Weight Status ── */}
      <div
        className="card"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "16px 18px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "36px",
              height: "36px",
              borderRadius: "10px",
              background: "var(--amber-bg)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--amber)",
            }}
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
              <line x1="16" y1="8" x2="2" y2="22" />
            </svg>
          </div>
          <div>
            <div style={{ fontSize: "11px", fontWeight: "600", textTransform: "uppercase", color: "var(--text-muted)" }}>
              Scale Weight
            </div>
            <div style={{ fontSize: "17px", fontWeight: "800", fontFamily: "var(--font-mono)" }}>
              {latestWeight ? `${latestWeight} kg` : "No weigh-in"}
            </div>
          </div>
        </div>

        <Link href="/body" className="btn btn-secondary btn-xs">
          Trend Graph →
        </Link>
      </div>

      {/* Quick Log Sheet */}
      <QuickLogSheet
        isOpen={quickLogOpen}
        onClose={() => setQuickLogOpen(false)}
        onSuccess={(msg) => {
          setToast({ msg, type: "success", show: true });
          router.refresh();
        }}
      />

      <Toast {...toast} />
    </div>
  );
}
