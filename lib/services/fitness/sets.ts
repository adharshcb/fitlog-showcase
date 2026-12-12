import { SupabaseClient } from "@supabase/supabase-js";
import { findOrCreateExercise, getExerciseHistory } from "./exercises";
import { createSession, getSessionWithSets } from "./sessions";

// ── Types ────────────────────────────────────────────────────────────────

export interface WorkoutSet {
  id: string;
  session_id: string;
  exercise_id: string;
  set_order: number;
  weight_kg: number | null;
  reps: number | null;
  rir: number | null;
  rpe: number | null;
  duration_seconds: number | null;
  notes: string | null;
  raw_input: string | null;
  created_at: string;
  updated_at: string;
}

export interface LogSetParams {
  exercise: string;
  weight_kg?: number;
  reps?: number;
  rir?: number;
  rpe?: number;
  duration_seconds?: number;
  notes?: string;
  raw_input?: string;
  session_id?: string;
  workout_type?: string;
}

export interface SetProgressionSnapshot {
  previous_comparable: { weight_kg: number | null; reps: number | null; rir: number | null; created_at: string } | null;
  best_recent: { weight_kg: number | null; reps: number | null; rir: number | null; created_at: string } | null;
  recommendation: string;
}

// ── Service Functions ────────────────────────────────────────────────────

/**
 * Log a workout set. If no session_id is provided, auto-creates or
 * continues the active session.
 */
