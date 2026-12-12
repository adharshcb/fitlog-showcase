"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from "recharts";
import { MuscleGroupVolume } from "@/lib/services/fitness/analytics";

interface VolumeMatrixProps {
  volumes: MuscleGroupVolume[];
}

export default function VolumeMatrix({ volumes }: VolumeMatrixProps) {
  if (!volumes || volumes.length === 0) {
    return (
      <div className="empty-state" style={{ padding: "20px 0" }}>
        <p className="text-dim">No working sets logged in the last 7 days.</p>
      </div>
    );
  }

  const data = volumes.map((v) => ({
    name: v.muscle_group,
    sets: v.current_week_sets,
    prevSets: v.previous_week_sets,
    status: v.status,
  }));

  const getBarColor = (status: "low" | "optimal" | "high") => {
    if (status === "optimal") return "#a8c5a0"; // Sage green
    if (status === "high") return "#c4a84f"; // Gold
    return "#5e5e58"; // Dim for low
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
        <div className="text-dim" style={{ fontSize: "12px" }}>
          Target: <strong style={{ color: "var(--accent)" }}>10–20 sets/week</strong> per muscle group
        </div>
        <div style={{ display: "flex", gap: "10px", fontSize: "11px" }}>
          <span style={{ color: "#5e5e58" }}>● &lt;10 sets (Low)</span>
          <span style={{ color: "#a8c5a0" }}>● 10–20 sets (Optimal)</span>
          <span style={{ color: "#c4a84f" }}>● &gt;20 sets (High)</span>
        </div>
      </div>

      <div style={{ width: "100%", height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
            <XAxis
              dataKey="name"
              stroke="#5e5e58"
              fontSize={11}
              tickLine={false}
              interval={0}
              angle={-20}
              textAnchor="end"
            />
            <YAxis stroke="#5e5e58" fontSize={11} tickLine={false} domain={[0, "dataMax + 4"]} />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload;
                  return (
                    <div
                      style={{
                        background: "#1a1a1a",
                        border: "1px solid #2a2a2a",
                        borderRadius: "12px",
                        padding: "8px 12px",
                        fontSize: "12px",
                        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
                      }}
                    >
                      <strong style={{ color: "var(--text)" }}>{item.name}</strong>
                      <div style={{ color: "var(--accent)", marginTop: "4px" }}>
                        This Week: <strong>{item.sets} working sets</strong>
                      </div>
                      <div className="text-dim" style={{ fontSize: "11px", marginTop: "2px" }}>
                        Previous Week: {item.prevSets} sets
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <ReferenceLine y={10} stroke="#6abf69" strokeDasharray="3 3" opacity={0.5} />
            <ReferenceLine y={20} stroke="#e8b84a" strokeDasharray="3 3" opacity={0.5} />
            <Bar dataKey="sets" radius={[6, 6, 0, 0]}>
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry.status)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
