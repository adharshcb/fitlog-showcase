"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { useChat } from "@/app/context/ChatContext";
import QuickLogSheet from "@/app/components/ui/QuickLogSheet";

const desktopNavItems = [
  {
    href: "/",
    label: "Today",
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 6v6l4 2" />
      </svg>
    ),
  },
  {
    href: "/workouts",
    label: "Workouts",
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6.5 6.5l11 11" />
        <path d="M21 3l-3.5 3.5" />
        <path d="M20.5 7l-4 1" />
        <path d="M16 3.5l1 4" />
        <path d="M3 21l3.5-3.5" />
        <path d="M3.5 17l4-1" />
        <path d="M8 20.5l-1-4" />
      </svg>
    ),
  },
  {
    href: "/nutrition",
    label: "Nutrition",
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
        <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
        <line x1="6" y1="1" x2="6" y2="4" />
        <line x1="10" y1="1" x2="10" y2="4" />
        <line x1="14" y1="1" x2="14" y2="4" />
      </svg>
    ),
  },
  {
    href: "/body",
    label: "Body",
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
        <line x1="16" y1="8" x2="2" y2="22" />
        <line x1="17.5" y1="15" x2="9" y2="15" />
      </svg>
    ),
  },
  {
    href: "/settings",
    label: "Settings",
    icon: (
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const {
    isMobileChatActive,
    setIsMobileChatActive,
    toggleMobileChat,
    isChatOpen,
  } = useChat();

  const hideMobileNav = isMobileChatActive || isChatOpen;

  // Hide on login page and independent expenses screen
  if (pathname === "/login" || pathname.startsWith("/expenses")) return null;

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  return (
    <>
      {/* ── Top Desktop & Mobile Header ── */}
      <header className="top-header">
        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
          <Link
            href="/"
            className="brand-badge"
            onClick={() => setIsMobileChatActive(false)}
          >
            <span className="brand-logo">FITLOG</span>
            <span className="badge badge-lime" style={{ fontSize: "10px", padding: "2px 6px" }}>
              PRO
            </span>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="desktop-nav">
            {desktopNavItems.map((item) => {
              const isActive = pathname === item.href && !isMobileChatActive;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`nav-link ${isActive ? "active" : ""}`}
                  onClick={() => setIsMobileChatActive(false)}
                >
                  <span style={{ display: "inline-flex" }}>{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right side controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
          {/* Mobile Top Chat Switcher Button */}
          <button
            type="button"
            className={`mobile-chat-toggle-btn ${isMobileChatActive ? "active" : ""}`}
            onClick={toggleMobileChat}
            title="Switch between Dashboard and AI Chat"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
            </svg>
            <span>{isMobileChatActive ? "Dashboard" : "AI Coach"}</span>
          </button>

          {/* Sign Out Button */}
          <button
            onClick={handleSignOut}
            className="btn btn-secondary btn-xs"
            title="Sign out of Fitlog"
          >
            <svg
              viewBox="0 0 24 24"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span className="signout-text">Sign Out</span>
          </button>
        </div>
      </header>

      {/* ── Mobile Fixed Bottom Navigation (Thumb-Zone) ── */}
      {!hideMobileNav && (
        <nav className="mobile-nav">
          {/* 1. Today */}
          <Link
            href="/"
            className={`mobile-nav-item ${pathname === "/" && !isMobileChatActive ? "active" : ""}`}
            onClick={() => setIsMobileChatActive(false)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
            <span>Today</span>
          </Link>

          {/* 2. Workouts */}
          <Link
            href="/workouts"
            className={`mobile-nav-item ${pathname === "/workouts" && !isMobileChatActive ? "active" : ""}`}
            onClick={() => setIsMobileChatActive(false)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6.5 6.5l11 11" />
              <path d="M21 3l-3.5 3.5" />
              <path d="M20.5 7l-4 1" />
              <path d="M16 3.5l1 4" />
              <path d="M3 21l3.5-3.5" />
              <path d="M3.5 17l4-1" />
              <path d="M8 20.5l-1-4" />
            </svg>
            <span>Workouts</span>
          </Link>

          {/* 3. Center (+) Quick-Log Floating Action Button */}
          <button
            type="button"
            onClick={() => setQuickLogOpen(true)}
            className="mobile-nav-fab"
            title="Quick Log Action"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.8">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>

          {/* 4. Nutrition */}
          <Link
            href="/nutrition"
            className={`mobile-nav-item ${pathname === "/nutrition" && !isMobileChatActive ? "active" : ""}`}
            onClick={() => setIsMobileChatActive(false)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 8h1a4 4 0 0 1 0 8h-1" />
              <path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z" />
              <line x1="6" y1="1" x2="6" y2="4" />
              <line x1="10" y1="1" x2="10" y2="4" />
              <line x1="14" y1="1" x2="14" y2="4" />
            </svg>
            <span>Nutrition</span>
          </Link>

          {/* 5. Settings / More */}
          <Link
            href="/settings"
            className={`mobile-nav-item ${pathname === "/settings" && !isMobileChatActive ? "active" : ""}`}
            onClick={() => setIsMobileChatActive(false)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
            <span>Settings</span>
          </Link>
        </nav>
      )}

      {/* Quick Action Bottom Sheet Modal */}
      <QuickLogSheet
        isOpen={quickLogOpen}
        onClose={() => setQuickLogOpen(false)}
        onSuccess={() => {
          router.refresh();
        }}
      />
    </>
  );
}
