"use client";

interface SummaryRow {
  label: string;
  value: string | number;
  color: string;
  highlight?: boolean;
}

interface SummaryCardProps {
  title: string;
  totalValue?: string | number;
  rows: SummaryRow[];
}

export default function SummaryCard({ title, totalValue, rows }: SummaryCardProps) {
  return (
    <div className="summary-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
        <div className="summary-card-title">{title}</div>
        {totalValue !== undefined && (
          <span className="metric-small" style={{ color: "var(--accent)" }}>{totalValue}</span>
        )}
      </div>

      {rows.map((row, i) => (
        <div key={i} className={`summary-row ${row.highlight ? "summary-row-highlight" : ""}`}>
          <div className="summary-row-label">
            <span className="summary-row-icon" style={{ backgroundColor: row.color }} />
            <span>{row.label}</span>
          </div>
          <span className="summary-row-value">{row.value}</span>
        </div>
      ))}
    </div>
  );
}
