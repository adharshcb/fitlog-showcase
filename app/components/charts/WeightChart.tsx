"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

interface WeightPoint {
  id: string;
  value: number;
  measured_at: string;
  notes?: string | null;
}

export default function WeightChart({ data }: { data: WeightPoint[] }) {
  if (!data || data.length === 0) {
    return (
      <div className="empty-state" style={{ padding: "30px 10px" }}>
        <div className="icon">⚖️</div>
        <p>No weight logs recorded yet.</p>
        <p className="text-dim" style={{ fontSize: "12px", marginTop: "4px" }}>
          Tell ChatGPT e.g. &quot;Weight today 61.4&quot; or log above.
        </p>
      </div>
    );
  }

  // M9: If less than 3 data points, show simple stat display instead of full chart
  if (data.length < 3) {
    const latest = data[data.length - 1];
    const previous = data.length > 1 ? data[data.length - 2] : null;
    const change = previous ? Math.round((latest.value - previous.value) * 100) / 100 : 0;
    const changeStr = change !== 0 ? (change > 0 ? `+${change}` : `${change}`) : "—";

    return (
      <div className="dash-card dash-card-cream" style={{ padding: "20px" }}>
        <div className="dash-card-title" style={{ color: "var(--cream-text)" }}>Current Weight</div>
        <div className="metric-large" style={{ color: "var(--cream-text)", fontSize: "42px" }}>
          {latest.value} <span style={{ fontSize: "18px", fontWeight: 500 }}>kg</span>
        </div>
        {previous && (
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "8px", color: "rgba(58, 53, 44, 0.6)" }}>
            <span className="font-mono">{previous.value} kg</span>
            <span className={`badge ${change > 0 ? "badge-amber" : "badge-green"}`}>
              {changeStr} kg
            </span>
            <p style={{ fontSize: "11px", marginTop: "4px" }}>
              {data.length} reading{data.length !== 1 ? "s" : ""} logged &bull; {latest.measured_at.split("T")[0]}
            </p>
          </div>
        )}
      </div>
    );
  }

  // Format data and calculate 7-day rolling average
  const formattedData = data.map((d, index) => {
    const dateObj = new Date(d.measured_at);
    const dateStr = dateObj.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

    // Calculate rolling average of previous window
    const windowStart = Math.max(0, index - 6);
    const windowSlice = data.slice(windowStart, index + 1);
    const avg =
      windowSlice.reduce((sum, item) => sum + item.value, 0) / windowSlice.length;

    return {
      date: dateStr,
      weight: d.value,
      avg: Math.round(avg * 100) / 100,
      notes: d.notes,
    };
  });

  const weights = data.map((d) => d.value);
  const minW = Math.floor(Math.min(...weights) - 1);
  const maxW = Math.ceil(Math.max(...weights) + 1);

  // P5 Fix: Calculate appropriate Y-axis ticks to avoid weird values like "2.25kg"
  // Generate ticks at 1kg intervals, starting from a clean number
  const tickInterval = Math.max(1, Math.ceil((maxW - minW) / 5));
  const tickValues = [];
  for (let v = Math.floor(minW / tickInterval) * tickInterval; v <= maxW; v += tickInterval) {
    tickValues.push(v);
  }

  return (
    <div style={{ width: "100%", height: 260, marginTop: 10 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={formattedData}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(58, 53, 44, 0.15)" />
          <XAxis
            dataKey="date"
            stroke="rgba(58, 53, 44, 0.4)"
            fontSize={11}
            tickLine={false}
          />
          <YAxis
            domain={[minW, maxW]}
            stroke="rgba(58, 53, 44, 0.4)"
            fontSize={11}
            tickLine={false}
            unit="kg"
            ticks={tickValues}
            tickFormatter={(value) => `${value} kg`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1a1a1a",
              borderColor: "#2a2a2a",
              borderRadius: "12px",
              color: "#f1f0ec",
              fontSize: "12px",
            }}
            formatter={(value: unknown, name: unknown) => [
              `${String(value)} kg`,
              name === "weight" ? "Weight" : "7-Day Avg",
            ]}
          />
          <Line
            type="monotone"
            dataKey="weight"
            stroke="#3a5438"
            strokeWidth={2.5}
            dot={{ fill: "#3a5438", r: 4 }}
            activeDot={{ r: 6 }}
          />
          {formattedData.length > 2 && (
            <Line
              type="monotone"
              dataKey="avg"
              stroke="#c4a84f"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
