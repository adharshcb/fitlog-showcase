import { SupabaseClient } from "@supabase/supabase-js";
import { findFoodItemByName } from "./food-items";

// ── Types ────────────────────────────────────────────────────────────────

export interface FoodLog {
  id: string;
  meal_id: string;
  food_item_id?: string | null;
  food_name: string;
  quantity: number | null;
  unit: string | null;
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  fibre_g: number | null;
  is_estimated: boolean;
  estimation_source: string | null;
  notes: string | null;
  created_at: string;
  food_items?: {
    id: string;
    name: string;
    brand: string | null;
    serving_size: number;
    serving_unit: string;
  } | null;
}

export interface FoodItemInput {
  food_name: string;
  food_item_id?: string | null;
  quantity?: number | null;
  unit?: string | null;
  calories?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  fibre_g?: number | null;
  is_estimated?: boolean;
  estimation_source?: string | null;
  notes?: string | null;
}

// ── Service Functions ────────────────────────────────────────────────────

export async function logFoodItems(
  supabase: SupabaseClient,
  userId: string,
  mealId: string,
  items: FoodItemInput[]
): Promise<FoodLog[]> {
  // Verify meal ownership
  const { data: meal, error: mealErr } = await supabase
    .from("meals")
    .select("user_id")
    .eq("id", mealId)
    .single();

  if (mealErr || !meal || meal.user_id !== userId) {
    throw new Error("Meal not found or unauthorized");
  }

  if (items.length === 0) return [];

  // Process items, matching against food_items catalog where possible
  const rows = await Promise.all(
    items.map(async (item) => {
      let foodItemId = item.food_item_id ?? null;
      let calories = item.calories ?? null;
      let proteinG = item.protein_g ?? null;
      let carbsG = item.carbs_g ?? null;
      let fatG = item.fat_g ?? null;
      let fibreG = item.fibre_g ?? null;
      let isEstimated = item.is_estimated ?? true;
      let estimationSource = item.estimation_source ?? "chatgpt";

      // If food_item_id wasn't provided, try lookup in user's food_items catalog
      if (!foodItemId) {
        const matched = await findFoodItemByName(supabase, userId, item.food_name);
        if (matched) {
          foodItemId = matched.id;
          isEstimated = false; // Verified from user's product catalog
          estimationSource = "product_catalog";

          // If caller didn't provide exact calculated macros or if quantity is specified
          if (item.quantity && matched.serving_size && matched.serving_size > 0) {
            const multiplier = item.quantity / matched.serving_size;
            if (calories === null || calories === undefined) {
              calories = Math.round(matched.calories_per_serving * multiplier);
            }
            if (proteinG === null || proteinG === undefined) {
              proteinG = Math.round(matched.protein_per_serving * multiplier * 10) / 10;
            }
            if (carbsG === null || carbsG === undefined) {
              carbsG = Math.round(matched.carbs_per_serving * multiplier * 10) / 10;
            }
            if (fatG === null || fatG === undefined) {
              fatG = Math.round(matched.fat_per_serving * multiplier * 10) / 10;
            }
            if (fibreG === null || fibreG === undefined) {
              fibreG = Math.round(matched.fibre_per_serving * multiplier * 10) / 10;
            }
          }
        }
      }

      return {
        meal_id: mealId,
        food_item_id: foodItemId,
        food_name: item.food_name.trim(),
        quantity: item.quantity ?? null,
        unit: item.unit ?? null,
        calories: calories ?? null,
        protein_g: proteinG ?? null,
        carbs_g: carbsG ?? null,
        fat_g: fatG ?? null,
        fibre_g: fibreG ?? null,
        is_estimated: isEstimated,
        estimation_source: estimationSource,
        notes: item.notes ?? null,
      };
    })
  );

  const { data, error } = await supabase
    .from("food_logs")
    .insert(rows)
    .select(`
      *,
      food_items (id, name, brand, serving_size, serving_unit)
    `);

  if (error) throw new Error(`Failed to log food items: ${error.message}`);
  return data ?? [];
}

export async function updateFoodLog(
  supabase: SupabaseClient,
  userId: string,
  foodLogId: string,
  params: Partial<FoodItemInput>
): Promise<FoodLog> {
  // Check ownership through parent meal
  const { data: foodLog } = await supabase
    .from("food_logs")
    .select("meal_id")
    .eq("id", foodLogId)
    .single();

  if (!foodLog) throw new Error("Food log entry not found");

  const { data: meal } = await supabase
    .from("meals")
    .select("user_id")
    .eq("id", foodLog.meal_id)
    .single();

  if (!meal || meal.user_id !== userId) {
    throw new Error("Unauthorized to update this food log entry");
  }

  const { data, error } = await supabase
    .from("food_logs")
    .update(params)
    .eq("id", foodLogId)
    .select(`
      *,
      food_items (id, name, brand, serving_size, serving_unit)
    `)
    .single();

  if (error) throw new Error(`Failed to update food log: ${error.message}`);
  return data;
}

export async function deleteFoodLog(
  supabase: SupabaseClient,
  userId: string,
  foodLogId: string
): Promise<void> {
  const { data: foodLog } = await supabase
    .from("food_logs")
    .select("meal_id")
    .eq("id", foodLogId)
    .single();

  if (!foodLog) throw new Error("Food log entry not found");

  const { data: meal } = await supabase
    .from("meals")
    .select("user_id")
    .eq("id", foodLog.meal_id)
    .single();

  if (!meal || meal.user_id !== userId) {
    throw new Error("Unauthorized to delete this food log entry");
  }

  const { error } = await supabase
    .from("food_logs")
    .delete()
    .eq("id", foodLogId);

  if (error) throw new Error(`Failed to delete food log: ${error.message}`);
}
