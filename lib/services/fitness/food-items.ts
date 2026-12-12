import { SupabaseClient } from "@supabase/supabase-js";

// ── Types ────────────────────────────────────────────────────────────────

export interface FoodItem {
  id: string;
  user_id: string;
  name: string;
  brand: string | null;
  serving_size: number;
  serving_unit: string;
  calories_per_serving: number;
  protein_per_serving: number;
  carbs_per_serving: number;
  fat_per_serving: number;
  fibre_per_serving: number;
  aliases: string[];
  barcode: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SaveFoodItemParams {
  name: string;
  brand?: string;
  serving_size?: number;
  serving_unit?: string;
  calories_per_serving: number;
  protein_per_serving?: number;
  carbs_per_serving?: number;
  fat_per_serving?: number;
  fibre_per_serving?: number;
  aliases?: string[];
  barcode?: string;
  notes?: string;
}

// ── Service Functions ────────────────────────────────────────────────────

/**
 * Save or update a food item/product in the user's master nutrition catalog.
 */
export async function saveFoodItem(
  supabase: SupabaseClient,
  userId: string,
  params: SaveFoodItemParams
): Promise<FoodItem> {
  const normalizedName = params.name.trim();

  // Check if item already exists for this user (case-insensitive)
  const { data: existing } = await supabase
    .from("food_items")
    .select("id")
    .eq("user_id", userId)
    .ilike("name", normalizedName)
    .maybeSingle();

  const payload = {
    user_id: userId,
    name: normalizedName,
    brand: params.brand?.trim() ?? null,
    serving_size: params.serving_size ?? 100,
    serving_unit: params.serving_unit?.trim() ?? "g",
    calories_per_serving: params.calories_per_serving,
    protein_per_serving: params.protein_per_serving ?? 0,
    carbs_per_serving: params.carbs_per_serving ?? 0,
    fat_per_serving: params.fat_per_serving ?? 0,
    fibre_per_serving: params.fibre_per_serving ?? 0,
    aliases: params.aliases ?? [],
    barcode: params.barcode?.trim() ?? null,
    notes: params.notes?.trim() ?? null,
    updated_at: new Date().toISOString(),
  };

  if (existing?.id) {
    // Update existing product
    const { data, error } = await supabase
      .from("food_items")
      .update(payload)
      .eq("id", existing.id)
      .eq("user_id", userId)
      .select()
      .single();

    if (error) throw new Error(`Failed to update food product: ${error.message}`);
    return data;
  } else {
    // Insert new product
    const { data, error } = await supabase
      .from("food_items")
      .insert(payload)
      .select()
      .single();

    if (error) throw new Error(`Failed to save food product: ${error.message}`);
    return data;
  }
}

/**
 * Search and retrieve food items from the catalog.
 */
export async function getFoodItems(
  supabase: SupabaseClient,
  userId: string,
  query?: string,
  limit: number = 50
): Promise<FoodItem[]> {
  let req = supabase
    .from("food_items")
    .select("*")
    .eq("user_id", userId)
    .order("name", { ascending: true })
    .limit(limit);

  if (query && query.trim()) {
    const q = query.trim();
    req = req.or(`name.ilike.%${q}%,brand.ilike.%${q}%,aliases.cs.{${q}}`);
  }

  const { data, error } = await req;
  if (error) throw new Error(`Failed to search food items: ${error.message}`);
  return data ?? [];
}

/**
 * Find a specific food item by name or alias.
 */
export async function findFoodItemByName(
  supabase: SupabaseClient,
  userId: string,
  name: string
): Promise<FoodItem | null> {
  const normalized = name.trim();

  // Try direct name match first
  const { data: exact } = await supabase
    .from("food_items")
    .select("*")
    .eq("user_id", userId)
    .ilike("name", normalized)
    .maybeSingle();

  if (exact) return exact;

  // Try alias match
  const { data: byAlias } = await supabase
    .from("food_items")
    .select("*")
    .eq("user_id", userId)
    .contains("aliases", [normalized.toLowerCase()])
    .maybeSingle();

  return byAlias ?? null;
}

/**
 * Delete a food product from the catalog.
 */
export async function deleteFoodItem(
  supabase: SupabaseClient,
  userId: string,
  foodItemId: string
): Promise<void> {
  const { error } = await supabase
    .from("food_items")
    .delete()
    .eq("id", foodItemId)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to delete food item: ${error.message}`);
}
