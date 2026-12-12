"use client";

import React, { useState, useRef, useEffect } from "react";

interface DateNavigatorProps {
  selectedDate: string; // "YYYY-MM-DD"
  onChangeDate: (newDate: string) => void;
  maxDate?: string; // Optional maximum date string "YYYY-MM-DD"
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const DAYS_SHORT = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export default function DateNavigator({
  selectedDate,
  onChangeDate,
  maxDate,
}: DateNavigatorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const todayStr = new Date().toISOString().split("T")[0];
  const effectiveMaxDate = maxDate || todayStr;
  const isToday = selectedDate === todayStr;

  // Internal view month/year for the popover calendar
  const [viewDate, setViewDate] = useState(() => {
    const [y, m] = selectedDate.split("-").map(Number);
    return new Date(y, (m || 1) - 1, 1);
  });

  // Sync viewDate when selectedDate changes externally
  useEffect(() => {
    const [y, m] = selectedDate.split("-").map(Number);
    if (!isNaN(y) && !isNaN(m)) {
      queueMicrotask(() => setViewDate(new Date(y, m - 1, 1)));
    }
  }, [selectedDate]);

  // Click outside to dismiss calendar popover
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const changeDateByDays = (daysOffset: number) => {
    const [y, m, d] = selectedDate.split("-").map(Number);
    const dateObj = new Date(y, m - 1, d + daysOffset);
    const dateStr = dateObj.toISOString().split("T")[0];
    if (effectiveMaxDate && dateStr > effectiveMaxDate) return;
    onChangeDate(dateStr);
  };

  const nextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const prevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const viewYear = viewDate.getFullYear();
  const viewMonth = viewDate.getMonth();

  // Generate calendar grid
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayIndex = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7; // Monday = 0
  const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

  const calendarDays: Array<{
    dayNumber: number;
    dateStr: string;
    isCurrentMonth: boolean;
    isDisabled: boolean;
    isSelected: boolean;
    isTodayDate: boolean;
  }> = [];

  // Previous month padding
  for (let i = firstDayIndex - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const m = viewMonth === 0 ? 12 : viewMonth;
    const y = viewMonth === 0 ? viewYear - 1 : viewYear;
    const dStr = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    calendarDays.push({
      dayNumber: day,
      dateStr: dStr,
      isCurrentMonth: false,
      isDisabled: Boolean(effectiveMaxDate && dStr > effectiveMaxDate),
      isSelected: dStr === selectedDate,
      isTodayDate: dStr === todayStr,
    });
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    calendarDays.push({
      dayNumber: day,
      dateStr: dStr,
      isCurrentMonth: true,
      isDisabled: Boolean(effectiveMaxDate && dStr > effectiveMaxDate),
      isSelected: dStr === selectedDate,
      isTodayDate: dStr === todayStr,
    });
  }

  // Next month padding to fill remaining grid cells (multiple of 7)
  const remaining = (7 - (calendarDays.length % 7)) % 7;
  for (let day = 1; day <= remaining; day++) {
    const m = viewMonth === 11 ? 1 : viewMonth + 2;
    const y = viewMonth === 11 ? viewYear + 1 : viewYear;
    const dStr = `${y}-${String(m).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    calendarDays.push({
      dayNumber: day,
      dateStr: dStr,
      isCurrentMonth: false,
      isDisabled: Boolean(effectiveMaxDate && dStr > effectiveMaxDate),
      isSelected: dStr === selectedDate,
      isTodayDate: dStr === todayStr,
    });
  }

  // Format date display (e.g., "24 Aug 2026")
  const formatDateDisplay = (str: string) => {
    try {
      const [y, m, d] = str.split("-").map(Number);
      const dateObj = new Date(y, m - 1, d);
      return dateObj.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return str;
    }
  };

  return (
    <div className="date-nav-bar" ref={containerRef} style={{ position: "relative" }}>
      {/* Previous Day Button */}
      <button
        type="button"
        onClick={() => changeDateByDays(-1)}
        className="btn btn-secondary btn-xs"
        title="Previous Day"
        style={{ display: "flex", alignItems: "center", gap: "4px" }}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="15 18 9 12 15 6" />
        </svg>
        <span>Prev</span>
      </button>

      {/* Center Date Trigger & Today Badge */}
      <div className="date-nav-center">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`date-picker-wrap ${isOpen ? "active-open" : ""}`}
          title="Click to open calendar"
          style={{ cursor: "pointer", border: "none", font: "inherit" }}
        >
          <svg
            viewBox="0 0 24 24"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="date-picker-icon"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>

          <span className="date-nav-display-text font-mono">
            {formatDateDisplay(selectedDate)}
          </span>

          <svg
            viewBox="0 0 24 24"
            width="12"
            height="12"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            style={{
              color: "var(--text-muted)",
              transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.15s ease",
            }}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>

        {isToday && (
          <span className="badge badge-lime" style={{ fontSize: "9px", padding: "2px 6px" }}>
            TODAY
          </span>
        )}
      </div>

      {/* Next Day Button */}
      <button
        type="button"
        onClick={() => changeDateByDays(1)}
        disabled={isToday}
        className="btn btn-secondary btn-xs"
        title="Next Day"
        style={{ display: "flex", alignItems: "center", gap: "4px" }}
      >
        <span>Next</span>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      {/* ── Themed Calendar Popup ── */}
      {isOpen && (
        <div className="themed-calendar-popover">
          {/* Header Month / Year switcher */}
          <div className="themed-cal-header">
            <button
              type="button"
              onClick={prevMonth}
              className="themed-cal-nav-btn"
              title="Previous Month"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>

            <span className="themed-cal-month-title">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </span>

            <button
              type="button"
              onClick={nextMonth}
              className="themed-cal-nav-btn"
              title="Next Month"
            >
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>

          {/* Days of Week Header */}
          <div className="themed-cal-grid-weekdays">
            {DAYS_SHORT.map((day) => (
              <span key={day} className="themed-cal-weekday-cell">
                {day}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="themed-cal-days-grid">
            {calendarDays.map((item) => {
              let cellClass = "themed-cal-day-cell";
              if (!item.isCurrentMonth) cellClass += " outside-month";
              if (item.isSelected) cellClass += " selected";
              if (item.isTodayDate) cellClass += " is-today";
              if (item.isDisabled) cellClass += " disabled";

              return (
                <button
                  key={item.dateStr}
                  type="button"
                  disabled={item.isDisabled}
                  onClick={() => {
                    onChangeDate(item.dateStr);
                    setIsOpen(false);
                  }}
                  className={cellClass}
                  title={item.dateStr}
                >
                  {item.dayNumber}
                </button>
              );
            })}
          </div>

          {/* Calendar Footer with Jump to Today */}
          <div className="themed-cal-footer">
            <button
              type="button"
              onClick={() => {
                onChangeDate(todayStr);
                setIsOpen(false);
              }}
              className="btn btn-ghost btn-xs"
              style={{ fontSize: "11px", color: "var(--accent)" }}
            >
              Jump to Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
