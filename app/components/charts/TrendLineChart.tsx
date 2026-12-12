"use client";

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceDot } from "recharts";

interface TrendPoint {
  date: string;
  value: number;
}

interface TrendLineChartProps {
  title: string;
  dateRange?: string;
  data: TrendPoint[];
  annotationLabel?: string;
  unit?: string;
}

export default function TrendLineChart({
  title,
  dateRange,
  data,
  annotationLabel,
  unit = "",
}: TrendLineChartProps) {
  // Find the peak point for annotation
  const maxPoint = data.length > 0
    ? data.reduce((max, p) => (p.value > max.value ? p : max), data[0])
    : null;

  // Format date labels
  const formatDate = (dateStr: string | number) => {
    const d = new Date(String(dateStr));
    return d.toLocaleDateString("en-US", { day: "numeric", month: "short" });
  };

  const formatLabel = (label: React.ReactNode) => formatDate(String(label));

  return (
    <div className="dash-card dash-card-cream">
      <div className="dash-card-header">
        <div>
          <div className="dash-card-title" style={{ fontSize: "16px" }}>{title}</div>
          {dateRange && (
            <div className="dash-card-subtitle" style={{ color: "rgba(58, 53, 44, 0.5)" }}>{dateRange}</div>
          )}
        </div>
        <button className="dash-card-more">•••</button>
      </div>

      <div style={{ width: "100%", height: "140px" }}>
        {data.length > 1 ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 20, right: 10, left: -20, bottom: 0 }}>
              <XAxis
                dataKey="date"
                tickFormatter={formatDate}
                tick={{ fontSize: 10, fill: "rgba(58, 53, 44, 0.45)" }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis hide domain={["auto", "auto"]} />
              <Tooltip
                formatter={(val) => [`${val}${unit}`, title]}
                labelFormatter={formatLabel}
                contentStyle={{
                  background: "#1a1a1a",
                  border: "1px solid #2a2a2a",
                  borderRadius: "12px",
                  color: "#f1f0ec",
                  fontSize: "12px",
                }}
              />
              <Line
                type="monotone"
                dataKey="value"
                stroke="#3a352c"
                strokeWidth={2.5}
                dot={false}
                activeDot={{ r: 4, fill: "#3a352c", strokeWidth: 0 }}
              />
              {maxPoint && annotationLabel && (
                <ReferenceDot
                  x={maxPoint.date}
                  y={maxPoint.value}
                  r={5}
                  fill="#fff"
                  stroke="#3a352c"
                  strokeWidth={2}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div style={{
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "rgba(58, 53, 44, 0.4)",
            fontSize: "13px",
          }}>
            Not enough data points yet
          </div>
        )}
      </div>

      {/* Annotation badge */}
      {maxPoint && annotationLabel && data.length > 1 && (
        <div style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "4px",
          background: "rgba(255, 255, 255, 0.85)",
          padding: "4px 10px",
          borderRadius: "9999px",
          fontSize: "12px",
          fontWeight: 600,
          color: "#3a352c",
          marginTop: "6px",
          boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
        }}>
          {annotationLabel}: {maxPoint.value}{unit}
        </div>
      )}
    </div>
  );
}
