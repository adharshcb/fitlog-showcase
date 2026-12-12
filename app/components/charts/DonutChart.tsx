"use client";

import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

interface DonutData {
  name: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  title: string;
  data: DonutData[];
  centerLabel?: string;
  centerValue?: string | number;
  bottomLabel?: string;
  bottomValue?: string;
}

export default function DonutChart({
  title,
  data,
  centerLabel = "Total score",
  centerValue = 0,
  bottomLabel,
  bottomValue,
}: DonutChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <div className="dash-card dash-card-sage" style={{ position: "relative" }}>
      <div className="dash-card-title" style={{ textAlign: "center", marginBottom: "8px" }}>
        {title}
      </div>

      {/* Donut Chart */}
      <div style={{ position: "relative", width: "100%", height: "200px" }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.length > 0 ? data : [{ name: "Empty", value: 1, color: "#3a5438" }]}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={88}
              paddingAngle={3}
              dataKey="value"
              strokeWidth={0}
              startAngle={90}
              endAngle={-270}
            >
              {(data.length > 0 ? data : [{ name: "Empty", value: 1, color: "#3a5438" }]).map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>

        {/* Center Label */}
        <div style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          textAlign: "center",
        }}>
          <div style={{ fontSize: "12px", fontWeight: 500, opacity: 0.6, color: "#1a2e18" }}>
            {centerLabel}
          </div>
          <div style={{
            fontSize: "38px",
            fontWeight: 800,
            letterSpacing: "-0.03em",
            lineHeight: 1,
            color: "#1a2e18",
          }}>
            {typeof centerValue === "number" ? centerValue.toLocaleString() : centerValue}
          </div>
        </div>
      </div>

      {/* Bottom Legend Item */}
      {bottomLabel && (
        <div className="chart-legend">
          <div className="chart-legend-dot" style={{ backgroundColor: data[0]?.color || "#3a5438" }} />
          <span className="chart-legend-value" style={{ color: "#1a2e18" }}>
            {bottomValue}
          </span>
          <span className="chart-legend-label" style={{ color: "rgba(26, 46, 24, 0.7)" }}>
            {bottomLabel}
          </span>
        </div>
      )}

      {/* Exercise breakdown for remaining items */}
      {total > 0 && data.length > 1 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "8px", justifyContent: "center" }}>
          {data.slice(1, 4).map((d, i) => (
            <div key={i} style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              fontSize: "11px",
              color: "rgba(26, 46, 24, 0.7)",
            }}>
              <span style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                backgroundColor: d.color,
                flexShrink: 0,
              }} />
              <span style={{ fontWeight: 500 }}>{d.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
