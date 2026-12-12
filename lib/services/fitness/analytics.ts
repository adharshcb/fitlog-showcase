import { SupabaseClient } from "@supabase/supabase-js";

export interface MuscleGroupVolume {
  muscle_group: string;
  current_week_sets: number;
  previous_week_sets: number;
  target_min_sets: number;
  target_max_sets: number;
  status: "low" | "optimal" | "high";
}

export interface ExerciseProgressionPoint {
  date: string;
  weight_kg: number;
  reps: number;
  estimated_1rm: number;
  volume_kg: number;
  rir: number | null;
}

export interface ExerciseProgression {
  exercise_name: string;
  muscle_group: string | null;
  data_points: ExerciseProgressionPoint[];
  best_estimated_1rm: number;
  latest_estimated_1rm: number;
}

export interface HypertrophyAnalytics {
  time_range: {
    start_date: string;
    end_date: string;
  };
  total_sets_this_week: number;
  total_volume_kg_this_week: number;
  muscle_volumes: MuscleGroupVolume[];
  key_progressions: ExerciseProgression[];
}

interface RawSetRecord {
  id: string;
  set_order: number;
  weight_kg: number | null;
  reps: number | null;
  rir: number | null;
  created_at: string;
  exercises?: {
    id: string;
    name: string;
    muscle_group: string | null;
  } | null;
}

/**
 * Calculates estimated 1 Rep Max using the Brzycki formula:
 * 1RM = weight * (36 / (37 - reps))
 */
export function calculateEstimated1RM(weightKg: number, reps: number): number {
  if (reps <= 0 || weightKg <= 0) return 0;
  if (reps === 1) return weightKg;
  const e1rm = weightKg * (36 / (37 - Math.min(reps, 36)));
  return Math.round(e1rm * 10) / 10;
}

export async function getHypertrophyAnalytics(
  supabase: SupabaseClient,
  userId: string
): Promise<HypertrophyAnalytics> {
  const now = new Date();
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(now.getDate() - 7);

  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(now.getDate() - 14);

  // Fetch all sets from last 14 days with joined exercises
  const { data: rawSets, error } = await supabase
    .from("workout_sets")
    .select(`
      id, set_order, weight_kg, reps, rir, created_at,
      workout_sessions!inner ( user_id, started_at ),
      exercises ( id, name, muscle_group )
    `)
    .eq("workout_sessions.user_id", userId)
    .gte("created_at", fourteenDaysAgo.toISOString())
    .order("created_at", { ascending: true });

  if (error) throw error;

  const sets = ((rawSets || []) as unknown) as RawSetRecord[];

  // Default muscle groups to track
  const muscleGroups = [
    "chest",
    "back",
    "quads",
    "hamstrings",
    "shoulders",
    "biceps",
    "triceps",
    "calves",
  ];

  const currentWeekCounts: Record<string, number> = {};
  const prevWeekCounts: Record<string, number> = {};
  muscleGroups.forEach((m) => {
    currentWeekCounts[m] = 0;
    prevWeekCounts[m] = 0;
  });

  let totalSetsThisWeek = 0;
  let totalVolumeThisWeek = 0;

  const exerciseMap: Record<string, ExerciseProgressionPoint[]> = {};
  const exerciseMuscleMap: Record<string, string | null> = {};

  const sevenDaysAgoISO = sevenDaysAgo.toISOString();

  for (const s of sets) {
    const mg = (s.exercises?.muscle_group || "other").toLowerCase();
    const exName = s.exercises?.name || "Exercise";
    const weight = Number(s.weight_kg || 0);
    const reps = Number(s.reps || 0);
    const setDate = s.created_at;
    const isCurrentWeek = setDate >= sevenDaysAgoISO;

    if (isCurrentWeek) {
      totalSetsThisWeek++;
      totalVolumeThisWeek += weight * reps;
      if (currentWeekCounts[mg] !== undefined) {
        currentWeekCounts[mg]++;
      }
    } else {
      if (prevWeekCounts[mg] !== undefined) {
        prevWeekCounts[mg]++;
      }
    }

    // Progression tracking
    if (weight > 0 && reps > 0) {
      if (!exerciseMap[exName]) {
        exerciseMap[exName] = [];
        exerciseMuscleMap[exName] = s.exercises?.muscle_group || null;
      }
      exerciseMap[exName].push({
        date: setDate.split("T")[0],
        weight_kg: weight,
        reps,
        estimated_1rm: calculateEstimated1RM(weight, reps),
        volume_kg: weight * reps,
        rir: s.rir,
      });
    }
  }

  // Format muscle volumes
  const muscleVolumes: MuscleGroupVolume[] = muscleGroups.map((mg) => {
    const current = currentWeekCounts[mg] || 0;
    const prev = prevWeekCounts[mg] || 0;
    let status: "low" | "optimal" | "high" = "optimal";
    if (current < 8) status = "low";
    else if (current > 22) status = "high";

    return {
      muscle_group: mg.charAt(0).toUpperCase() + mg.slice(1),
      current_week_sets: current,
      previous_week_sets: prev,
      target_min_sets: 10,
      target_max_sets: 20,
      status,
    };
  });

  // Format top exercise progressions (exercises with 1+ data points)
  const keyProgressions: ExerciseProgression[] = Object.entries(exerciseMap)
    .filter(([, points]) => points.length >= 1)
    .map(([name, points]) => {
      const best1rm = Math.max(...points.map((p) => p.estimated_1rm));
      const latest1rm = points[points.length - 1].estimated_1rm;
      return {
        exercise_name: name,
        muscle_group: exerciseMuscleMap[name],
        data_points: points,
        best_estimated_1rm: best1rm,
        latest_estimated_1rm: latest1rm,
      };
    });

  return {
    time_range: {
      start_date: sevenDaysAgo.toISOString().split("T")[0],
      end_date: now.toISOString().split("T")[0],
    },
    total_sets_this_week: totalSetsThisWeek,
    total_volume_kg_this_week: Math.round(totalVolumeThisWeek),
    muscle_volumes: muscleVolumes,
    key_progressions: keyProgressions,
  };
}
