"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { User } from "@supabase/supabase-js";

interface ApiKey {
  id: string;
  name: string;
  key_prefix: string;
  last_used_at: string | null;
  created_at: string;
  is_active: boolean;
}

export default function SettingsClient({ prompt }: { prompt: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [keyName, setKeyName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadData() {
      try {
        const supabase = createClient();
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser();

        if (currentUser) {
          setUser(currentUser);
          const res = await fetch("/api/user/keys");
          const data = await res.json();
          if (data.success && Array.isArray(data.keys)) {
            setKeys(data.keys);
          }
        }
      } catch (err) {
        console.error("Failed to load user settings:", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsCreating(true);
    try {
      const res = await fetch("/api/user/keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: keyName || "ChatGPT Custom Action" }),
      });

      const data = await res.json();
      if (data.success && data.key) {
        setNewlyCreatedKey(data.key.raw_key);
        setKeys((prev) => [
          {
            id: data.key.id,
            name: data.key.name,
            key_prefix: data.key.key_prefix,
            last_used_at: null,
            created_at: data.key.created_at,
            is_active: true,
          },
          ...prev,
        ]);
        setKeyName("");
      } else {
        setError(data.error || "Failed to create API key");
      }
    } catch {
      setError("Network error while creating API key");
    } finally {
      setIsCreating(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    if (!confirm("Are you sure you want to revoke this API key? ChatGPT actions using this key will stop working.")) {
      return;
    }

    setRevokingId(keyId);
    try {
      const res = await fetch(`/api/user/keys?id=${keyId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setKeys((prev) => prev.filter((k) => k.id !== keyId));
      } else {
        alert(data.error || "Failed to revoke key");
      }
    } catch {
      alert("Network error while revoking key");
    } finally {
      setRevokingId(null);
    }
  };

  const handleCopyKey = () => {
    if (newlyCreatedKey) {
      navigator.clipboard.writeText(newlyCreatedKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: "40px 16px", textAlign: "center" }}>
        <div className="card" style={{ maxWidth: "600px", margin: "0 auto", padding: "30px" }}>
          <p style={{ color: "var(--text-secondary)" }}>Loading account settings...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container" style={{ padding: "40px 16px", textAlign: "center" }}>
        <div className="card" style={{ maxWidth: "500px", margin: "0 auto", padding: "30px" }}>
          <h2>Authentication Required</h2>
          <p style={{ color: "var(--text-secondary)", margin: "16px 0" }}>
            Please sign in to manage your account and ChatGPT API keys.
          </p>
          <a href="/login" className="btn btn-primary">
            Sign In
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ maxWidth: "880px", margin: "0 auto", padding: "24px 16px" }}>
      {/* Header */}
      <div style={{ marginBottom: "28px" }}>
        <h1 style={{ fontSize: "28px", fontWeight: "700", letterSpacing: "-0.5px", marginBottom: "6px" }}>
          Settings & Integrations
        </h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "14px" }}>
          Manage your account profile and connect ChatGPT or external AI agents.
        </p>
      </div>

      {/* User Profile Card */}
      <div className="card" style={{ marginBottom: "24px", padding: "24px" }}>
        <h2 style={{ fontSize: "18px", fontWeight: "600", marginBottom: "16px" }}>Account Profile</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px" }}>
          <div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "4px" }}>
              Email Address
            </div>
            <div style={{ fontSize: "15px", fontWeight: "500" }}>{user.email}</div>
          </div>
          <div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "4px" }}>
              User ID (UUID)
            </div>
            <code
              style={{
                fontSize: "12px",
                background: "rgba(255, 255, 255, 0.06)",
                padding: "3px 6px",
                borderRadius: "4px",
                wordBreak: "break-all",
              }}
            >
              {user.id}
            </code>
          </div>
        </div>
      </div>

      {/* Mobile App Installation Card */}
      <div
        className="card"
        style={{
          marginBottom: "24px",
          padding: "24px",
          background: "linear-gradient(180deg, rgba(204, 255, 0, 0.04) 0%, rgba(18, 20, 28, 0.6) 100%)",
          border: "1px solid rgba(204, 255, 0, 0.18)",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "700" }}>Fitlog Mobile Web App (PWA)</h2>
              <span className="badge badge-lime" style={{ fontSize: "10px", padding: "2px 6px" }}>PRO</span>
            </div>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", maxWidth: "560px" }}>
              Install Fitlog directly onto your Android, iPhone, or iPad for full-screen athletic workout tracking, faster launch, and offline caching.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new CustomEvent("fitlog-trigger-install-prompt"));
            }}
            className="btn btn-lime"
            style={{ display: "inline-flex", alignItems: "center", gap: "8px", whiteSpace: "nowrap" }}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Install App on Device</span>
          </button>
        </div>
      </div>

      {/* ChatGPT API Keys Management */}
      <div className="card" style={{ marginBottom: "24px", padding: "24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginBottom: "18px" }}>
          <div>
            <h2 style={{ fontSize: "18px", fontWeight: "600", marginBottom: "4px" }}>ChatGPT & AI Integration Keys</h2>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", maxWidth: "560px" }}>
              Generate personal API keys to authenticate Custom GPTs in ChatGPT. Each key can read, update and delete your fitness records. Keep your GPT private.
            </p>
          </div>
        </div>

        {/* Newly Created Key Alert */}
        {newlyCreatedKey && (
          <div
            style={{
              background: "rgba(16, 185, 129, 0.12)",
              border: "1px solid rgba(16, 185, 129, 0.4)",
              borderRadius: "8px",
              padding: "16px",
              marginBottom: "20px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
              <span style={{ fontSize: "18px" }}>🔑</span>
              <span style={{ fontWeight: "600", color: "#10b981", fontSize: "14px" }}>
                API Key Generated Successfully!
              </span>
            </div>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "12px" }}>
              Copy this key now. For your security, <strong>you will not be able to view it again</strong> once you refresh or leave this page.
            </p>
            <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
              <input
                type="text"
                readOnly
                value={newlyCreatedKey}
                style={{
                  flex: "1",
                  minWidth: "260px",
                  padding: "10px 12px",
                  fontSize: "13px",
                  fontFamily: "monospace",
                  background: "rgba(0, 0, 0, 0.4)",
                  border: "1px solid rgba(16, 185, 129, 0.5)",
                  borderRadius: "6px",
                  color: "#fff",
                }}
              />
              <button
                type="button"
                onClick={handleCopyKey}
                className="btn btn-primary"
                style={{ background: copied ? "#10b981" : undefined }}
              >
                {copied ? "✓ Copied!" : "Copy Key"}
              </button>
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div
            style={{
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              color: "#ef4444",
              padding: "12px",
              borderRadius: "6px",
              fontSize: "13px",
              marginBottom: "16px",
            }}
          >
            {error}
          </div>
        )}

        {/* Create Key Form */}
        <form onSubmit={handleCreateKey} style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "24px" }}>
          <input
            type="text"
            placeholder="Key label (e.g. My Phone ChatGPT)"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            style={{
              flex: "1",
              minWidth: "220px",
              padding: "9px 12px",
              borderRadius: "6px",
              border: "1px solid var(--border-color)",
              background: "rgba(255, 255, 255, 0.04)",
              color: "var(--text-primary)",
              fontSize: "14px",
            }}
          />
          <button type="submit" disabled={isCreating} className="btn btn-primary" style={{ flexShrink: 0 }}>
            {isCreating ? "Creating..." : "+ Generate New API Key"}
          </button>
        </form>

        {/* Keys Table */}
        <h3 style={{ fontSize: "14px", fontWeight: "600", marginBottom: "12px", textTransform: "uppercase", color: "var(--text-muted)" }}>
          Active API Keys ({keys.length})
        </h3>

        {keys.length === 0 ? (
          <div style={{ textAlign: "center", padding: "24px", color: "var(--text-muted)", fontSize: "13px" }}>
            No API keys created yet. Generate one above to connect ChatGPT.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-color)", textAlign: "left" }}>
                  <th style={{ padding: "10px 8px", color: "var(--text-muted)" }}>Name</th>
                  <th style={{ padding: "10px 8px", color: "var(--text-muted)" }}>Key Prefix</th>
                  <th style={{ padding: "10px 8px", color: "var(--text-muted)" }}>Created</th>
                  <th style={{ padding: "10px 8px", color: "var(--text-muted)" }}>Last Used</th>
                  <th style={{ padding: "10px 8px", color: "var(--text-muted)", textAlign: "right" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {keys.map((k) => (
                  <tr key={k.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                    <td style={{ padding: "12px 8px", fontWeight: "500" }}>{k.name}</td>
                    <td style={{ padding: "12px 8px" }}>
                      <code style={{ background: "rgba(255,255,255,0.06)", padding: "2px 6px", borderRadius: "4px" }}>
                        {k.key_prefix}
                      </code>
                    </td>
                    <td style={{ padding: "12px 8px", color: "var(--text-secondary)" }}>
                      {new Date(k.created_at).toLocaleDateString()}
                    </td>
                    <td style={{ padding: "12px 8px", color: "var(--text-secondary)" }}>
                      {k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : "Never"}
                    </td>
                    <td style={{ padding: "12px 8px", textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => handleRevokeKey(k.id)}
                        disabled={revokingId === k.id}
                        className="btn btn-secondary btn-sm"
                        style={{ color: "#ef4444", borderColor: "rgba(239,68,68,0.3)" }}
                      >
                        {revokingId === k.id ? "Revoking..." : "Revoke"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ChatGPT Setup Guide */}
      <div className="card" style={{ padding: "24px" }}>
        <h2 style={{ fontSize: "18px", fontWeight: "600", marginBottom: "12px" }}>
          How to Setup Your Custom GPT in ChatGPT
        </h2>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "14px", color: "var(--text-secondary)" }}>
          <div style={{ display: "flex", gap: "10px" }}>
            <span style={{ fontWeight: "700", color: "var(--primary-color)" }}>1.</span>
            <span>
              In ChatGPT, go to <strong>Explore GPTs</strong> &rarr; <strong>Create a GPT</strong> (or edit your existing fitness GPT).
            </span>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <span style={{ fontWeight: "700", color: "var(--primary-color)" }}>2.</span>
            <span>
              Under the <strong>Configure</strong> tab, scroll down to <strong>Actions</strong> and click <strong>Create new action</strong>.
            </span>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <span style={{ fontWeight: "700", color: "var(--primary-color)" }}>3.</span>
            <span>
              Import the schema from this URL. Check that the server in the schema matches your deployment before connecting a key.
              <br />
              <code style={{ display: "inline-block", marginTop: "4px", background: "rgba(255,255,255,0.06)", padding: "4px 8px", borderRadius: "4px", color: "#fff" }}>
                {window.location.origin}/docs/openapi-spec.yaml
              </code>
            </span>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <span style={{ fontWeight: "700", color: "var(--primary-color)" }}>4.</span>
            <span>
              Under <strong>Authentication</strong>, select <strong>API Key</strong> &rarr; Auth Type: <strong>Bearer</strong> &rarr; Paste your personal API key (starting with <code>fit_usr_...</code>).
            </span>
          </div>
          <div style={{ display: "flex", gap: "10px" }}>
            <span style={{ fontWeight: "700", color: "var(--accent)" }}>5.</span>
            <span>
              In the <strong>Instructions</strong> box, paste the Fitlog System Prompt below:
            </span>
          </div>

          <div
            style={{
              background: "#07080B",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-sm)",
              padding: "12px",
              marginTop: "4px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ fontSize: "12px", fontWeight: "700", color: "var(--accent)" }}>
                Custom GPT System Prompt
              </span>
              <button
                type="button"
                className="btn btn-lime btn-xs"
                onClick={() => {
                  navigator.clipboard.writeText(prompt);
                  alert("Copied System Prompt to clipboard!");
                }}
              >
                📋 Copy System Prompt
              </button>
            </div>
            <pre
              style={{
                fontSize: "11px",
                fontFamily: "var(--font-mono)",
                color: "var(--text-secondary)",
                maxHeight: "180px",
                overflowY: "auto",
                whiteSpace: "pre-wrap",
                margin: 0,
              }}
            >
              {prompt}
            </pre>
          </div>

          <div style={{ display: "flex", gap: "10px", marginTop: "6px" }}>
            <span style={{ fontWeight: "700", color: "var(--accent)" }}>6.</span>
            <span>
              Keep the GPT private. Try <em>&quot;Show today’s workout without changing anything.&quot;</em>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
