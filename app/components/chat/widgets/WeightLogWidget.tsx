"use client";

import React, { useState } from "react";

interface BodyMetricData {
  id?: string;
  metric_type?: string;
  value?: number;
  measured_at?: string;
  notes?: string | null;
}

interface WeightLogWidgetProps {
  actionData: unknown;
  inputArgs?: Record<string, unknown>;
  onDeleted?: (id: string) => void;
}

export default function WeightLogWidget({
  actionData,
  inputArgs,
  onDeleted,
}: WeightLogWidgetProps) {
  const [deleted, setDeleted] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const raw = actionData as BodyMetricData;
  const metricType = raw?.metric_type || (inputArgs?.metric_type as string) || "weight_kg";
  const value = raw?.value ?? (inputArgs?.value as number) ?? 0;
  const notes = raw?.notes ?? (inputArgs?.notes as string) ?? null;
  const metricId = raw?.id;

  const isWeight = metricType === "weight_kg";
  const label = isWeight
    ? "Bodyweight"
    : metricType.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const unit = isWeight ? "kg" : "cm";

  const handleDelete = async () => {
    if (!metricId || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/fitness/body-metrics?id=${metricId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleted(true);
        if (onDeleted) onDeleted(metricId);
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
        <span>🗑️ Measurement log deleted</span>
      </div>
    );
  }

  return (
    <div className="genui-card genui-weight-card">
      <div className="genui-header">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span className="genui-icon-badge">{isWeight ? "⚖️" : "📐"}</span>
          <div>
            <strong className="genui-title">{label} Recorded</strong>
            <span className="genui-subtitle">Anthropometry &amp; Trend Tracker</span>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
          {metricId && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="genui-delete-btn"
              title="Delete this entry"
            >
              {deleting ? "…" : "✕"}
            </button>
          )}
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: "10px", margin: "8px 0" }}>
        <span className="metric-large" style={{ fontSize: "36px", color: "var(--accent)" }}>
          {value}
        </span>
        <span className="text-dim" style={{ fontSize: "16px", fontWeight: 600 }}>
          {unit}
        </span>
      </div>

      {notes && (
        <div className="genui-raw-quote" style={{ marginTop: "4px" }}>
          Note: &ldquo;{notes}&rdquo;
        </div>
      )}

      <div className="genui-footer-pill">
        <span>✅ Stored to Body Metrics &amp; 90-Day Trend</span>
      </div>
    </div>
  );
}