export async function logSet(
  supabase: SupabaseClient,
  userId: string,
  params: LogSetParams
): Promise<{
  set: WorkoutSet;
  session_id: string;
  exercise_name: string;
  session_state: { session_id: string; set_id: string; set_number: number; exercise_set_count: number; total_session_sets: number };
  progression: SetProgressionSnapshot;
}> {
  // Resolve exercise
  const exercise = await findOrCreateExercise(supabase, userId, params.exercise);

  // Resolve session
  let sessionId = params.session_id;
  if (!sessionId) {
    const session = await createSession(supabase, userId, { workout_type: params.workout_type });
    sessionId = session.id;
  } else {
    const { data: session, error: sessionError } = await supabase
      .from("workout_sessions")
      .select("id")
      .eq("id", sessionId)
      .eq("user_id", userId)
      .maybeSingle();
    if (sessionError) throw new Error(`Failed to validate session: ${sessionError.message}`);
    if (!session) throw new Error("SESSION_NOT_FOUND");
  }

  // Determine set order
  const { count } = await supabase
    .from("workout_sets")
    .select("id", { count: "exact", head: true })
    .eq("session_id", sessionId)
    .eq("exercise_id", exercise.id);

  const setOrder = (count ?? 0) + 1;

  // Insert set
  const { data, error } = await supabase
    .from("workout_sets")
    .insert({
      session_id: sessionId,
      exercise_id: exercise.id,
      set_order: setOrder,
      weight_kg: params.weight_kg ?? null,
      reps: params.reps ?? null,
      rir: params.rir ?? null,
      rpe: params.rpe ?? null,
      duration_seconds: params.duration_seconds ?? null,
      notes: params.notes ?? null,
      raw_input: params.raw_input ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to log set: ${error.message}`);

  const [exerciseSetCountResult, sessionSetCountResult, history] = await Promise.all([
    supabase.from("workout_sets").select("id", { count: "exact", head: true }).eq("session_id", sessionId).eq("exercise_id", exercise.id),
    supabase.from("workout_sets").select("id", { count: "exact", head: true }).eq("session_id", sessionId),
    getExerciseHistory(supabase, userId, exercise.name, 20),
  ]);
  if (exerciseSetCountResult.error || sessionSetCountResult.error) {
    throw new Error("Failed to retrieve set session state");
  }
  const earlierSets = history.sets.filter((item: { id: string }) => item.id !== data.id);
  const comparable = earlierSets.find((item: { weight_kg: number | null }) => item.weight_kg === data.weight_kg) || earlierSets[0] || null;
  const bestRecent = earlierSets.reduce<unknown>((best, item: { weight_kg: number | null; reps: number | null }) => {
    const bestVolume = best && typeof best === "object" ? Number((best as { weight_kg?: number | null }).weight_kg || 0) * Number((best as { reps?: number | null }).reps || 0) : -1;
    const itemVolume = Number(item.weight_kg || 0) * Number(item.reps || 0);
    return itemVolume > bestVolume ? item : best;
  }, null) as SetProgressionSnapshot["best_recent"];
  const recommendation = comparable
    ? `Previous comparable was ${comparable.weight_kg ?? "bodyweight"} kg × ${comparable.reps ?? "?"} at RIR ${comparable.rir ?? "?"}. Keep the current load and aim for one more controlled rep if form and RIR allow.`
    : "This is the first comparable set. Keep form consistent and establish a repeatable baseline before progressing load.";

  return {
    set: data,
    session_id: sessionId,
    exercise_name: exercise.name,
    session_state: {
      session_id: sessionId,
      set_id: data.id,
      set_number: data.set_order,
      exercise_set_count: exerciseSetCountResult.count ?? 0,
      total_session_sets: sessionSetCountResult.count ?? 0,
    },
    progression: { previous_comparable: comparable as SetProgressionSnapshot["previous_comparable"], best_recent: bestRecent, recommendation },
  };
}

export async function undoLastSet(supabase: SupabaseClient, userId: string, sessionId?: string) {
  let targetSessionId = sessionId;
  if (!targetSessionId) {
    const { data: session } = await supabase
      .from("workout_sessions")
      .select("id")
      .eq("user_id", userId)
      .is("ended_at", null)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!session) throw new Error("NO_ACTIVE_SESSION");
    targetSessionId = session.id;
  }
  if (!targetSessionId) throw new Error("NO_ACTIVE_SESSION");
  const session = await getSessionWithSets(supabase, userId, targetSessionId);
  const sets = (session as { workout_sets?: WorkoutSet[] }).workout_sets || [];
  const lastSet = [...sets].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  if (!lastSet) throw new Error("NO_SET_TO_UNDO");
  await deleteSet(supabase, userId, lastSet.id);
  return { undone_set_id: lastSet.id, session_id: targetSessionId };
}

export async function updateSet(
  supabase: SupabaseClient,
  userId: string,
  setId: string,
  params: Partial<Pick<WorkoutSet, "weight_kg" | "reps" | "rir" | "rpe" | "notes">>
): Promise<WorkoutSet> {
  // Verify ownership via session
  const { data: existingSet } = await supabase
    .from("workout_sets")
    .select("session_id")
    .eq("id", setId)
    .single();

  if (!existingSet) throw new Error("Set not found");

  const { data: session } = await supabase
    .from("workout_sessions")
    .select("user_id")
    .eq("id", existingSet.session_id)
    .single();

  if (!session || session.user_id !== userId) throw new Error("Unauthorized");

  const { data, error } = await supabase
    .from("workout_sets")
    .update({
      ...params,
      updated_at: new Date().toISOString(),
    })
    .eq("id", setId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update set: ${error.message}`);
  return data;
}

export async function deleteSet(
  supabase: SupabaseClient,
  userId: string,
  setId: string
): Promise<void> {
  // Verify ownership
  const { data: existingSet } = await supabase
    .from("workout_sets")
    .select("session_id")
    .eq("id", setId)
    .single();

  if (!existingSet) throw new Error("Set not found");

  const { data: session } = await supabase
    .from("workout_sessions")
    .select("user_id")
    .eq("id", existingSet.session_id)
    .single();

  if (!session || session.user_id !== userId) throw new Error("Unauthorized");

  const { error } = await supabase
    .from("workout_sets")
    .delete()
    .eq("id", setId);

  if (error) throw new Error(`Failed to delete set: ${error.message}`);
}

export async function getSetsBySession(
  supabase: SupabaseClient,
  sessionId: string
) {
  const { data, error } = await supabase
    .from("workout_sets")
    .select(`
      *,
      exercises ( id, name, muscle_group )
    `)
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Failed to get sets: ${error.message}`);
  return data ?? [];
}
