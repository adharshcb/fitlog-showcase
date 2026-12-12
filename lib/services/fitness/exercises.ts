import { SupabaseClient } from "@supabase/supabase-js";

// ── Types ────────────────────────────────────────────────────────────────

export interface Exercise {
  id: string;
  user_id: string;
  name: string;
  aliases: string[];
  muscle_group: string | null;
  created_at: string;
}

// ── Service Functions ────────────────────────────────────────────────────

/**
 * Find an exercise by name or alias, or create it if it doesn't exist.
 * Normalises the name to title case for consistency.
 */
export async function findOrCreateExercise(
  supabase: SupabaseClient,
  userId: string,
  rawName: string,
  muscleGroup?: string
): Promise<Exercise> {
  const normalised = normaliseName(rawName);

  // Try exact match first
  const { data: exact } = await supabase
    .from("exercises")
    .select("*")
    .eq("user_id", userId)
    .ilike("name", normalised)
    .maybeSingle();

  if (exact) return exact;

  // Try alias match
  const { data: allExercises } = await supabase
    .from("exercises")
    .select("*")
    .eq("user_id", userId);

  if (allExercises) {
    const aliasMatch = allExercises.find((ex) =>
      ex.aliases?.some(
        (a: string) => a.toLowerCase() === rawName.toLowerCase().trim()
      )
    );
    if (aliasMatch) return aliasMatch;
  }

  // Create new exercise
  const { data, error } = await supabase
    .from("exercises")
    .insert({
      user_id: userId,
      name: normalised,
      aliases: [],
      muscle_group: muscleGroup ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to create exercise: ${error.message}`);
  return data;
}

export async function listExercises(
  supabase: SupabaseClient,
  userId: string
): Promise<Exercise[]> {
  const { data, error } = await supabase
    .from("exercises")
    .select("*")
    .eq("user_id", userId)
    .order("name", { ascending: true });

  if (error) throw new Error(`Failed to list exercises: ${error.message}`);
  return data ?? [];
}

export async function getExerciseHistory(
  supabase: SupabaseClient,
  userId: string,
  exerciseName: string,
  limit: number = 50
) {
  // Find the exercise first
  const exercise = await findOrCreateExercise(supabase, userId, exerciseName);

  const { data, error } = await supabase
    .from("workout_sets")
    .select(`
      *,
      workout_sessions!inner ( user_id, started_at, workout_type )
    `)
    .eq("exercise_id", exercise.id)
    .eq("workout_sessions.user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to get exercise history: ${error.message}`);
  return { exercise, sets: data ?? [] };
}

export async function updateExercise(
  supabase: SupabaseClient,
  userId: string,
  exerciseId: string,
  params: Partial<Pick<Exercise, "name" | "aliases" | "muscle_group">>
): Promise<Exercise> {
  const updates: Record<string, unknown> = {};
  if (params.name !== undefined) updates.name = normaliseName(params.name);
  if (params.aliases !== undefined) updates.aliases = params.aliases;
  if (params.muscle_group !== undefined) updates.muscle_group = params.muscle_group;

  const { data, error } = await supabase
    .from("exercises")
    .update(updates)
    .eq("id", exerciseId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update exercise: ${error.message}`);
  return data;
}

// ── Helpers ──────────────────────────────────────────────────────────────

function normaliseName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
