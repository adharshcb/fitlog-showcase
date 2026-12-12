"use client";

interface ActivityRingsProps {
  calories: { current: number; target: number };
  protein: { current: number; target: number };
  sets: { current: number; target: number };
}

export default function ActivityRings({
  calories = { current: 0, target: 2400 },
  protein = { current: 0, target: 160 },
  sets = { current: 0, target: 16 },
}: ActivityRingsProps) {
  const size = 200;
  const strokeWidth = 14;
  const center = size / 2;

  // Radii for 3 concentric rings
  const r1 = 80; // Calories (Outer)
  const r2 = 62; // Protein (Middle)
  const r3 = 44; // Sets (Inner)

  const c1 = 2 * Math.PI * r1;
  const c2 = 2 * Math.PI * r2;
  const c3 = 2 * Math.PI * r3;

  const p1 = Math.min(Math.max(calories.current / (calories.target || 1), 0), 1);
  const p2 = Math.min(Math.max(protein.current / (protein.target || 1), 0), 1);
  const p3 = Math.min(Math.max(sets.current / (sets.target || 1), 0), 1);

  const offset1 = c1 * (1 - p1);
  const offset2 = c2 * (1 - p2);
  const offset3 = c3 * (1 - p3);

  const calRemaining = Math.max(calories.target - calories.current, 0);

  return (
    <div
      className="card"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        padding: "20px 16px",
        background: "linear-gradient(180deg, #12141C 0%, #0B0D14 100%)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
        <h3 style={{ fontSize: "14px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--text-muted)" }}>
          Today&apos;s Targets
        </h3>
        <span className="badge badge-lime" style={{ fontSize: "10px" }}>
          ACTIVE
        </span>
      </div>

      <div style={{ position: "relative", width: size, height: size, margin: "6px 0" }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <defs>
            <linearGradient id="ringCal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#CCFF00" />
            </linearGradient>
            <linearGradient id="ringProt" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06B6D4" />
              <stop offset="100%" stopColor="#3B82F6" />
            </linearGradient>
            <linearGradient id="ringSets" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#EC4899" />
            </linearGradient>
          </defs>

          {/* Background tracks */}
          <circle cx={center} cy={center} r={r1} fill="none" stroke="rgba(245, 158, 11, 0.15)" strokeWidth={strokeWidth} />
          <circle cx={center} cy={center} r={r2} fill="none" stroke="rgba(34, 211, 238, 0.15)" strokeWidth={strokeWidth} />
          <circle cx={center} cy={center} r={r3} fill="none" stroke="rgba(139, 92, 246, 0.15)" strokeWidth={strokeWidth} />

          {/* Progress arcs */}
          <circle
            cx={center}
            cy={center}
            r={r1}
            fill="none"
            stroke="url(#ringCal)"
            strokeWidth={strokeWidth}
            strokeDasharray={c1}
            strokeDashoffset={offset1}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.8s ease-in-out" }}
          />
          <circle
            cx={center}
            cy={center}
            r={r2}
            fill="none"
            stroke="url(#ringProt)"
            strokeWidth={strokeWidth}
            strokeDasharray={c2}
            strokeDashoffset={offset2}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.8s ease-in-out" }}
          />
          <circle
            cx={center}
            cy={center}
            r={r3}
            fill="none"
            stroke="url(#ringSets)"
            strokeWidth={strokeWidth}
            strokeDasharray={c3}
            strokeDashoffset={offset3}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.8s ease-in-out" }}
          />
        </svg>

        {/* Center label */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          <span style={{ fontSize: "20px", fontWeight: "800", fontFamily: "var(--font-heading)", color: "var(--text)" }}>
            {calRemaining > 0 ? Math.round(calRemaining) : "0"}
          </span>
          <span style={{ fontSize: "10px", fontWeight: "600", textTransform: "uppercase", color: "var(--text-muted)", letterSpacing: "0.04em" }}>
            kcal left
          </span>
        </div>
      </div>

      {/* Target Breakdown Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", width: "100%", marginTop: "12px" }}>
        {/* Calories */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.03)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            padding: "8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "10px", fontWeight: "700", color: "#F59E0B", textTransform: "uppercase" }}>Calories</div>
          <div style={{ fontSize: "14px", fontWeight: "700", fontFamily: "var(--font-mono)", marginTop: "2px" }}>
            {Math.round(calories.current)}
          </div>
          <div style={{ fontSize: "10px", color: "var(--text-dim)" }}>/ {calories.target}</div>
        </div>

        {/* Protein */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.03)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            padding: "8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "10px", fontWeight: "700", color: "var(--cyan)", textTransform: "uppercase" }}>Protein</div>
          <div style={{ fontSize: "14px", fontWeight: "700", fontFamily: "var(--font-mono)", marginTop: "2px" }}>
            {Math.round(protein.current)}g
          </div>
          <div style={{ fontSize: "10px", color: "var(--text-dim)" }}>/ {protein.target}g</div>
        </div>

        {/* Workout Sets */}
        <div
          style={{
            background: "rgba(255, 255, 255, 0.03)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            padding: "8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "10px", fontWeight: "700", color: "var(--purple)", textTransform: "uppercase" }}>Sets</div>
          <div style={{ fontSize: "14px", fontWeight: "700", fontFamily: "var(--font-mono)", marginTop: "2px" }}>
            {sets.current}
          </div>
          <div style={{ fontSize: "10px", color: "var(--text-dim)" }}>/ {sets.target} target</div>
        </div>
      </div>
    </div>
  );
}
