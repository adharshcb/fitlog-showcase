"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import Toast from "../components/ui/Toast";

interface Category {
  id: string;
  name: string;
}

interface Expense {
  id: string;
  category: string;
  amount: number;
  description: string | null;
  date: string;
  created_at: string;
}

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(n);

const today = () => new Date().toISOString().split("T")[0];

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Refs
  const categoryRef = useRef<HTMLSelectElement>(null);

  // Expense form state
  const [category, setCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(today());

  // Add expense section modal state
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Add category state
  const [showCatForm, setShowCatForm] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [addingCat, setAddingCat] = useState(false);

  // Filter & Sort state
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<"date-desc" | "date-asc" | "amount-desc" | "amount-asc">("date-desc");

  // Toast
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "error";
    show: boolean;
  }>({ msg: "", type: "success", show: false });

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type, show: true });
    setTimeout(() => setToast((t) => ({ ...t, show: false })), 3000);
  }, []);

  const router = useRouter();

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  useEffect(() => {
    let active = true;
    async function loadData() {
      try {
        const [catRes, expRes] = await Promise.all([
          fetch("/api/categories"),
          fetch("/api/expenses"),
        ]);

        if (catRes.status === 401 || expRes.status === 401) {
          router.push("/login");
          return;
        }

        if (catRes.ok && expRes.ok) {
          const catData: Category[] = await catRes.json();
          const expData: Expense[] = await expRes.json();
          if (active) {
            setCategories(catData);
            setExpenses(expData);
            if (catData.length > 0 && !category) setCategory(catData[0].name);
          }
        }
      } catch {
        if (active) {
          showToast("Could not load expenses", "error");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadData();
    return () => {
      active = false;
    };
  }, [router, category, showToast]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      showToast("Please enter a valid amount", "error");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, amount, description, date }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const newExp = await res.json();
      setExpenses((prev) => [newExp, ...prev]);
      setAmount("");
      setDescription("");
      setDate(today());
      setIsAddOpen(false);
      showToast("Expense recorded successfully");
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to add", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this expense record?")) return;
    try {
      const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      showToast("Expense deleted");
    } catch {
      showToast("Could not delete expense", "error");
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setAddingCat(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newCatName.trim() }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      const added = await res.json();
      setCategories((prev) => [...prev, added].sort((a, b) => a.name.localeCompare(b.name)));
      setCategory(added.name);
      setNewCatName("");
      setShowCatForm(false);
      showToast(`Category "${added.name}" created`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Failed to add category", "error");
    } finally {
      setAddingCat(false);
    }
  };

  // Calculations
  const total = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);
  
  const thisMonthTotal = useMemo(() => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    return expenses
      .filter((e) => e.date.startsWith(currentMonth))
      .reduce((sum, e) => sum + e.amount, 0);
  }, [expenses]);

  const byCategory = useMemo(() => {
    return categories.reduce(
      (acc, cat) => {
        acc[cat.name] = expenses
          .filter((e) => e.category === cat.name)
          .reduce((s, e) => s + e.amount, 0);
        return acc;
      },
      {} as Record<string, number>
    );
  }, [categories, expenses]);

  // Filter & Search & Sort
  const filteredExpenses = useMemo(() => {
    let result = expenses;
    if (selectedCategory) {
      result = result.filter((e) => e.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (e) =>
          e.category.toLowerCase().includes(q) ||
          (e.description && e.description.toLowerCase().includes(q)) ||
          e.amount.toString().includes(q)
      );
    }

    return [...result].sort((a, b) => {
      if (sortOrder === "date-desc") return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (sortOrder === "date-asc") return new Date(a.date).getTime() - new Date(b.date).getTime();
      if (sortOrder === "amount-desc") return b.amount - a.amount;
      if (sortOrder === "amount-asc") return a.amount - b.amount;
      return 0;
    });
  }, [expenses, selectedCategory, searchQuery, sortOrder]);

  const dateFormatted = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#07080B",
        color: "#F8FAFC",
        padding: "16px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: "1120px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
        {/* ── Standalone Independent Top Header ── */}
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "14px",
            padding: "18px 22px",
            background: "linear-gradient(180deg, #131622 0%, #0D0F17 100%)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderRadius: "18px",
            boxShadow: "0 10px 30px rgba(0, 0, 0, 0.5)",
          }}
        >
          {/* Brand & Date */}
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "42px",
                height: "42px",
                borderRadius: "12px",
                background: "rgba(16, 185, 129, 0.12)",
                border: "1px solid rgba(16, 185, 129, 0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#10B981",
                fontSize: "20px",
                fontWeight: "900",
              }}
            >
              ₹
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h1 style={{ fontSize: "20px", fontWeight: "900", letterSpacing: "-0.03em", margin: 0 }}>
                  EXPENSE TRACKER
                </h1>
                <span
                  style={{
                    fontSize: "10px",
                    fontWeight: "800",
                    padding: "2px 7px",
                    borderRadius: "6px",
                    background: "rgba(16, 185, 129, 0.18)",
                    color: "#10B981",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                    letterSpacing: "0.05em",
                  }}
                >
                  STANDALONE
                </span>
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                {dateFormatted} • Independent Financial Ledger
              </div>
            </div>
          </div>

          {/* Action Controls */}
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="btn btn-lime"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "13.5px",
                fontWeight: "700",
                padding: "8px 16px",
                boxShadow: "0 4px 16px rgba(204, 255, 0, 0.25)",
              }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.8">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>+ Add Expense</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="btn btn-secondary btn-sm"
              title="Sign out"
              style={{ fontSize: "12px", padding: "8px 12px" }}
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* ── Financial Stats Overview ── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
          {/* Card 1: Total Outlay */}
          <div
            className="card"
            style={{
              padding: "20px",
              background: "linear-gradient(180deg, rgba(16, 185, 129, 0.08) 0%, rgba(18, 20, 28, 0.7) 100%)",
              border: "1px solid rgba(16, 185, 129, 0.25)",
            }}
          >
            <div style={{ fontSize: "11.5px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>
              Total All-Time Outlay
            </div>
            <div style={{ fontSize: "28px", fontWeight: "900", fontFamily: "var(--font-mono)", color: "#10B981", margin: "6px 0" }}>
              {fmt(total)}
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
              Across {expenses.length} recorded entries
            </div>
          </div>

          {/* Card 2: This Month's Spending */}
          <div
            className="card"
            style={{
              padding: "20px",
              background: "linear-gradient(180deg, rgba(34, 211, 238, 0.08) 0%, rgba(18, 20, 28, 0.7) 100%)",
              border: "1px solid rgba(34, 211, 238, 0.25)",
            }}
          >
            <div style={{ fontSize: "11.5px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>
              This Month Spend
            </div>
            <div style={{ fontSize: "28px", fontWeight: "900", fontFamily: "var(--font-mono)", color: "var(--cyan)", margin: "6px 0" }}>
              {fmt(thisMonthTotal)}
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
              Current billing period
            </div>
          </div>

          {/* Card 3: Categories & Average */}
          <div
            className="card"
            style={{
              padding: "20px",
              background: "linear-gradient(180deg, rgba(204, 255, 0, 0.06) 0%, rgba(18, 20, 28, 0.7) 100%)",
              border: "1px solid rgba(204, 255, 0, 0.2)",
            }}
          >
            <div style={{ fontSize: "11.5px", fontWeight: "700", color: "var(--text-muted)", textTransform: "uppercase" }}>
              Active Categories
            </div>
            <div style={{ fontSize: "28px", fontWeight: "900", fontFamily: "var(--font-mono)", color: "var(--accent)", margin: "6px 0" }}>
              {categories.length}
            </div>
            <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
              Avg {fmt(expenses.length > 0 ? total / expenses.length : 0)} / record
            </div>
          </div>
        </div>

        {/* ── Category Breakdown Cards ── */}
        <div className="card" style={{ padding: "18px 20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px", flexWrap: "wrap", gap: "8px" }}>
            <div style={{ fontSize: "13px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--text-muted)" }}>
              Spending by Category
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => setShowCatForm((v) => !v)}
              style={{ fontSize: "12px" }}
            >
              {showCatForm ? "✕ Close Form" : "+ Create New Category"}
            </button>
          </div>

          {/* New Category Form */}
          {showCatForm && (
            <form onSubmit={handleAddCategory} style={{ marginBottom: "14px", display: "flex", gap: "8px" }}>
              <input
                type="text"
                placeholder="Category name (e.g. Electrical, Materials, Supplements)..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="form-input"
                style={{ flex: 1 }}
                autoFocus
                required
              />
              <button type="submit" className="btn btn-lime btn-sm" disabled={addingCat || !newCatName.trim()}>
                {addingCat ? "Saving..." : "Save Category"}
              </button>
            </form>
          )}

          {/* Categories Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
            {categories.map((cat) => {
              const catTotal = byCategory[cat.name] ?? 0;
              const isSelected = selectedCategory === cat.name;
              return (
                <div
                  key={cat.id}
                  onClick={() => setSelectedCategory(isSelected ? null : cat.name)}
                  style={{
                    padding: "12px 14px",
                    borderRadius: "12px",
                    background: isSelected ? "rgba(204, 255, 0, 0.12)" : "rgba(255, 255, 255, 0.03)",
                    border: isSelected ? "1.5px solid var(--accent)" : "1px solid rgba(255, 255, 255, 0.08)",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ fontSize: "12px", fontWeight: "700", color: isSelected ? "var(--accent)" : "var(--text)", display: "flex", justifyContent: "space-between" }}>
                    <span>{cat.name}</span>
                    {isSelected && <span style={{ fontSize: "10px", color: "var(--accent)" }}>✓ Active</span>}
                  </div>
                  <div style={{ fontSize: "16px", fontWeight: "800", fontFamily: "var(--font-mono)", color: "#FFFFFF", marginTop: "4px" }}>
                    {fmt(catTotal)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Search, Filters & Sorting Bar ── */}
        <div
          className="card"
          style={{
            padding: "14px 18px",
            display: "flex",
            flexDirection: "column",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
            {/* Search Input */}
            <div style={{ position: "relative", flex: "1", minWidth: "220px" }}>
              <input
                type="text"
                placeholder="Search by note, category, or amount..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="form-input"
                style={{ width: "100%", paddingLeft: "36px", height: "40px", fontSize: "13px" }}
              />
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-dim)" }}
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>

            {/* Sort Dropdown */}
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Sort:</span>
              <select
                className="form-select"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as "date-desc" | "date-asc" | "amount-desc" | "amount-asc")}
                style={{ height: "40px", fontSize: "13px", padding: "6px 12px" }}
              >
                <option value="date-desc">Newest Date First</option>
                <option value="date-asc">Oldest Date First</option>
                <option value="amount-desc">Highest Amount</option>
                <option value="amount-asc">Lowest Amount</option>
              </select>
            </div>
          </div>

          {/* Active Filter Chips */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
            <button
              type="button"
              onClick={() => setSelectedCategory(null)}
              className={`badge ${selectedCategory === null ? "badge-lime" : "badge-muted"}`}
              style={{ cursor: "pointer", padding: "6px 12px", border: "none", fontSize: "12px" }}
            >
              All Records ({expenses.length})
            </button>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat.id}
                onClick={() => setSelectedCategory(selectedCategory === cat.name ? null : cat.name)}
                className={`badge ${selectedCategory === cat.name ? "badge-lime" : "badge-muted"}`}
                style={{ cursor: "pointer", padding: "6px 12px", border: "none", fontSize: "12px" }}
              >
                {cat.name} ({expenses.filter((e) => e.category === cat.name).length})
              </button>
            ))}
          </div>
        </div>

        {/* ── Transaction Ledger Records ── */}
        <div className="card" style={{ padding: "20px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <h2 style={{ fontSize: "16px", fontWeight: "800", letterSpacing: "-0.02em", margin: 0 }}>
              {selectedCategory ? `${selectedCategory} Records` : "Transaction Ledger"} ({filteredExpenses.length})
            </h2>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategory(null)}
                className="btn btn-ghost btn-xs"
                style={{ color: "var(--accent)" }}
              >
                Clear Filter ✕
              </button>
            )}
          </div>

          {loading ? (
            <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
              Loading financial records...
            </div>
          ) : filteredExpenses.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 20px", color: "var(--text-muted)" }}>
              <p style={{ fontSize: "14px", marginBottom: "10px" }}>No expenses found matching your filter.</p>
              <button type="button" onClick={() => setIsAddOpen(true)} className="btn btn-lime btn-sm">
                + Add First Expense
              </button>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {filteredExpenses.map((e) => (
                <div
                  key={e.id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px 16px",
                    background: "rgba(255, 255, 255, 0.025)",
                    border: "1px solid rgba(255, 255, 255, 0.05)",
                    borderRadius: "12px",
                    gap: "12px",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "4px" }}>
                      <span
                        className="badge badge-muted"
                        style={{
                          fontSize: "11px",
                          fontWeight: "700",
                          background: "rgba(255, 255, 255, 0.08)",
                          color: "var(--text)",
                        }}
                      >
                        {e.category}
                      </span>
                      <span style={{ fontSize: "11.5px", color: "var(--text-dim)" }}>
                        {new Date(e.date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    {e.description ? (
                      <div style={{ fontSize: "13.5px", color: "var(--text)", fontWeight: "500", wordBreak: "break-word" }}>
                        {e.description}
                      </div>
                    ) : (
                      <div style={{ fontSize: "12px", color: "var(--text-dim)", fontStyle: "italic" }}>
                        No description provided
                      </div>
                    )}
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "14px", flexShrink: 0 }}>
                    <span
                      style={{
                        fontSize: "16px",
                        fontWeight: "900",
                        fontFamily: "var(--font-mono)",
                        color: "#10B981",
                        letterSpacing: "-0.02em",
                      }}
                    >
                      {fmt(e.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDelete(e.id)}
                      className="btn btn-danger btn-xs"
                      title="Delete expense"
                      style={{ padding: "4px 8px", borderRadius: "6px" }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Add Expense Modal ── */}
        {isAddOpen && (
          <div
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0, 0, 0, 0.78)",
              backdropFilter: "blur(6px)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
            }}
            onClick={() => setIsAddOpen(false)}
          >
            <div
              className="card"
              style={{
                width: "100%",
                maxWidth: "480px",
                background: "#11141E",
                border: "1px solid rgba(204, 255, 0, 0.3)",
                boxShadow: "0 24px 48px rgba(0, 0, 0, 0.8)",
                borderRadius: "20px",
                padding: "24px",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
                <h3 style={{ fontSize: "18px", fontWeight: "800", margin: 0 }}>Record New Expense</h3>
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--text-muted)",
                    fontSize: "18px",
                    cursor: "pointer",
                  }}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleAdd} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Category</label>
                  <select
                    ref={categoryRef}
                    className="form-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Amount (₹)</label>
                  <input
                    type="number"
                    step="1"
                    className="form-input font-mono"
                    placeholder="e.g. 5000"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Description / Note</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. 50 bags Ultratech cement / Protein whey"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                <div className="form-group" style={{ margin: 0 }}>
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>

                <div style={{ display: "flex", gap: "10px", marginTop: "8px" }}>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn btn-lime"
                    style={{ flex: 1, height: "44px", fontWeight: "700" }}
                  >
                    {submitting ? "Saving..." : "✓ Save Expense"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddOpen(false)}
                    className="btn btn-secondary"
                    style={{ height: "44px" }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <Toast {...toast} />
      </div>
    </div>
  );
}
