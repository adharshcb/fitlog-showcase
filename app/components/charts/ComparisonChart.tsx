"use client";

import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface ComparisonPoint {
  date: string;
  series1: number;
  series2: number;
}

interface ComparisonChartProps {
  title: string;
  dateRange?: string;
  data: ComparisonPoint[];
  series1Label?: string;
  series2Label?: string;
  series1Color?: string;
  series2Color?: string;
}

export default function ComparisonChart({
  title,
  dateRange,
  data,
  series1Label = "Protein",
  series2Label = "Carbs",
  series1Color = "#c4a84f",
  series2Color = "#a8c5a0",
}: ComparisonChartProps) {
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

      <div style={{ width: "100%", minHeight: "120px" }}>
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={series1Color} stopOpacity={0.5} />
                  <stop offset="95%" stopColor={series1Color} stopOpacity={0.05} />
                </linearGradient>
                <linearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={series2Color} stopOpacity={0.5} />
                  <stop offset="95%" stopColor={series2Color} stopOpacity={0.05} />
                </linearGradient>
              </defs>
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
                formatter={(val, name) => [
                  `${val}g`,
                  name === "series1" ? series1Label : series2Label,
                ]}
                labelFormatter={formatLabel}
                contentStyle={{
                  background: "#1a1a1a",
                  border: "1px solid #2a2a2a",
                  borderRadius: "12px",
                  color: "#f1f0ec",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="series1"
                stroke={series1Color}
                strokeWidth={2}
                fill="url(#grad1)"
              />
              <Area
                type="monotone"
                dataKey="series2"
                stroke={series2Color}
                strokeWidth={2}
                fill="url(#grad2)"
              />
              <Legend
                verticalAlign="bottom"
                height={24}
                formatter={(value) => (
                  <span style={{ color: "rgba(58, 53, 44, 0.7)", fontSize: "11px", fontWeight: 500 }}>
                    {value === "series1" ? `●● ${series1Label}` : `●● ${series2Label}`}
                  </span>
                )}
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div style={{
            minHeight: "120px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexDirection: "column",
            gap: "8px",
            color: "rgba(58, 53, 44, 0.4)",
            textAlign: "center",
          }}>
            <div>Not enough data points yet</div>
            <p style={{ fontSize: "11px", color: "var(--text-muted)" }}>
              Log meals with protein and carbs to see comparison
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
