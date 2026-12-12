"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useChat } from "@/app/context/ChatContext";
import { EXERCISE_DATABASE } from "../fitness/exercise-visualizer/ExerciseVisualizer";

interface DashboardHeaderProps {
  userName?: string;
}

interface SearchItem {
  id: string;
  category: "Exercise" | "Food" | "Navigation" | "Action";
  title: string;
  subtitle: string;
  action: () => void;
}

export default function DashboardHeader({ userName }: DashboardHeaderProps) {
  const router = useRouter();
  const { setIsChatOpen, setIsDocked, setMessages, clearMessages } = useChat();

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const initials = userName
    ? userName
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "FT";

  // Close menus on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setIsAddMenuOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Global Ctrl+K / Cmd+K shortcut for search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setIsSearchOpen(false);
        setIsAddMenuOpen(false);
        setIsProfileOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [isSearchOpen]);

  // Open Chat with prefilled prompt
  const openChatWithPrompt = (promptText: string) => {
    setIsAddMenuOpen(false);
    setIsSearchOpen(false);
    setIsProfileOpen(false);
    setIsChatOpen(true);
    setIsDocked(true);

    // Add user prompt to chat
    setMessages((prev) => [
      ...prev,
      {
        id: `msg_quick_${Date.now()}`,
        role: "user",
        content: promptText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);

    // Send API request
    fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [{ role: "user", content: promptText }],
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg_ai_${Date.now()}`,
            role: "assistant",
            content: data.reply || "Logged successfully.",
            executedActions: data.executed_actions || [],
            reasoning: data.reasoning || null,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      })
      .catch(() => {
        // ignore
      });
  };

  // Search items index
  const searchIndex: SearchItem[] = [
    // Exercises
    ...Object.entries(EXERCISE_DATABASE).map(([key, ex]) => ({
      id: `ex_${key}`,
      category: "Exercise" as const,
      title: ex.name,
      subtitle: `${ex.split} Split • Biomechanics & Form Guide`,
      action: () => openChatWithPrompt(`Show biomechanics and form guide for ${ex.name}`),
    })),
    // Foods
    {
      id: "food_rice",
      category: "Food" as const,
      title: "Cooked White Rice",
      subtitle: "1 bowl ~ 210 kcal • 4g Protein • 46g Carbs",
      action: () => openChatWithPrompt("Log meal: 1 bowl cooked white rice"),
    },
    {
      id: "food_mackerel",
      category: "Food" as const,
      title: "Mackerel Fish Fry",
      subtitle: "1 piece ~ 250 kcal • 25g Protein • 16g Fat",
      action: () => openChatWithPrompt("Log meal: 1 piece mackerel fry"),
    },
    {
      id: "food_whey",
      category: "Food" as const,
      title: "Whey Protein Scoop",
      subtitle: "1 scoop (30g) ~ 120 kcal • 24g Protein",
      action: () => openChatWithPrompt("Log snack: 1 scoop whey protein in water"),
    },
    {
      id: "food_eggs",
      category: "Food" as const,
      title: "Whole Eggs (Boiled / Omelette)",
      subtitle: "2 whole eggs ~ 150 kcal • 12g Protein",
      action: () => openChatWithPrompt("Log breakfast: 2 whole eggs"),
    },
    // Navigation
    {
      id: "nav_workouts",
      category: "Navigation" as const,
      title: "Workouts & Sessions",
      subtitle: "View workout history, sets, and weekly muscle volume",
      action: () => {
        setIsSearchOpen(false);
        router.push("/workouts");
      },
    },
    {
      id: "nav_nutrition",
      category: "Navigation" as const,
      title: "Nutrition & Macros",
      subtitle: "Track daily calorie intake, protein, and food logs",
      action: () => {
        setIsSearchOpen(false);
        router.push("/nutrition");
      },
    },
    {
      id: "nav_body",
      category: "Navigation" as const,
      title: "Body Metrics & Weight Trend",
      subtitle: "Log scale bodyweight, waist, and anthropometry",
      action: () => {
        setIsSearchOpen(false);
        router.push("/body");
      },
    },
  ];

  const filteredSearch = searchQuery.trim()
    ? searchIndex.filter(
        (item) =>
          item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
          item.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : searchIndex.slice(0, 8);

  const handleSignOut = async () => {
    clearMessages();
    try {
      await fetch("/api/auth/signout", { method: "POST" });
    } catch {
      // ignore
    }
    router.push("/login");
  };

  return (
    <>
      <header className="dash-header">
        {/* Left: Interactive Search Button */}
        <button
          className="dash-icon-btn"
          aria-label="Search exercises, nutrition, and commands (Ctrl+K)"
          title="Search exercises & log items (Ctrl+K)"
          onClick={() => setIsSearchOpen(true)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
        </button>

        {/* Center: Title */}
        <h1 className="dash-title">Dashboard</h1>

        {/* Right: Actions */}
        <div className="dash-header-actions">
          {/* Quick Add Menu Button */}
          <div style={{ position: "relative" }} ref={addMenuRef}>
            <button
              className={`dash-icon-btn ${isAddMenuOpen ? "active" : ""}`}
              aria-label="Quick Add Action"
              title="Quick Log Actions"
              onClick={() => setIsAddMenuOpen((prev) => !prev)}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="16" />
                <line x1="8" y1="12" x2="16" y2="12" />
              </svg>
            </button>

            {/* Quick Add Dropdown Menu */}
            {isAddMenuOpen && (
              <div className="dash-dropdown-menu dash-add-dropdown">
                <div className="dash-dropdown-header">
                  <span>Quick Log</span>
                </div>

                <button
                  type="button"
                  className="dash-dropdown-item"
                  onClick={() => openChatWithPrompt("Incline dumbbell press 24kg 10 reps RIR 2")}
                >
                  <span className="dash-dropdown-icon">🏋️</span>
                  <div>
                    <strong>Log Working Set</strong>
                    <small>Exercise, kg, reps, RIR</small>
                  </div>
                </button>

                <button
                  type="button"
                  className="dash-dropdown-item"
                  onClick={() => openChatWithPrompt("Lunch: 1 bowl rice, mackerel fry, sambar")}
                >
                  <span className="dash-dropdown-icon">🥗</span>
                  <div>
                    <strong>Log Meal / Macros</strong>
                    <small>Auto-estimate calories &amp; protein</small>
                  </div>
                </button>

                <button
                  type="button"
                  className="dash-dropdown-item"
                  onClick={() => openChatWithPrompt("Weight today 61.4 kg")}
                >
                  <span className="dash-dropdown-icon">⚖️</span>
                  <div>
                    <strong>Log Bodyweight</strong>
                    <small>Daily morning weigh-in</small>
                  </div>
                </button>

                <button
                  type="button"
                  className="dash-dropdown-item"
                  onClick={() => openChatWithPrompt("Waist measurement 31.5 inches")}
                >
                  <span className="dash-dropdown-icon">📐</span>
                  <div>
                    <strong>Log Waist / Measurement</strong>
                    <small>Anthropometry tracking</small>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* User Avatar & Daily 3 Goals Dropdown */}
          <div style={{ position: "relative" }} ref={profileRef}>
            <button
              type="button"
              className="dash-avatar-btn"
              aria-label="User Profile & Daily Goals Checklist"
              title="Profile & Daily Goals Checklist"
              onClick={() => setIsProfileOpen((prev) => !prev)}
            >
              <div className="dash-avatar">
                {initials}
                <span className="dash-avatar-badge" title="3 Daily Tracking Goals">3</span>
              </div>
            </button>

            {/* Profile & 3 Goals Dropdown Menu */}
            {isProfileOpen && (
              <div className="dash-dropdown-menu dash-profile-dropdown">
                {/* Profile Card */}
                <div className="dash-dropdown-profile-header">
                  <div className="dash-avatar" style={{ width: "32px", height: "32px", fontSize: "11px" }}>
                    {initials}
                  </div>
                  <div>
                    <strong style={{ fontSize: "13px", color: "#fff", display: "block" }}>
                      {userName || "Fitlog Athlete"}
                    </strong>
                    <span style={{ fontSize: "10.5px", color: "var(--accent)" }}>Hypertrophy Tracker Active</span>
                  </div>
                </div>

                {/* 3 Daily Goals Status Checklist */}
                <div className="dash-goals-section">
                  <div className="dash-goals-title">
                    <span>Daily Goals Checklist</span>
                    <span className="dash-goals-pill">3 Active</span>
                  </div>

                  <div className="dash-goal-item">
                    <span className="dash-goal-check done">✓</span>
                    <div className="dash-goal-info">
                      <strong>Daily Workout Session</strong>
                      <small>18 sets completed today</small>
                    </div>
                  </div>

                  <div className="dash-goal-item">
                    <span className="dash-goal-check in-progress">⏳</span>
                    <div className="dash-goal-info">
                      <strong>Nutrition &amp; Protein Target</strong>
                      <small>838 kcal / 35g protein logged</small>
                    </div>
                  </div>

                  <div className="dash-goal-item">
                    <span className="dash-goal-check done">✓</span>
                    <div className="dash-goal-info">
                      <strong>Daily Weight Check-in</strong>
                      <small>61.4 kg logged this morning</small>
                    </div>
                  </div>
                </div>

                <div className="dash-dropdown-divider" />

                {/* Quick Navigation Links */}
                <button
                  type="button"
                  className="dash-dropdown-item"
                  onClick={() => {
                    setIsProfileOpen(false);
                    setIsChatOpen(true);
                    setIsDocked(true);
                  }}
                >
                  <span className="dash-dropdown-icon">⚡</span>
                  <div>
                    <strong>Open Fitlog AI Coach</strong>
                    <small>Voice &amp; conversational tracking</small>
                  </div>
                </button>

                <div className="dash-dropdown-divider" />

                <button
                  type="button"
                  className="dash-dropdown-item dash-signout-item"
                  onClick={handleSignOut}
                >
                  <span className="dash-dropdown-icon">🚪</span>
                  <div>
                    <strong style={{ color: "var(--danger)" }}>Sign Out</strong>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── Quick Search & Command Palette Modal (Ctrl+K) ── */}
      {isSearchOpen && (
        <div className="dash-search-backdrop" onClick={() => setIsSearchOpen(false)}>
          <div className="dash-search-modal" onClick={(e) => e.stopPropagation()}>
            <div className="dash-search-input-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: "18px", height: "18px", color: "var(--text-dim)", flexShrink: 0 }}>
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search exercises, foods, form guides, navigation..."
                className="dash-search-input"
              />
              <span className="dash-search-esc" onClick={() => setIsSearchOpen(false)}>ESC</span>
            </div>

            <div className="dash-search-results">
              {filteredSearch.length === 0 ? (
                <div className="dash-search-empty">
                  <span>No matches found for &ldquo;{searchQuery}&rdquo;</span>
                </div>
              ) : (
                filteredSearch.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="dash-search-item"
                    onClick={item.action}
                  >
                    <span className={`dash-search-tag tag-${item.category.toLowerCase()}`}>
                      {item.category}
                    </span>
                    <div className="dash-search-item-info">
                      <strong>{item.title}</strong>
                      <small>{item.subtitle}</small>
                    </div>
                    <span className="dash-search-arrow">➔</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
