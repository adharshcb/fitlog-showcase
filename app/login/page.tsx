"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setErrorMsg("Please enter both email and password.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        setLoading(false);
      } else {
        window.location.href = "/";
      }
    } catch {
      setErrorMsg("An unexpected error occurred during sign in.");
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        background: "#07080B",
        boxSizing: "border-box",
      }}
    >
      <div
        className="card"
        style={{
          width: "100%",
          maxWidth: "400px",
          background: "#10121C",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          borderRadius: "20px",
          padding: "32px 24px",
          boxShadow: "0 20px 40px rgba(0, 0, 0, 0.6)",
        }}
      >
        {/* Brand Header */}
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              marginBottom: "8px",
            }}
          >
            <span
              style={{
                fontFamily: "var(--font-heading)",
                fontSize: "26px",
                fontWeight: "900",
                letterSpacing: "-0.04em",
                color: "#FFFFFF",
              }}
            >
              FITLOG
            </span>
            <span className="badge badge-lime" style={{ fontSize: "10px", padding: "2px 8px" }}>
              PRO
            </span>
          </div>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", margin: 0 }}>
            Sign in to your high-performance athletic tracker
          </p>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div
            style={{
              padding: "12px 14px",
              borderRadius: "10px",
              background: "rgba(239, 68, 68, 0.12)",
              color: "#EF4444",
              fontSize: "13px",
              marginBottom: "20px",
              fontWeight: "600",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ flexShrink: 0 }}>
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          {/* Email Input */}
          <div className="form-group" style={{ margin: 0 }}>
            <label
              htmlFor="email"
              style={{
                fontSize: "12px",
                fontWeight: "700",
                color: "var(--text-secondary)",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
                marginBottom: "4px",
              }}
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="form-input"
              placeholder="athlete@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoFocus
              autoCapitalize="none"
              autoComplete="email"
              style={{
                width: "100%",
                height: "48px",
                padding: "12px 16px",
                fontSize: "16px", // Prevents auto-zoom on iOS
                background: "#07080B",
                border: "1px solid rgba(255, 255, 255, 0.14)",
                borderRadius: "12px",
                color: "#FFFFFF",
                boxSizing: "border-box",
                outline: "none",
              }}
            />
          </div>

          {/* Password Input */}
          <div className="form-group" style={{ margin: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
              <label
                htmlFor="password"
                style={{
                  fontSize: "12px",
                  fontWeight: "700",
                  color: "var(--text-secondary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--text-muted)",
                  fontSize: "11px",
                  fontWeight: "600",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <input
              id="password"
              type={showPassword ? "text" : "password"}
              className="form-input"
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              style={{
                width: "100%",
                height: "48px",
                padding: "12px 16px",
                fontSize: "16px", // Prevents auto-zoom on iOS
                background: "#07080B",
                border: "1px solid rgba(255, 255, 255, 0.14)",
                borderRadius: "12px",
                color: "#FFFFFF",
                boxSizing: "border-box",
                outline: "none",
              }}
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-lime"
            style={{
              width: "100%",
              height: "48px",
              fontSize: "15px",
              fontWeight: "700",
              borderRadius: "12px",
              marginTop: "6px",
              cursor: loading ? "not-allowed" : "pointer",
              boxShadow: "0 4px 20px rgba(204, 255, 0, 0.3)",
            }}
          >
            {loading ? "Signing in..." : "Sign In to Fitlog →"}
          </button>
        </form>

        {/* Security / Multi-user Footer */}
        <div style={{ marginTop: "24px", textAlign: "center", borderTop: "1px solid rgba(255, 255, 255, 0.06)", paddingTop: "16px" }}>
          <p style={{ fontSize: "11px", color: "var(--text-dim)", margin: 0 }}>
            Protected by Supabase Auth with per-user data isolation.
          </p>
        </div>
      </div>
    </div>
  );
}
