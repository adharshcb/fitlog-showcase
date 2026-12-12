"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Toast from "../components/ui/Toast";
import QuickLogSheet from "../components/ui/QuickLogSheet";
import DateNavigator from "../components/ui/DateNavigator";
import { NutritionSummary, MealWithFoods } from "@/lib/services/fitness/context";
import { FoodLog } from "@/lib/services/fitness/food-logs";
import { FoodItem } from "@/lib/services/fitness/food-items";

export default function NutritionPage() {
  const [activeTab, setActiveTab] = useState<"timeline" | "products">("timeline");
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [nutritionData, setNutritionData] = useState<NutritionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [quickLogOpen, setQuickLogOpen] = useState(false);

  // Products Library State
  const [products, setProducts] = useState<FoodItem[]>([]);
  const [productQuery, setProductQuery] = useState("");
  const [productsLoading, setProductsLoading] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Product Form State
  const [prodName, setProdName] = useState("");
  const [prodBrand, setProdBrand] = useState("");
  const [prodServingSize, setProdServingSize] = useState("100");
  const [prodServingUnit, setProdServingUnit] = useState("g");
  const [prodCalories, setProdCalories] = useState("");
  const [prodProtein, setProdProtein] = useState("");
  const [prodCarbs, setProdCarbs] = useState("");
  const [prodFat, setProdFat] = useState("");
  const [prodFibre, setProdFibre] = useState("");
  const [prodAliases, setProdAliases] = useState("");

  const [toast, setToast] = useState({ msg: "", type: "success" as "success" | "error", show: false });
  const router = useRouter();

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type, show: true });
    setTimeout(() => setToast((t) => ({ ...t, show: false })), 3000);
  }, []);

  const refreshNutrition = useCallback(async (date: string) => {
    try {
      const res = await fetch(`/api/fitness/context?type=nutrition&date=${date}`);
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) throw new Error("Failed to load nutrition");
      const data: NutritionSummary = await res.json();
      setNutritionData(data);
    } catch {
      showToast("Could not load nutrition data", "error");
    }
  }, [router, showToast]);

  const loadProducts = useCallback(async (q?: string) => {
    setProductsLoading(true);
    try {
      const url = q ? `/api/fitness/food-items?query=${encodeURIComponent(q)}` : "/api/fitness/food-items";
      const res = await fetch(url);
      if (res.ok) {
        const data: FoodItem[] = await res.json();
        setProducts(data);
      }
    } catch {
      showToast("Could not load products catalog", "error");
    } finally {
      setProductsLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    let active = true;
    async function loadDateNutrition() {
      try {
        const res = await fetch(`/api/fitness/context?type=nutrition&date=${selectedDate}`);
        if (res.status === 401) {
          router.push("/login");
          return;
        }
        if (!res.ok) throw new Error("Failed to load nutrition");
        const data: NutritionSummary = await res.json();
        if (active) {
          setNutritionData(data);
        }
      } catch {
        if (active) {
          showToast("Could not load nutrition data", "error");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDateNutrition();
    return () => {
      active = false;
    };
  }, [selectedDate, router, showToast]);

  useEffect(() => {
    if (activeTab === "products") {
      queueMicrotask(() => { void loadProducts(productQuery); });
    }
  }, [activeTab, productQuery, loadProducts]);

  const handleDeleteMeal = async (mealId: string) => {
    if (!confirm("Delete this meal and its food items?")) return;
    try {
      const res = await fetch(`/api/fitness/meals/${mealId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      showToast("Meal deleted");
      refreshNutrition(selectedDate);
    } catch {
      showToast("Could not delete meal", "error");
    }
  };

  const handleDeleteFoodLog = async (foodLogId: string) => {
    if (!confirm("Delete this food item?")) return;
    try {
      const res = await fetch(`/api/fitness/food-logs/${foodLogId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      showToast("Food item removed");
      refreshNutrition(selectedDate);
    } catch {
      showToast("Could not delete food item", "error");
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodCalories.trim()) {
      showToast("Product name and calories are required", "error");
      return;
    }
    setSavingProduct(true);
    try {
      const aliasesList = prodAliases
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);

      const res = await fetch("/api/fitness/food-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: prodName.trim(),
          brand: prodBrand.trim() || undefined,
          serving_size: prodServingSize ? parseFloat(prodServingSize) : 100,
          serving_unit: prodServingUnit.trim() || "g",
          calories_per_serving: parseFloat(prodCalories),
          protein_per_serving: prodProtein ? parseFloat(prodProtein) : 0,
          carbs_per_serving: prodCarbs ? parseFloat(prodCarbs) : 0,
          fat_per_serving: prodFat ? parseFloat(prodFat) : 0,
          fibre_per_serving: prodFibre ? parseFloat(prodFibre) : 0,
          aliases: aliasesList,
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to save product");
      }

      showToast(`Saved product: ${prodName.trim()}`);
      setProdName("");
      setProdBrand("");
      setProdCalories("");
      setProdProtein("");
      setProdCarbs("");
      setProdFat("");
      setProdFibre("");
      setProdAliases("");
      setShowProductForm(false);
      loadProducts(productQuery);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Error saving product", "error");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Delete product "${name}" from catalog?`)) return;
    try {
      const res = await fetch(`/api/fitness/food-items/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      showToast(`Deleted ${name}`);
      loadProducts(productQuery);
    } catch {
      showToast("Could not delete product", "error");
    }
  };

  const handleQuickLogProduct = async (product: FoodItem) => {
    try {
      const res = await fetch("/api/fitness/meals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          meal_type: "Snack",
          foods: [
            {
              food_name: product.name,
              food_item_id: product.id,
              quantity: product.serving_size,
              unit: product.serving_unit,
              calories: product.calories_per_serving,
              protein_g: product.protein_per_serving,
              carbs_g: product.carbs_per_serving,
              fat_g: product.fat_per_serving,
              fibre_g: product.fibre_per_serving,
              is_estimated: false,
            },
          ],
        }),
      });

      if (res.ok) {
        showToast(`Logged 1 serving of ${product.name}!`);
        refreshNutrition(selectedDate);
      } else {
        showToast("Failed to log product", "error");
      }
    } catch {
      showToast("Network error logging product", "error");
    }
  };

  const meals: MealWithFoods[] = nutritionData?.meals || [];
  const totalCals = nutritionData?.total_calories || 0;
  const totalProtein = nutritionData?.total_protein_g || 0;
  const totalCarbs = nutritionData?.total_carbs_g || 0;
  const totalFat = nutritionData?.total_fat_g || 0;
  const totalFibre = nutritionData?.total_fibre_g || 0;

  return (
    <div className="dash-animate-in" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* ── Top Header ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "10px" }}>
        <div>
          <div style={{ fontSize: "11px", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--text-muted)" }}>
            Macros & Nutrition
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: "800", marginTop: "2px", letterSpacing: "-0.03em" }}>
            Daily Fuel
          </h1>
        </div>

        <div style={{ display: "flex", gap: "8px" }}>
          {activeTab === "products" ? (
            <button
              type="button"
              onClick={() => setShowProductForm((v) => !v)}
              className="btn btn-lime btn-sm"
              style={{ display: "flex", alignItems: "center", gap: "5px" }}
            >
              <span>{showProductForm ? "✕ Close" : "+ New Product"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setQuickLogOpen(true)}
              className="btn btn-lime btn-sm"
              style={{ display: "flex", alignItems: "center", gap: "5px" }}
            >
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Log Meal</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Tab Segment Strip ── */}
      <div className="tab-strip">
        <button
          type="button"
          className={`tab-item ${activeTab === "timeline" ? "active" : ""}`}
          onClick={() => setActiveTab("timeline")}
        >
          Daily Timeline & Macros
        </button>
        <button
          type="button"
          className={`tab-item ${activeTab === "products" ? "active" : ""}`}
          onClick={() => setActiveTab("products")}
        >
          Food Catalog ({products.length})
        </button>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 1: DAILY TIMELINE & MACROS
          ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "timeline" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* ── Custom Themed Date Navigator with Calendar Popover ── */}
          <DateNavigator
            selectedDate={selectedDate}
            onChangeDate={setSelectedDate}
          />

          {/* ── Macro Totals Card ── */}
          <div className="card" style={{ borderLeft: "3px solid var(--accent)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <h3 style={{ fontSize: "15px", fontWeight: "700" }}>Daily Macro Summary</h3>
              <span className="badge badge-muted">{nutritionData?.meal_count || 0} meals</span>
            </div>

            {/* 4-Stat Grid */}
            <div className="stat-grid" style={{ marginBottom: "16px" }}>
              <div className="stat-card">
                <div className="stat-label">Calories</div>
                <div className="stat-value font-mono" style={{ color: "#F59E0B" }}>
                  {Math.round(totalCals)}
                </div>
                <div className="stat-delta neutral">kcal consumed</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Protein</div>
                <div className="stat-value font-mono" style={{ color: "var(--cyan)" }}>
                  {Math.round(totalProtein)}g
                </div>
                <div className="stat-delta positive">Target: 160g</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Carbs</div>
                <div className="stat-value font-mono" style={{ color: "var(--success)" }}>
                  {Math.round(totalCarbs)}g
                </div>
                <div className="stat-delta neutral">Energy source</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Fat / Fibre</div>
                <div className="stat-value font-mono" style={{ fontSize: "18px", color: "var(--purple)" }}>
                  {Math.round(totalFat)}g / {Math.round(totalFibre)}g
                </div>
                <div className="stat-delta neutral">Essential lipids</div>
              </div>
            </div>

            {/* Progress Bars */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "3px" }}>
                  <span style={{ fontWeight: "600", color: "#F59E0B" }}>Calories</span>
                  <span style={{ fontFamily: "var(--font-mono)", color: "var(--text)" }}>{Math.round(totalCals)} / 2,400 kcal</span>
                </div>
                <div style={{ height: "6px", background: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.min((totalCals / 2400) * 100, 100)}%`, background: "#F59E0B", borderRadius: "3px" }} />
                </div>
              </div>

              <div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "3px" }}>
                  <span style={{ fontWeight: "600", color: "var(--cyan)" }}>Protein</span>
                  <span style={{ fontFamily: "var(--font-mono)", color: "var(--text)" }}>{Math.round(totalProtein)} / 160 g</span>
                </div>
                <div style={{ height: "6px", background: "rgba(255,255,255,0.06)", borderRadius: "3px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${Math.min((totalProtein / 160) * 100, 100)}%`, background: "var(--cyan)", borderRadius: "3px" }} />
                </div>
              </div>
            </div>
          </div>

          {/* ── Logged Meals List ── */}
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: "700" }}>Meals Timeline ({meals.length})</h3>

            {loading ? (
              <div className="card" style={{ textAlign: "center", padding: "30px", color: "var(--text-muted)" }}>
                Loading meals...
              </div>
            ) : meals.length === 0 ? (
              <div className="card" style={{ textAlign: "center", padding: "36px 16px" }}>
                <div style={{ fontSize: "32px", marginBottom: "8px" }}>🥑</div>
                <h3 style={{ fontSize: "16px", fontWeight: "700" }}>No Meals Recorded</h3>
                <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "6px 0 16px 0" }}>
                  No food logs on {selectedDate}. Tap &quot;+ Log Meal&quot; or ask ChatGPT.
                </p>
                <button type="button" onClick={() => setQuickLogOpen(true)} className="btn btn-lime btn-sm">
                  + Log Food Item
                </button>
              </div>
            ) : (
              meals.map((meal: MealWithFoods) => {
                const foods: FoodLog[] = meal.food_logs || [];
                const mealCals = foods.reduce((acc, f) => acc + (f.calories || 0), 0);
                const mealProt = foods.reduce((acc, f) => acc + (f.protein_g || 0), 0);
                const timeFormatted = new Date(meal.logged_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

                return (
                  <div key={meal.id} className="card" style={{ borderLeft: "3px solid var(--accent)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span className="badge badge-lime" style={{ textTransform: "capitalize" }}>
                          {meal.meal_type}
                        </span>
                        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{timeFormatted}</span>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "13px", fontWeight: "700", fontFamily: "var(--font-mono)" }}>
                          {Math.round(mealCals)} kcal &bull; {Math.round(mealProt)}g P
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteMeal(meal.id)}
                          className="btn btn-danger btn-xs"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    {meal.raw_input && (
                      <div style={{ padding: "6px 10px", background: "rgba(255,255,255,0.03)", borderRadius: "var(--radius-sm)", marginBottom: "8px", fontSize: "12px", color: "var(--text-muted)", fontStyle: "italic" }}>
                        &quot;{meal.raw_input}&quot;
                      </div>
                    )}

                    {/* Individual Food Items */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      {foods.map((f) => (
                        <div
                          key={f.id}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "6px 10px",
                            background: "rgba(255,255,255,0.02)",
                            borderRadius: "var(--radius-sm)",
                            fontSize: "12px",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <strong style={{ color: "var(--text)" }}>{f.food_name}</strong>
                            {f.quantity && <span style={{ color: "var(--text-muted)" }}>({f.quantity} {f.unit || ""})</span>}
                            {!f.is_estimated && (
                              <span className="badge badge-lime" style={{ fontSize: "9px", padding: "1px 5px" }}>
                                VERIFIED
                              </span>
                            )}
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontFamily: "var(--font-mono)" }}>
                            <span>{f.calories ? `${Math.round(f.calories)} kcal` : "—"}</span>
                            <span style={{ color: "var(--cyan)", fontWeight: "600" }}>{f.protein_g ? `${f.protein_g}g P` : "—"}</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteFoodLog(f.id)}
                              style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", fontSize: "12px", padding: "0 2px" }}
                            >
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 2: FOOD PRODUCTS CATALOG (Master database)
          ══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "products" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Add Product Form Modal / Collapsible */}
          {/* Add Product Form Modal / Collapsible */}
          {showProductForm && (
            <div className="card" style={{ border: "1px solid var(--accent)" }}>
              <h3 style={{ fontSize: "15px", fontWeight: "700", marginBottom: "12px", color: "var(--accent)" }}>
                Save Verified Product Nutrition
              </h3>
              <form onSubmit={handleSaveProduct} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {/* 2-Column Mobile-Friendly Responsive Grid */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Product Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. Biozyme Whey"
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Brand</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="e.g. MuscleBlaze"
                      value={prodBrand}
                      onChange={(e) => setProdBrand(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Serving Size</label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-input font-mono"
                      placeholder="33"
                      value={prodServingSize}
                      onChange={(e) => setProdServingSize(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Unit</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="scoop / g / ml"
                      value={prodServingUnit}
                      onChange={(e) => setProdServingUnit(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Calories (kcal) *</label>
                    <input
                      type="number"
                      step="1"
                      className="form-input font-mono"
                      placeholder="130"
                      value={prodCalories}
                      onChange={(e) => setProdCalories(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Protein (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-input font-mono"
                      placeholder="25"
                      value={prodProtein}
                      onChange={(e) => setProdProtein(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Carbs (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-input font-mono"
                      placeholder="2"
                      value={prodCarbs}
                      onChange={(e) => setProdCarbs(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Fat (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-input font-mono"
                      placeholder="1.5"
                      value={prodFat}
                      onChange={(e) => setProdFat(e.target.value)}
                    />
                  </div>

                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Fibre (g)</label>
                    <input
                      type="number"
                      step="0.1"
                      className="form-input font-mono"
                      placeholder="0"
                      value={prodFibre}
                      onChange={(e) => setProdFibre(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Aliases (comma separated)</label>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="mb whey, biozyme"
                      value={prodAliases}
                      onChange={(e) => setProdAliases(e.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" disabled={savingProduct} className="btn btn-lime btn-full" style={{ marginTop: "4px" }}>
                  {savingProduct ? "Saving Product..." : "✓ Save to Food Catalog"}
                </button>
              </form>
            </div>
          )}

          {/* Search Bar with SVG Icon */}
          <div className="form-group" style={{ margin: 0, position: "relative" }}>
            <svg
              viewBox="0 0 24 24"
              width="15"
              height="15"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                position: "absolute",
                left: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)",
                pointerEvents: "none",
              }}
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: "36px" }}
              placeholder="Search saved food products or brands..."
              value={productQuery}
              onChange={(e) => setProductQuery(e.target.value)}
            />
          </div>

          {/* Products List Grid */}
          {productsLoading ? (
            <div className="card" style={{ textAlign: "center", padding: "30px", color: "var(--text-muted)" }}>
              Loading food catalog...
            </div>
          ) : products.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "36px 16px" }}>
              <div style={{ fontSize: "32px", marginBottom: "8px" }}>📦</div>
              <h3 style={{ fontSize: "16px", fontWeight: "700" }}>No Products in Catalog</h3>
              <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "6px 0 16px 0" }}>
                Add your packaged foods, protein powders, or daily staples so ChatGPT uses exact verified nutrition!
              </p>
              <button type="button" onClick={() => setShowProductForm(true)} className="btn btn-lime btn-sm">
                + Add First Product
              </button>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "10px" }}>
              {products.map((p) => (
                <div
                  key={p.id}
                  className="card"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: "10px",
                    borderLeft: "3px solid var(--accent)",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--text)" }}>{p.name}</div>
                        {p.brand && <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{p.brand}</div>}
                      </div>
                      <span className="badge badge-lime" style={{ fontSize: "9px" }}>VERIFIED</span>
                    </div>

                    {/* Per serving breakdown */}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1fr 1fr 1fr",
                        gap: "4px",
                        background: "rgba(255,255,255,0.03)",
                        padding: "8px 6px",
                        borderRadius: "var(--radius-sm)",
                        marginTop: "8px",
                        textAlign: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontSize: "9px", color: "var(--text-muted)" }}>SERVING</div>
                        <div style={{ fontSize: "11px", fontWeight: "700", fontFamily: "var(--font-mono)" }}>
                          {p.serving_size}{p.serving_unit}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: "9px", color: "#F59E0B" }}>CALORIES</div>
                        <div style={{ fontSize: "11px", fontWeight: "700", fontFamily: "var(--font-mono)" }}>
                          {p.calories_per_serving}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: "9px", color: "var(--cyan)" }}>PROTEIN</div>
                        <div style={{ fontSize: "11px", fontWeight: "700", fontFamily: "var(--font-mono)" }}>
                          {p.protein_per_serving}g
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: "9px", color: "var(--success)" }}>CARBS</div>
                        <div style={{ fontSize: "11px", fontWeight: "700", fontFamily: "var(--font-mono)" }}>
                          {p.carbs_per_serving}g
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "6px", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                    <button
                      type="button"
                      onClick={() => handleQuickLogProduct(p)}
                      className="btn btn-secondary btn-xs"
                      title="Quick log 1 serving into today's snacks"
                    >
                      + Log 1 Serving
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(p.id, p.name)}
                      className="btn btn-danger btn-xs"
                      title="Delete product from catalog"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        width: "28px",
                        height: "28px",
                        padding: 0,
                      }}
                    >
                      <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        <line x1="10" y1="11" x2="10" y2="17" />
                        <line x1="14" y1="11" x2="14" y2="17" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Quick Log Sheet */}
      <QuickLogSheet
        isOpen={quickLogOpen}
        initialMode="meal"
        onClose={() => setQuickLogOpen(false)}
        onSuccess={(msg) => {
          showToast(msg);
          refreshNutrition(selectedDate);
        }}
      />

      <Toast {...toast} />
    </div>
  );
}
