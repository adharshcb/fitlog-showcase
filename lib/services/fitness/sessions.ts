import { SupabaseClient } from "@supabase/supabase-js";

// ── Types ────────────────────────────────────────────────────────────────

export interface WorkoutSession {
  id: string;
  user_id: string;
  workout_type: string | null;
  workout_date: string;
  started_at: string;
  ended_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface CreateSessionParams {
  workout_type?: string;
  workout_date?: string;
  started_at?: string;
  notes?: string;
}

// ── Service Functions ────────────────────────────────────────────────────

export async function createSession(
  supabase: SupabaseClient,
  userId: string,
  params: CreateSessionParams
): Promise<WorkoutSession> {
  const { data, error } = await supabase.rpc("get_or_create_active_workout_session", {
    p_user_id: userId,
    p_workout_type: params.workout_type ?? null,
    p_workout_date: params.workout_date ?? new Date().toISOString().slice(0, 10),
    p_started_at: params.started_at ?? new Date().toISOString(),
    p_notes: params.notes ?? null,
  }).single();

  if (error) throw new Error(`Failed to create session: ${error.message}`);
  return data as WorkoutSession;
}

export async function endSession(
  supabase: SupabaseClient,
  userId: string,
  sessionId: string
): Promise<WorkoutSession> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .update({ ended_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error(`Failed to end session: ${error.message}`);
  return data;
}

export async function getActiveSession(
  supabase: SupabaseClient,
  userId: string
): Promise<WorkoutSession | null> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .select(`
      *,
      workout_sets (
        *,
        exercises ( id, name, muscle_group )
      )
    `)
    .eq("user_id", userId)
    .is("ended_at", null)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Failed to get active session: ${error.message}`);
  return data;
}

export async function getActiveSessionStatus(
  supabase: SupabaseClient,
  userId: string
) {
  const active = await getActiveSession(supabase, userId);
  if (!active) return null;
  const sets = (active as WorkoutSession & { workout_sets?: unknown[] }).workout_sets || [];
  return {
    session_id: active.id,
    workout_date: active.workout_date,
    workout_type: active.workout_type,
    status: "active" as const,
    started_at: active.started_at,
    logged_sets: sets.length,
  };
}

export async function getRecentSessions(
  supabase: SupabaseClient,
  userId: string,
  limit: number = 10
): Promise<WorkoutSession[]> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .select(`
      *,
      workout_sets (
        *,
        exercises ( id, name, muscle_group )
      )
    `)
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to get sessions: ${error.message}`);
  return data ?? [];
}

export async function getSessionWithSets(
  supabase: SupabaseClient,
  userId: string,
  sessionId: string
) {
  const { data, error } = await supabase
    .from("workout_sessions")
    .select(`
      *,
      workout_sets (
        *,
        exercises ( id, name, muscle_group )
      )
    `)
    .eq("id", sessionId)
    .eq("user_id", userId)
    .single();

  if (error) throw new Error(`Failed to get session: ${error.message}`);
  return data;
}

export async function getWorkoutSummary(
  supabase: SupabaseClient,
  userId: string,
  sessionId: string
) {
  const session = await getSessionWithSets(supabase, userId, sessionId) as WorkoutSession & {
    workout_sets?: Array<{ id: string; weight_kg: number | null; reps: number | null; rir: number | null; exercises?: { name: string } | null }>;
  };
  const sets = session.workout_sets || [];
  const byExercise = new Map<string, { exercise: string; sets: number; volume_kg: number; reps: number; rir_values: number[]; failures: number }>();
  for (const set of sets) {
    const exercise = set.exercises?.name || "Exercise";
    const current = byExercise.get(exercise) || { exercise, sets: 0, volume_kg: 0, reps: 0, rir_values: [], failures: 0 };
    current.sets += 1;
    current.reps += Number(set.reps || 0);
    current.volume_kg += Number(set.weight_kg || 0) * Number(set.reps || 0);
    if (set.rir !== null) current.rir_values.push(Number(set.rir));
    if (set.rir === 0) current.failures += 1;
    byExercise.set(exercise, current);
  }
  const exercises = [...byExercise.values()].map((item) => ({
    exercise: item.exercise,
    sets: item.sets,
    reps: item.reps,
    volume_kg: Math.round(item.volume_kg * 10) / 10,
    average_rir: item.rir_values.length ? Math.round((item.rir_values.reduce((sum, value) => sum + value, 0) / item.rir_values.length) * 10) / 10 : null,
    failures: item.failures,
  }));
  return {
    session: { id: session.id, workout_type: session.workout_type, workout_date: session.workout_date, started_at: session.started_at, ended_at: session.ended_at },
    total_sets: sets.length,
    total_volume_kg: Math.round(exercises.reduce((total, item) => total + item.volume_kg, 0) * 10) / 10,
    total_reps: exercises.reduce((total, item) => total + item.reps, 0),
    failures: exercises.reduce((total, item) => total + item.failures, 0),
    exercises,
  };
}

export async function updateSession(
  supabase: SupabaseClient,
  userId: string,
  sessionId: string,
  params: Partial<Pick<WorkoutSession, "workout_type" | "notes" | "ended_at">>
): Promise<WorkoutSession> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .update(params)
    .eq("id", sessionId)
    .eq("user_id", userId)
    .select()
    .single();

  if (error) throw new Error(`Failed to update session: ${error.message}`);
  return data;
}

export async function deleteSession(
  supabase: SupabaseClient,
  userId: string,
  sessionId: string
): Promise<void> {
  const { error } = await supabase
    .from("workout_sessions")
    .delete()
    .eq("id", sessionId)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to delete session: ${error.message}`);
}

export async function getTodaySessions(
  supabase: SupabaseClient,
  userId: string
): Promise<WorkoutSession[]> {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("workout_sessions")
    .select(`
      *,
      workout_sets (
        *,
        exercises ( id, name, muscle_group )
      )
    `)
    .eq("user_id", userId)
    .gte("started_at", todayStart.toISOString())
    .order("started_at", { ascending: false });

  if (error) throw new Error(`Failed to get today sessions: ${error.message}`);
  return data ?? [];
}
