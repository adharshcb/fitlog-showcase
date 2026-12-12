"use client";

import { useState } from "react";

interface StatCardProps {
  title: string;
  dateRange?: string;
  value: string | number;
  subValue?: string;
  changePct?: number | null;
}

export default function StatCard({
  title,
  dateRange,
  value,
  subValue,
  changePct,
}: StatCardProps) {
  const hasChange = changePct !== null && changePct !== undefined;
  const isPositive = hasChange && changePct >= 0;
  const [showMenu, setShowMenu] = useState(false);

  const handleMenuClick = () => {
    setShowMenu(!showMenu);
  };

  const handleMenuItemClick = (action: string) => {
    // In a real app, these would trigger actual actions
    console.log(`StatCard action: ${action} for ${title}`);
    setShowMenu(false);
    // Example actions could be: "View Details", "Hide", "Export", etc.
  };

  return (
    <div className="dash-card dash-card-dark">
      <div className="dash-card-header">
        <div>
          <div className="dash-card-title" style={{ fontSize: "14px" }}>{title}</div>
          {dateRange && (
            <div className="dash-card-subtitle">{dateRange}</div>
          )}
        </div>
        <button className="dash-card-more" onClick={handleMenuClick}>
          •••
        </button>

        {/* Dropdown Menu */}
        {showMenu && (
          <div className="stat-card-menu">
            <div className="menu-item" onClick={() => handleMenuItemClick("view_details")}>
              View Details
            </div>
            <div className="menu-item" onClick={() => handleMenuItemClick("hide")}>
              Hide Card
            </div>
            <div className="menu-item" onClick={() => handleMenuItemClick("export")}>
              Export Data
            </div>
          </div>
        )}
      </div>

      <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
        <span className="metric-medium">{value}</span>
        {hasChange && (
          <span className={`metric-change ${isPositive ? "metric-change-up" : "metric-change-down"}`}>
            {isPositive ? "+" : ""}
            {changePct.toFixed(2)}% {isPositive ? "↑" : "↓"}
          </span>
        )}
      </div>

      {subValue && (
        <div style={{ marginTop: "4px", fontSize: "12px", color: "var(--text-dim)" }}>
          {subValue}
        </div>
      )}
    </div>
  );
}
