"use client";

import React, { useEffect, useRef } from "react";

export interface SlashCommand {
  key: string;
  label: string;
  description: string;
  icon: string;
  template: string;
}

export const SLASH_COMMANDS: SlashCommand[] = [
  {
    key: "set",
    label: "/set",
    description: "Log a workout set (exercise, kg, reps, RIR)",
    icon: "🏋️",
    template: "Incline dumbbell press 24kg 10 reps RIR 2",
  },
  {
    key: "meal",
    label: "/meal",
    description: "Log meal & estimate macros (P/C/F)",
    icon: "🥗",
    template: "Lunch: 1 bowl rice, mackerel fry, sambar",
  },
  {
    key: "weight",
    label: "/weight",
    description: "Record daily bodyweight in kg",
    icon: "⚖️",
    template: "Weight today 61.4 kg",
  },
  {
    key: "waist",
    label: "/waist",
    description: "Record waist or body circumference through the coach",
    icon: "📐",
    template: "Waist 80cm chest 96cm",
  },
  {
    key: "checkin",
    label: "/checkin",
    description: "Record sleep, energy, soreness, stress, or pain",
    icon: "🧠",
    template: "Check-in today: slept 7.5 hours, energy 4/5, soreness 2/5, stress 2/5, no pain",
  },
  {
    key: "today",
    label: "/today",
    description: "View today's sets, calories, and progress",
    icon: "⚡",
    template: "What is my training and nutrition summary for today?",
  },
  {
    key: "next",
    label: "/next",
    description: "Ask what workout to train next in PPL split",
    icon: "❓",
    template: "What should I train next in my PPL split?",
  },
  {
    key: "food",
    label: "/food",
    description: "Save or update product nutrition in catalog",
    icon: "📦",
    template: "Save product: MuscleBlaze Biozyme Whey 1 scoop (33g) = 130 kcal, 25g protein, 2g carbs, 1.5g fat",
  },
  {
    key: "guide",
    label: "/guide",
    description: "Biomechanical form cues & animated guide",
    icon: "🎯",
    template: "Show form guide for Romanian Deadlift",
  },
  {
    key: "clear",
    label: "/clear",
    description: "Reset conversation and start fresh",
    icon: "🧹",
    template: "__CLEAR_CHAT__",
  },
];

interface SlashCommandMenuProps {
  filterText: string;
  selectedIndex: number;
  onSelect: (command: SlashCommand) => void;
  onClose: () => void;
}

export default function SlashCommandMenu({
  filterText,
  selectedIndex,
  onSelect,
  onClose,
}: SlashCommandMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

  const query = filterText.startsWith("/") ? filterText.slice(1).toLowerCase() : filterText.toLowerCase();
  const filtered = SLASH_COMMANDS.filter(
    (c) =>
      c.key.toLowerCase().includes(query) ||
      c.description.toLowerCase().includes(query) ||
      c.label.toLowerCase().includes(query)
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  if (filtered.length === 0) return null;

  return (
    <div ref={menuRef} className="slash-menu-popup">
      <div className="slash-menu-header">
        <span className="slash-menu-title">⚡ Quick AI Commands</span>
        <span className="slash-menu-hint">↑↓ to navigate • ↵ to select</span>
      </div>
      <div className="slash-menu-list">
        {filtered.map((cmd, idx) => {
          const isSelected = idx === selectedIndex % filtered.length;
          return (
            <button
              key={cmd.key}
              type="button"
              className={`slash-menu-item ${isSelected ? "selected" : ""}`}
              onClick={() => onSelect(cmd)}
            >
              <span className="slash-menu-icon">{cmd.icon}</span>
              <div className="slash-menu-text">
                <span className="slash-menu-cmd">{cmd.label}</span>
                <span className="slash-menu-desc">{cmd.description}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
