"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import WeightChart from "../components/charts/WeightChart";
import Toast from "../components/ui/Toast";
import { METRIC_CONFIG, MeasurementSummary } from "@/lib/services/fitness/body-metrics";

interface BodyMetric {
  id: string;
  metric_type: string;
  value: number;
  measured_at: string;
  notes: string | null;
}

export default function BodyMetricsPage() {
  const [activeTab, setActiveTab] = useState<"weight" | "measurements">("weight");
  const [metrics, setMetrics] = useState<BodyMetric[]>([]);
  const [summaries, setSummaries] = useState<MeasurementSummary[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [selectedMetricType, setSelectedMetricType] = useState("weight_kg");
  const [metricValue, setMetricValue] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [measureDate, setMeasureDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [submitting, setSubmitting] = useState(false);

  const [toast, setToast] = useState({ msg: "", type: "success" as "success" | "error", show: false });
  const router = useRouter();

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type, show: true });
    setTimeout(() => setToast((t) => ({ ...t, show: false })), 3000);
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const [trendRes, sumRes] = await Promise.all([
        fetch("/api/fitness/body-metrics?days=90"),
        fetch("/api/fitness/body-metrics?type=summary"),
      ]);

      if (trendRes.status === 401 || sumRes.status === 401) {
        router.push("/login");
        return;
      }

      if (trendRes.ok) {
        const data: BodyMetric[] = await trendRes.json();
        setMetrics(data);
      }

      if (sumRes.ok) {
        const sumData: MeasurementSummary[] = await sumRes.json();
        setSummaries(sumData);
      }
    } catch {
      showToast("Could not load body data", "error");
    }
  }, [router, showToast]);

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [trendRes, sumRes] = await Promise.all([
          fetch("/api/fitness/body-metrics?days=90"),
          fetch("/api/fitness/body-metrics?type=summary"),
        ]);

        if (trendRes.status === 401 || sumRes.status === 401) {
          router.push("/login");
          return;
        }

        if (trendRes.ok && active) {
          const data: BodyMetric[] = await trendRes.json();
          setMetrics(data);
        }

        if (sumRes.ok && active) {
          const sumData: MeasurementSummary[] = await sumRes.json();
          setSummaries(sumData);
        }
      } catch {
        if (active) {
          showToast("Could not load body data", "error");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [router, showToast]);

  const handleLogMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!metricValue || isNaN(parseFloat(metricValue))) {
      showToast("Please enter a valid numeric value", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/fitness/body-metrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metric_type: selectedMetricType,
          value: parseFloat(metricValue),
          notes: notesInput.trim() || undefined,
          measured_at: measureDate ? new Date(measureDate).toISOString() : undefined,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to log metric");
      }

      showToast(`Logged ${METRIC_CONFIG[selectedMetricType]?.label || selectedMetricType}: ${metricValue}`);
      setMetricValue("");
      setNotesInput("");
      refreshData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error logging metric";
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMetric = async (id: string) => {
    if (!confirm("Delete this measurement?")) return;
    try {
      const res = await fetch(`/api/fitness/body-metrics/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      showToast("Measurement deleted");
      refreshData();
    } catch {
      showToast("Could not delete measurement", "error");
    }
  };

  const currentConfig = METRIC_CONFIG[selectedMetricType] || { label: "Measurement", unit: "cm" };

  return (
    <div className="dash-animate-in" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* ── Top Header ── */}
      <div>
        <div style={{ fontSize: "11px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)" }}>
          Composition & Scale
        </div>
        <h1 style={{ fontSize: "24px", fontWeight: "800", marginTop: "2px", letterSpacing: "-0.03em" }}>
          Body Progress
        </h1>
      </div>

      {/* ── Tab Segment Strip ── */}
      <div className="tab-strip">
        <button
          type="button"
          className={`tab-item ${activeTab === "weight" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("weight");
            setSelectedMetricType("weight_kg");
          }}
        >
          Scale Weight Trend
        </button>
        <button
          type="button"
          className={`tab-item ${activeTab === "measurements" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("measurements");
            setSelectedMetricType("waist_cm");
          }}
        >
          Tape Measurements
        </button>
      </div>

      {/* ── Tab 1: Weight Tracker ── */}
      {activeTab === "weight" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Weight Graph Card */}
          <div className="card" style={{ borderLeft: "3px solid var(--amber)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: "700" }}>90-Day Weight Trend</h3>
                <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>Daily scale weigh-ins</div>
              </div>
              <span className="badge badge-amber">WEIGHT</span>
            </div>
            <WeightChart data={metrics.filter((m) => m.metric_type === "weight_kg")} />
          </div>

          {/* Quick Log Weight Form */}
          <div className="card">
            <h3 style={{ fontSize: "15px", fontWeight: "700", marginBottom: "12px" }}>Log Scale Weigh-In</h3>
            <form onSubmit={handleLogMetric} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input font-mono"
                    placeholder="e.g. 78.4"
                    value={metricValue}
                    onChange={(e) => setMetricValue(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={measureDate}
                    onChange={(e) => setMeasureDate(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">Notes (Optional)</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Fasted morning weight"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                />
              </div>

              <button type="submit" disabled={submitting} className="btn btn-lime btn-full" style={{ marginTop: "4px" }}>
                {submitting ? "Saving..." : "✓ Record Weight"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Tab 2: Circumference Measurements ── */}
      {activeTab === "measurements" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Measurement Summary Cards Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: "10px" }}>
            {summaries.map((s) => {
              const cfg = METRIC_CONFIG[s.metric_type] || { label: s.metric_type, unit: "cm" };
              const isNegativeDelta = (s.change || 0) < 0;
              return (
                <div
                  key={s.metric_type}
                  onClick={() => setSelectedMetricType(s.metric_type)}
                  className="card"
                  style={{
                    cursor: "pointer",
                    border: selectedMetricType === s.metric_type ? "1px solid var(--accent)" : "1px solid var(--border)",
                    padding: "14px",
                  }}
                >
                  <div style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase", color: "var(--text-muted)" }}>
                    {cfg.label}
                  </div>
                  <div style={{ fontSize: "20px", fontWeight: "800", fontFamily: "var(--font-mono)", marginTop: "4px" }}>
                    {s.latest_value} <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{cfg.unit}</span>
                  </div>
                  {s.change !== 0 && (
                    <div
                      style={{
                        fontSize: "11px",
                        fontWeight: "600",
                        color: isNegativeDelta ? "var(--cyan)" : "var(--amber)",
                        marginTop: "4px",
                      }}
                    >
                      {s.change > 0 ? `+${s.change}` : s.change} {cfg.unit} total
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Log New Measurement Form */}
          <div className="card">
            <h3 style={{ fontSize: "15px", fontWeight: "700", marginBottom: "12px" }}>
              Log {currentConfig.label}
            </h3>

            <form onSubmit={handleLogMetric} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Metric Type</label>
                  <select
                    className="form-select"
                    value={selectedMetricType}
                    onChange={(e) => setSelectedMetricType(e.target.value)}
                  >
                    {Object.entries(METRIC_CONFIG).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label} ({v.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Value ({currentConfig.unit})</label>
                  <input
                    type="number"
                    step="0.1"
                    className="form-input font-mono"
                    placeholder={`e.g. ${selectedMetricType.includes("weight") ? "78.5" : "84.0"}`}
                    value={metricValue}
                    onChange={(e) => setMetricValue(e.target.value)}
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn btn-lime btn-full" style={{ marginTop: "4px" }}>
                {submitting ? "Saving..." : `✓ Record ${currentConfig.label}`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── Recent History Table ── */}
      <div className="card">
        <h3 style={{ fontSize: "15px", fontWeight: "700", marginBottom: "12px" }}>Recent Measurement Entries</h3>
        {loading ? (
          <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>Loading entries...</p>
        ) : metrics.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>No measurements recorded yet.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {metrics.slice(0, 10).map((m) => {
              const cfg = METRIC_CONFIG[m.metric_type] || { label: m.metric_type, unit: "" };
              const dateStr = new Date(m.measured_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
              return (
                <div
                  key={m.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 12px",
                    background: "rgba(255, 255, 255, 0.02)",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "12px",
                  }}
                >
                  <div>
                    <span style={{ color: "var(--text-muted)", marginRight: "8px" }}>{dateStr}</span>
                    <strong style={{ color: "var(--text)" }}>{cfg.label}</strong>
                    {m.notes && <span style={{ color: "var(--text-muted)", marginLeft: "8px", fontStyle: "italic" }}>({m.notes})</span>}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "10px", fontFamily: "var(--font-mono)" }}>
                    <strong style={{ color: "var(--accent)" }}>{m.value} {cfg.unit}</strong>
                    <button
                      type="button"
                      onClick={() => handleDeleteMetric(m.id)}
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
        )}
      </div>

      <Toast {...toast} />
    </div>
  );
}