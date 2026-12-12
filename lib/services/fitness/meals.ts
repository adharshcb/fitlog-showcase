import { SupabaseClient } from "@supabase/supabase-js";

// ── Types ────────────────────────────────────────────────────────────────

export interface Meal {
  id: string;
  user_id: string;
  meal_type: string;
  logged_at: string;
  raw_input: string | null;
  notes: string | null;
  created_at: string;
}

export interface LogMealParams {
  meal_type: string;
  raw_input?: string;
  notes?: string;
  logged_at?: string;
}

// ── Service Functions ────────────────────────────────────────────────────

export async function logMeal(
  supabase: SupabaseClient,
  userId: string,
  params: LogMealParams
): Promise<Meal> {
  const { data, error } = await supabase
    .from("meals")
    .insert({
      user_id: userId,
      meal_type: params.meal_type,
      logged_at: params.logged_at ?? new Date().toISOString(),
      raw_input: params.raw_input ?? null,
      notes: params.notes ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to log meal: ${error.message}`);
  return data;
}

export async function getMealsByDate(
  supabase: SupabaseClient,
  userId: string,
  date?: string
): Promise<Meal[]> {
  const targetDate = date ?? new Date().toISOString().split("T")[0];
  const startOfDay = `${targetDate}T00:00:00.000Z`;
  const endOfDay = `${targetDate}T23:59:59.999Z`;

  const { data, error } = await supabase
    .from("meals")
    .select(`
      *,
      food_logs (*)
    `)
    .eq("user_id", userId)
    .gte("logged_at", startOfDay)
    .lte("logged_at", endOfDay)
    .order("logged_at", { ascending: true });

  if (error) throw new Error(`Failed to get meals: ${error.message}`);
  return data ?? [];
}

export async function updateMeal(
  supabase: SupabaseClient,
  userId: string,
  mealId: string,
  params: Partial<Pick<Meal, "meal_type" | "notes">>
): Promise<Meal> {
  const { data, error } = await supabase
    .from("meals")
    .update(params)
    .eq("id", mealId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update meal: ${error.message}`);
  return data;
}

export async function deleteMeal(
  supabase: SupabaseClient,
  userId: string,
  mealId: string
): Promise<void> {
  const { error } = await supabase
    .from("meals")
    .delete()
    .eq("id", mealId)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to delete meal: ${error.message}`);
}
