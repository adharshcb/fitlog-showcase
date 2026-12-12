"use client";

interface NutritionBarProps {
  label: string;
  current: number;
  target?: number;
  unit: string;
  color: string;
  bgGlow: string;
}

export default function NutritionBar({
  label,
  current,
  target = 0,
  unit,
  color,
  bgGlow,
}: NutritionBarProps) {
  const percentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 100;

  return (
    <div className="nutrition-progress-container">
      <div className="nutrition-progress-header">
        <span style={{ fontWeight: 600, color: "var(--text)" }}>{label}</span>
        <span className="font-mono" style={{ color: "var(--text-muted)" }}>
          <strong style={{ color: "var(--text)" }}>{current}</strong>
          {target > 0 ? ` / ${target} ` : " "}
          {unit}
        </span>
      </div>
      <div className="progress-bar-bg" style={{ backgroundColor: bgGlow }}>
        <div
          className="progress-bar-fill"
          style={{
            width: `${percentage}%`,
            backgroundColor: color,
            boxShadow: `0 0 8px ${color}80`,
          }}
        />
      </div>
    </div>
  );
}
