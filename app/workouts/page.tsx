"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Toast from "../components/ui/Toast";
import VolumeMatrix from "../components/charts/VolumeMatrix";
import QuickLogSheet from "../components/ui/QuickLogSheet";
import { HypertrophyAnalytics } from "@/lib/services/fitness/analytics";

interface WorkoutSet {
  id: string;
  set_order: number;
  weight_kg: number | null;
  reps: number | null;
  rir: number | null;
  rpe: number | null;
  notes: string | null;
  raw_input: string | null;
  created_at: string;
  workout_sessions?: {
    started_at: string;
  };
  exercises?: {
    id: string;
    name: string;
    muscle_group: string | null;
  };
}

interface WorkoutSession {
  id: string;
  workout_type: string | null;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
  workout_sets: WorkoutSet[];
}

interface ExerciseHistoryResponse {
  exercise: {
    id: string;
    name: string;
    muscle_group: string | null;
  };
  sets: WorkoutSet[];
}

export default function WorkoutsPage() {
  const [activeTab, setActiveTab] = useState<"history" | "analytics">("history");
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [analytics, setAnalytics] = useState<HypertrophyAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<string | null>(null);
  const [exerciseHistory, setExerciseHistory] = useState<ExerciseHistoryResponse | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [quickLogOpen, setQuickLogOpen] = useState(false);

  const [toast, setToast] = useState({ msg: "", type: "success" as "success" | "error", show: false });
  const router = useRouter();

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type, show: true });
    setTimeout(() => setToast((t) => ({ ...t, show: false })), 3000);
  }, []);

  const refreshSessions = useCallback(async () => {
    try {
      const [sessRes, analRes] = await Promise.all([
        fetch("/api/fitness/sessions?limit=30"),
        fetch("/api/fitness/analytics"),
      ]);

      if (sessRes.status === 401 || analRes.status === 401) {
        router.push("/login");
        return;
      }

      if (sessRes.ok) {
        const data: WorkoutSession[] = await sessRes.json();
        setSessions(data);
      }
      if (analRes.ok) {
        const aData: HypertrophyAnalytics = await analRes.json();
        setAnalytics(aData);
      }
    } catch {
      showToast("Could not load workouts", "error");
    }
  }, [router, showToast]);

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [sessRes, analRes] = await Promise.all([
          fetch("/api/fitness/sessions?limit=30"),
          fetch("/api/fitness/analytics"),
        ]);

        if (sessRes.status === 401 || analRes.status === 401) {
          router.push("/login");
          return;
        }

        if (sessRes.ok && active) {
          const data: WorkoutSession[] = await sessRes.json();
          setSessions(data);
          if (data.length > 0) {
            setExpandedSessionId(data[0].id);
          }
        }

        if (analRes.ok && active) {
          const aData: HypertrophyAnalytics = await analRes.json();
          setAnalytics(aData);
        }
      } catch {
        if (active) {
          showToast("Could not load workouts", "error");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadInitial();
    return () => {
      active = false;
    };
  }, [router, showToast]);

  const loadExerciseHistory = async (name: string) => {
    setSelectedExercise(name);
    setHistoryLoading(true);
    try {
      const res = await fetch(`/api/fitness/exercises?name=${encodeURIComponent(name)}`);
      if (res.ok) {
        const data: ExerciseHistoryResponse = await res.json();
        setExerciseHistory(data);
      }
    } catch {
      showToast("Could not load exercise history", "error");
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleDeleteSet = async (setId: string) => {
    if (!confirm("Delete this set?")) return;
    try {
      const res = await fetch(`/api/fitness/sets/${setId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      showToast("Set deleted");
      refreshSessions();
      if (selectedExercise) loadExerciseHistory(selectedExercise);
    } catch {
      showToast("Could not delete set", "error");
    }
  };

  return (
    <div className="dash-animate-in" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* Top Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <div style={{ fontSize: "11px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)" }}>
            Strength & Hypertrophy
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: "800", marginTop: "2px", letterSpacing: "-0.03em" }}>
            Workout Progression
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
          <span>Log Set</span>
        </button>
      </div>

      {/* Tab Segment Strip */}
      <div className="tab-strip">
        <button
          type="button"
          className={`tab-item ${activeTab === "history" ? "active" : ""}`}
          onClick={() => setActiveTab("history")}
        >
          Session Logs ({sessions.length})
        </button>
        <button
          type="button"
          className={`tab-item ${activeTab === "analytics" ? "active" : ""}`}
          onClick={() => setActiveTab("analytics")}
        >
          Hypertrophy Volume Matrix
        </button>
      </div>

      {/* ── Tab 2: Analytics & Volume Matrix ── */}
      {activeTab === "analytics" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Quick Metrics Bar */}
          <div className="stat-grid">
            <div className="stat-card">
              <div className="stat-label">Weekly Sets</div>
              <div className="stat-value">{analytics?.total_sets_this_week || 0}</div>
              <div className="stat-delta neutral">Working sets</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Tonnage</div>
              <div className="stat-value font-mono" style={{ fontSize: "18px" }}>
                {analytics?.total_volume_kg_this_week ? `${Math.round(analytics.total_volume_kg_this_week).toLocaleString()} kg` : "0 kg"}
              </div>
              <div className="stat-delta positive">Weight × Reps</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Active Moves</div>
              <div className="stat-value">{analytics?.key_progressions?.length || 0}</div>
              <div className="stat-delta neutral">Tracked lifts</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Muscle Groups</div>
              <div className="stat-value" style={{ fontSize: "18px", color: "var(--accent)" }}>
                {analytics?.muscle_volumes?.length || 0} Target Areas
              </div>
              <div className="stat-delta neutral">Optimal volume</div>
            </div>
          </div>

          {/* Muscle Volume Matrix */}
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: "700" }}>Weekly Muscle Volume</h3>
                <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
                  Target: 10–20 working sets per muscle group
                </div>
              </div>
              <span className="badge badge-cyan">HYPERTROPHY</span>
            </div>
            <VolumeMatrix volumes={analytics?.muscle_volumes || []} />
          </div>

          {/* Key 1RM Progression Cards */}
          <div className="card">
            <h3 style={{ fontSize: "15px", fontWeight: "700", marginBottom: "12px" }}>Estimated 1RM Strength Leaders</h3>
            {!analytics?.key_progressions || analytics.key_progressions.length === 0 ? (
              <div style={{ textAlign: "center", padding: "20px", color: "var(--text-muted)", fontSize: "13px" }}>
                Log working sets to view your estimated 1RM progression.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "10px" }}>
                {analytics.key_progressions.map((p) => (
                  <div
                    key={p.exercise_name}
                    onClick={() => loadExerciseHistory(p.exercise_name)}
                    style={{
                      cursor: "pointer",
                      background: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-sm)",
                      padding: "12px 14px",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong style={{ color: "var(--accent)", fontSize: "13px" }}>{p.exercise_name}</strong>
                      <span className="badge badge-muted" style={{ fontSize: "9px" }}>{p.muscle_group || "General"}</span>
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: "800", fontFamily: "var(--font-mono)", marginTop: "6px" }}>
                      {p.best_estimated_1rm} <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "500" }}>kg e1RM</span>
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>
                      Latest: {p.latest_estimated_1rm} kg &bull; {p.data_points.length} set(s)
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Exercise History Inspection Drawer ── */}
      {selectedExercise && (
        <div className="card" style={{ border: "1px solid var(--accent)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: "700", color: "var(--accent)" }}>{selectedExercise}</h3>
              <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>Historical set performance</div>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-xs"
              onClick={() => {
                setSelectedExercise(null);
                setExerciseHistory(null);
              }}
            >
              ✕ Close
            </button>
          </div>

          {historyLoading ? (
            <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>Loading exercise history...</p>
          ) : exerciseHistory && exerciseHistory.sets.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              {exerciseHistory.sets.map((s) => {
                const vol = (s.weight_kg || 0) * (s.reps || 0);
                return (
                  <div
                    key={s.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "8px 12px",
                      background: "rgba(255, 255, 255, 0.03)",
                      borderRadius: "var(--radius-sm)",
                      fontSize: "12px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ color: "var(--text-muted)" }}>
                        {new Date(s.workout_sessions?.started_at || s.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </span>
                      <span style={{ fontWeight: "700", color: "var(--accent)" }}>#{s.set_order}</span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px", fontFamily: "var(--font-mono)" }}>
                      <strong style={{ color: "var(--text)" }}>{s.weight_kg !== null ? `${s.weight_kg} kg` : "BW"}</strong>
                      <span>× {s.reps !== null ? s.reps : "—"}</span>
                      {s.rir !== null && <span className="badge badge-lime" style={{ fontSize: "10px", padding: "1px 5px" }}>RIR {s.rir}</span>}
                      {vol > 0 && <span style={{ color: "var(--text-muted)", fontSize: "11px" }}>({vol} kg)</span>}
                      <button
                        type="button"
                        onClick={() => handleDeleteSet(s.id)}
                        className="btn btn-danger btn-xs"
                        style={{ padding: "1px 6px" }}
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>No sets found for this exercise.</p>
          )}
        </div>
      )}

      {/* ── Tab 1: Workout Sessions History ── */}
      {activeTab === "history" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {loading ? (
            <div className="card" style={{ textAlign: "center", padding: "30px", color: "var(--text-muted)" }}>
              Loading sessions...
            </div>
          ) : sessions.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "36px 16px" }}>
              <div style={{ fontSize: "32px", marginBottom: "8px" }}>🏋️‍♂️</div>
              <h3 style={{ fontSize: "16px", fontWeight: "700" }}>No Workouts Logged Yet</h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "6px 0 16px 0" }}>
                Tap &quot;+ Log Set&quot; or ask ChatGPT to record your training session.
              </p>
              <button type="button" onClick={() => setQuickLogOpen(true)} className="btn btn-lime btn-sm">
                + Log First Set
              </button>
            </div>
          ) : (
            sessions.map((session) => {
              const isExpanded = expandedSessionId === session.id;
              const sets = session.workout_sets || [];
              const dateStr = new Date(session.started_at).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              });
              const timeStr = new Date(session.started_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

              // Group sets by exercise
              const exerciseGroups: Record<string, WorkoutSet[]> = {};
              sets.forEach((s) => {
                const exName = s.exercises?.name || "Exercise";
                if (!exerciseGroups[exName]) exerciseGroups[exName] = [];
                exerciseGroups[exName].push(s);
              });

              return (
                <div key={session.id} className="card" style={{ borderLeft: "3px solid var(--accent)" }}>
                  <div
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}
                    onClick={() => setExpandedSessionId(isExpanded ? null : session.id)}
                  >
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span className="badge badge-lime">
                          {session.workout_type || "Workout"}
                        </span>
                        <strong style={{ fontSize: "15px" }}>{dateStr}</strong>
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>
                        {timeStr} &bull; {sets.length} sets across {Object.keys(exerciseGroups).length} exercise(s)
                      </div>
                    </div>

                    <button type="button" className="btn btn-secondary btn-xs">
                      {isExpanded ? "▲ Hide" : "▼ Sets"}
                    </button>
                  </div>

                  {isExpanded && (
                    <div style={{ marginTop: "14px", borderTop: "1px solid var(--border)", paddingTop: "12px" }}>
                      {Object.keys(exerciseGroups).length === 0 ? (
                        <p style={{ color: "var(--text-muted)", fontSize: "12px" }}>No sets in this session.</p>
                      ) : (
                        Object.entries(exerciseGroups).map(([exName, exSets]) => (
                          <div key={exName} style={{ marginBottom: "14px" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                              <span
                                onClick={() => loadExerciseHistory(exName)}
                                style={{
                                  fontWeight: "700",
                                  color: "var(--accent)",
                                  cursor: "pointer",
                                  fontSize: "13px",
                                }}
                              >
                                {exName} ↗
                              </span>
                              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                                {exSets.length} set(s)
                              </span>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                              {exSets.map((s) => (
                                <div
                                  key={s.id}
                                  style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    padding: "8px 12px",
                                    background: "rgba(255, 255, 255, 0.03)",
                                    borderRadius: "var(--radius-sm)",
                                    fontSize: "12px",
                                  }}
                                >
                                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <span style={{ fontWeight: "700", color: "var(--accent)" }}>#{s.set_order}</span>
                                    {s.raw_input && (
                                      <span style={{ color: "var(--text-muted)", fontSize: "11px", fontStyle: "italic" }}>
                                        &quot;{s.raw_input}&quot;
                                      </span>
                                    )}
                                  </div>

                                  <div style={{ display: "flex", alignItems: "center", gap: "8px", fontFamily: "var(--font-mono)" }}>
                                    <strong style={{ color: "var(--text)" }}>{s.weight_kg !== null ? `${s.weight_kg} kg` : "BW"}</strong>
                                    <span>× {s.reps !== null ? s.reps : "—"}</span>
                                    {s.rir !== null && <span className="badge badge-lime" style={{ fontSize: "10px", padding: "1px 5px" }}>RIR {s.rir}</span>}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteSet(s.id)}
                                      className="btn btn-danger btn-xs"
                                      style={{ padding: "1px 6px" }}
                                    >
                                      ✕
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Quick Log Sheet */}
      <QuickLogSheet
        isOpen={quickLogOpen}
        onClose={() => setQuickLogOpen(false)}
        onSuccess={(msg) => {
          showToast(msg);
          refreshSessions();
        }}
      />

      <Toast {...toast} />
    </div>
  );
}
