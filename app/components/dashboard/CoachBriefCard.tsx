"use client";

import { useEffect, useState } from "react";

interface CoachBrief {
  recommendation: string;
  targets: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
  remaining: { calories: number; protein_g: number; carbs_g: number; fat_g: number };
  safety: { pain_flag: boolean; recovery_flag: boolean };
  check_in: { sleep_hours: number | null; energy: number | null; soreness: number | null; stress: number | null } | null;
}

export default function CoachBriefCard() {
  const [brief, setBrief] = useState<CoachBrief | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [sleep, setSleep] = useState("");
  const [energy, setEnergy] = useState("3");
  const [soreness, setSoreness] = useState("2");
  const [stress, setStress] = useState("2");
  const [painNotes, setPainNotes] = useState("");

  const loadBrief = async () => {
    try {
      const response = await fetch("/api/fitness/coach");
      if (response.ok) setBrief(await response.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadBrief(); }, []);

  const submitCheckIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await fetch("/api/fitness/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          check_in_date: new Date().toISOString().slice(0, 10),
          sleep_hours: sleep ? Number(sleep) : null,
          energy: Number(energy),
          soreness: Number(soreness),
          stress: Number(stress),
          pain_notes: painNotes.trim() || null,
        }),
      });
      if (response.ok) {
        setShowCheckIn(false);
        await loadBrief();
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;
  if (!brief) return null;

  const status = brief.safety.pain_flag ? "PAIN FLAG" : brief.safety.recovery_flag ? "RECOVERY" : "READY";
  const statusColor = brief.safety.pain_flag ? "var(--danger)" : brief.safety.recovery_flag ? "var(--amber)" : "var(--success)";

  return (
    <section className="card" style={{ borderLeft: `3px solid ${statusColor}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
        <div>
          <div style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.06em" }}>AI COACH BRIEF</div>
          <div style={{ fontSize: "15px", fontWeight: 750, marginTop: "2px" }}>Your next best decision</div>
        </div>
        <span className="badge" style={{ color: statusColor, borderColor: statusColor }}>{status}</span>
      </div>
      <p style={{ margin: "0 0 12px", color: "var(--text-secondary)", fontSize: "13px", lineHeight: 1.5 }}>{brief.recommendation}</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "7px", marginBottom: "12px", fontSize: "12px" }}>
        <span>Remaining: <strong>{Math.round(brief.remaining.calories)} kcal</strong></span>
        <span>Protein: <strong>{Math.round(brief.remaining.protein_g)}g</strong></span>
        <span>Carbs: <strong>{Math.round(brief.remaining.carbs_g)}g</strong></span>
        <span>Fat: <strong>{Math.round(brief.remaining.fat_g)}g</strong></span>
      </div>
      {!showCheckIn ? (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCheckIn(true)}>
          {brief.check_in ? "Update recovery check-in" : "Start recovery check-in"}
        </button>
      ) : (
        <form onSubmit={submitCheckIn} style={{ display: "grid", gap: "8px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "8px" }}>
            <label className="form-label">Sleep (hours)<input className="form-input" min="0" max="24" step="0.5" type="number" value={sleep} onChange={(e) => setSleep(e.target.value)} /></label>
            <label className="form-label">Energy (1–5)<input className="form-input" min="1" max="5" type="number" value={energy} onChange={(e) => setEnergy(e.target.value)} /></label>
            <label className="form-label">Soreness (1–5)<input className="form-input" min="1" max="5" type="number" value={soreness} onChange={(e) => setSoreness(e.target.value)} /></label>
            <label className="form-label">Stress (1–5)<input className="form-input" min="1" max="5" type="number" value={stress} onChange={(e) => setStress(e.target.value)} /></label>
          </div>
          <label className="form-label">Pain or limitation<input className="form-input" placeholder="Describe pain, if any" value={painNotes} onChange={(e) => setPainNotes(e.target.value)} /></label>
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="submit" className="btn btn-lime btn-sm" disabled={saving}>{saving ? "Saving…" : "Save check-in"}</button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCheckIn(false)}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  );
}
