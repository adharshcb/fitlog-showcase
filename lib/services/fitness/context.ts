import { SupabaseClient } from "@supabase/supabase-js";
import { getTodaySessions, WorkoutSession } from "./sessions";
import { getMealsByDate, Meal } from "./meals";
import { getLatestWeight, getWeightTrend, BodyMetric } from "./body-metrics";
import { FoodLog } from "./food-logs";

// ── Types ────────────────────────────────────────────────────────────────

export interface MealWithFoods extends Meal {
  food_logs?: FoodLog[];
}

export interface WorkoutSetWithExercise {
  id: string;
  set_order: number;
  weight_kg: number | null;
  reps: number | null;
  rir: number | null;
  rpe: number | null;
  notes: string | null;
  raw_input: string | null;
  exercises?: {
    id: string;
    name: string;
    muscle_group: string | null;
  } | null;
}

export interface WorkoutSessionWithSets extends WorkoutSession {
  workout_sets?: WorkoutSetWithExercise[];
}

export interface NutritionSummary {
  date: string;
  total_calories: number;
  total_protein_g: number;
  total_carbs_g: number;
  total_fat_g: number;
  total_fibre_g: number;
  meal_count: number;
  meals: MealWithFoods[];
}

export interface CoachingContext {
  generated_at: string;
  user_id: string;
  latest_weight: {
    value: number | null;
    measured_at: string | null;
  };
  weight_trend_7d: {
    readings: number;
    start_weight: number | null;
    latest_weight: number | null;
    change_kg: number | null;
  };
  today: {
    date: string;
    workouts: WorkoutSessionWithSets[];
    total_sets: number;
    nutrition: NutritionSummary;
  };
  training_context: {
    last_completed_workout: {
      id: string;
      workout_type: string | null;
      started_at: string;
      exercise_names: string[];
    } | null;
    suggested_next_workout_type: string;
    recent_sessions: WorkoutSessionWithSets[];
  };
}

// ── Service Functions ────────────────────────────────────────────────────

export async function getTodayWorkout(supabase: SupabaseClient, userId: string): Promise<WorkoutSessionWithSets[]> {
  const sessions = await getTodaySessions(supabase, userId);
  return (sessions as unknown) as WorkoutSessionWithSets[];
}

export async function getTodayNutrition(
  supabase: SupabaseClient,
  userId: string,
  dateStr?: string
): Promise<NutritionSummary> {
  const date = dateStr ?? new Date().toISOString().split("T")[0];
  const rawMeals = await getMealsByDate(supabase, userId, date);
  const meals = (rawMeals as unknown) as MealWithFoods[];

  let total_calories = 0;
  let total_protein_g = 0;
  let total_carbs_g = 0;
  let total_fat_g = 0;
  let total_fibre_g = 0;

  for (const meal of meals) {
    const foods = meal.food_logs || [];
    for (const food of foods) {
      total_calories += Number(food.calories || 0);
      total_protein_g += Number(food.protein_g || 0);
      total_carbs_g += Number(food.carbs_g || 0);
      total_fat_g += Number(food.fat_g || 0);
      total_fibre_g += Number(food.fibre_g || 0);
    }
  }

  return {
    date,
    total_calories: Math.round(total_calories),
    total_protein_g: Math.round(total_protein_g * 10) / 10,
    total_carbs_g: Math.round(total_carbs_g * 10) / 10,
    total_fat_g: Math.round(total_fat_g * 10) / 10,
    total_fibre_g: Math.round(total_fibre_g * 10) / 10,
    meal_count: meals.length,
    meals,
  };
}

export async function getCoachingContext(
  supabase: SupabaseClient,
  userId: string
): Promise<CoachingContext> {
  const todayStr = new Date().toISOString().split("T")[0];

  // Fetch parallel context
  const [todayWorkouts, todayNutrition, latestWeight, weightTrend7d, recentSessions] =
    await Promise.all([
      getTodayWorkout(supabase, userId),
      getTodayNutrition(supabase, userId, todayStr),
      getLatestWeight(supabase, userId) as Promise<BodyMetric | null>,
      getWeightTrend(supabase, userId, 7),
      supabase
        .from("workout_sessions")
        .select(`
          id, user_id, workout_type, started_at, ended_at, notes, created_at,
          workout_sets (
            id, set_order, weight_kg, reps, rir, rpe, notes, raw_input,
            exercises ( id, name, muscle_group )
          )
        `)
        .eq("user_id", userId)
        .order("started_at", { ascending: false })
        .limit(5),
    ]);

  const recentList = ((recentSessions.data ?? []) as unknown) as WorkoutSessionWithSets[];

  // Determine last completed session & next expected PPL
  let lastCompleted = null;
  let suggestedNext = "Push";

  if (recentList.length > 0) {
    const last = recentList[0];
    const exNames = Array.from(
      new Set(
        (last.workout_sets || [])
          .map((s) => s.exercises?.name)
          .filter((name): name is string => Boolean(name))
      )
    );

    lastCompleted = {
      id: last.id,
      workout_type: last.workout_type,
      started_at: last.started_at,
      exercise_names: exNames,
    };

    const typeLower = (last.workout_type || "").toLowerCase();
    if (typeLower.includes("push")) {
      suggestedNext = "Pull";
    } else if (typeLower.includes("pull")) {
      suggestedNext = "Legs";
    } else if (typeLower.includes("leg")) {
      suggestedNext = "Push";
    }
  }

  // Weight trend calculations
  const weightReadings = weightTrend7d.length;
  const firstW = weightReadings > 0 ? weightTrend7d[0].value : null;
  const lastW = weightReadings > 0 ? weightTrend7d[weightTrend7d.length - 1].value : null;
  const changeKg = firstW !== null && lastW !== null ? Math.round((lastW - firstW) * 100) / 100 : null;

  const totalSetsToday = (todayWorkouts || []).reduce(
    (acc, w) => acc + (w.workout_sets?.length || 0),
    0
  );

  return {
    generated_at: new Date().toISOString(),
    user_id: userId,
    latest_weight: {
      value: latestWeight ? latestWeight.value : null,
      measured_at: latestWeight ? latestWeight.measured_at : null,
    },
    weight_trend_7d: {
      readings: weightReadings,
      start_weight: firstW,
      latest_weight: lastW,
      change_kg: changeKg,
    },
    today: {
      date: todayStr,
      workouts: todayWorkouts,
      total_sets: totalSetsToday,
      nutrition: todayNutrition,
    },
    training_context: {
      last_completed_workout: lastCompleted,
      suggested_next_workout_type: suggestedNext,
      recent_sessions: recentList,
    },
  };
}
