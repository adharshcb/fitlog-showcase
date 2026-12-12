import { z } from "zod";

// ── Shared Sub-schemas ───────────────────────────────────────────────────

export const foodItemSchema = z.object({
  food_name: z.string().min(1, "Food name is required").max(120),
  quantity: z.number().positive().max(10000).optional().nullable(),
  unit: z.string().max(50).optional().nullable(),
  calories: z.number().nonnegative().max(10000),
  protein_g: z.number().nonnegative().max(1000),
  carbs_g: z.number().nonnegative().max(2000),
  fat_g: z.number().nonnegative().max(1000),
  fibre_g: z.number().nonnegative().max(500).optional().nullable(),
  is_estimated: z.boolean().optional().default(true),
  estimation_source: z.string().max(50).optional(),
  notes: z.string().max(500).optional().nullable(),
});

// ── Action Schemas ───────────────────────────────────────────────────────

export const startSessionSchema = z.object({
  action: z.literal("start_session"),
  workout_type: z.string().max(50).optional(),
  notes: z.string().max(1000).optional(),
  started_at: z.string().datetime({ offset: true }).optional(),
});

export const endSessionSchema = z.object({
  action: z.literal("end_session"),
  session_id: z.string().uuid().optional(),
});

export const logSetSchema = z.object({
  action: z.literal("log_set"),
  exercise: z.string().min(1, "Exercise name is required").max(100),
  weight_kg: z.number().nonnegative().max(1000).optional().nullable(),
  reps: z.number().int().positive().max(500).optional().nullable(),
  rir: z.number().int().min(0).max(10).optional().nullable(),
  rpe: z.number().min(1).max(10).optional().nullable(),
  duration_seconds: z.number().int().positive().max(86400).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  session_id: z.string().uuid().optional(),
  workout_type: z.string().max(50).optional(),
  raw_input: z.string().max(500).optional(),
});

export const updateSetSchema = z.object({
  action: z.literal("update_set"),
  set_id: z.string().uuid(),
  weight_kg: z.number().nonnegative().max(1000).optional().nullable(),
  reps: z.number().int().positive().max(500).optional().nullable(),
  rir: z.number().int().min(0).max(10).optional().nullable(),
  rpe: z.number().min(1).max(10).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const deleteSetSchema = z.object({
  action: z.literal("delete_set"),
  set_id: z.string().uuid(),
});

export const undoLastSetSchema = z.object({
  action: z.literal("undo_last_set"),
  session_id: z.string().uuid().optional(),
});

export const getActiveSessionSchema = z.object({
  action: z.literal("get_active_session"),
});

export const getWorkoutSummarySchema = z.object({
  action: z.literal("get_workout_summary"),
  session_id: z.string().uuid(),
});

export const logMealSchema = z.object({
  action: z.literal("log_meal"),
  meal_type: z.string().min(1).max(50),
  foods: z.array(foodItemSchema).min(1, "At least one food item is required"),
  raw_input: z.string().max(500).optional(),
  notes: z.string().max(500).optional(),
  logged_at: z.string().datetime({ offset: true }).optional(),
});

export const updateFoodLogSchema = z.object({
  action: z.literal("update_food_log"),
  food_log_id: z.string().uuid(),
  food_name: z.string().min(1).max(120).optional(),
  quantity: z.number().positive().max(10000).optional().nullable(),
  unit: z.string().max(50).optional().nullable(),
  calories: z.number().nonnegative().max(10000).optional().nullable(),
  protein_g: z.number().nonnegative().max(1000).optional().nullable(),
  carbs_g: z.number().nonnegative().max(2000).optional().nullable(),
  fat_g: z.number().nonnegative().max(1000).optional().nullable(),
  fibre_g: z.number().nonnegative().max(500).optional().nullable(),
  is_estimated: z.boolean().optional(),
  notes: z.string().max(500).optional().nullable(),
});

export const deleteMealSchema = z.object({
  action: z.literal("delete_meal"),
  meal_id: z.string().uuid(),
});

export const deleteFoodLogSchema = z.object({
  action: z.literal("delete_food_log"),
  food_log_id: z.string().uuid(),
});

export const logWeightSchema = z.object({
  action: z.literal("log_weight"),
  value: z.number().positive().min(20, "Weight seems too low (<20kg)").max(350, "Weight exceeds 350kg"),
  notes: z.string().max(500).optional(),
  measured_at: z.string().datetime({ offset: true }).optional(),
});

export const getTodayWorkoutSchema = z.object({
  action: z.literal("get_today_workout"),
});

export const getRecentSessionsSchema = z.object({
  action: z.literal("get_recent_sessions"),
  limit: z.number().int().min(1).max(50).optional().default(10),
});

export const getExerciseHistorySchema = z.object({
  action: z.literal("get_exercise_history"),
  exercise: z.string().min(1).max(100),
  limit: z.number().int().min(1).max(50).optional().default(20),
});

export const getTodayNutritionSchema = z.object({
  action: z.literal("get_today_nutrition"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format YYYY-MM-DD").optional(),
});

export const getWeightTrendSchema = z.object({
  action: z.literal("get_weight_trend"),
  days: z.number().int().min(1).max(365).optional().default(30),
});

export const getCoachingContextSchema = z.object({
  action: z.literal("get_coaching_context"),
});

export const getDailyBriefSchema = z.object({
  action: z.literal("get_daily_brief"),
});

export const updateAthleteProfileSchema = z.object({
  action: z.literal("update_athlete_profile"),
  goal: z.string().min(1).max(80).optional(),
  calorie_target: z.number().int().min(500).max(10000).optional().nullable(),
  protein_target_g: z.number().min(0).max(1000).optional().nullable(),
  carbs_target_g: z.number().min(0).max(2000).optional().nullable(),
  fat_target_g: z.number().min(0).max(1000).optional().nullable(),
  training_days_per_week: z.number().int().min(1).max(7).optional().nullable(),
  equipment_notes: z.string().max(2000).optional().nullable(),
  dietary_preferences: z.array(z.string().max(100)).max(30).optional(),
  injuries_or_limitations: z.string().max(2000).optional().nullable(),
  timezone: z.string().max(80).optional(),
});

export const recordCheckInSchema = z.object({
  action: z.literal("record_check_in"),
  check_in_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sleep_hours: z.number().min(0).max(24).optional().nullable(),
  energy: z.number().int().min(1).max(5).optional().nullable(),
  soreness: z.number().int().min(1).max(5).optional().nullable(),
  stress: z.number().int().min(1).max(5).optional().nullable(),
  pain_notes: z.string().max(1000).optional().nullable(),
  notes: z.string().max(1000).optional().nullable(),
});

export const logMeasurementSchema = z.object({
  action: z.literal("log_measurement"),
  metric_type: z.string().min(1).max(50),
  value: z.number().positive().max(10000),
  notes: z.string().max(500).optional(),
  measured_at: z.string().datetime({ offset: true }).optional(),
});

export const explainExerciseSchema = z.object({
  action: z.literal("explain_exercise"),
  exercise: z.string().min(1).max(100),
  cues: z.array(z.string()).optional(),
});

export const saveFoodItemSchema = z.object({
  action: z.literal("save_food_item"),
  name: z.string().min(1, "Food/Product name is required").max(120),
  brand: z.string().max(100).optional(),
  serving_size: z.number().positive().max(10000).optional(),
  serving_unit: z.string().max(50).optional(),
  calories_per_serving: z.number().nonnegative().max(10000),
  protein_per_serving: z.number().nonnegative().max(1000).optional(),
  carbs_per_serving: z.number().nonnegative().max(2000).optional(),
  fat_per_serving: z.number().nonnegative().max(1000).optional(),
  fibre_per_serving: z.number().nonnegative().max(500).optional(),
  aliases: z.array(z.string()).optional(),
  barcode: z.string().max(100).optional(),
  notes: z.string().max(500).optional(),
});

export const searchFoodItemsSchema = z.object({
  action: z.literal("search_food_items"),
  query: z.string().max(100).optional(),
});

export const deleteFoodItemSchema = z.object({
  action: z.literal("delete_food_item"),
  food_item_id: z.string().uuid(),
});

export const fitnessActionSchema = z.discriminatedUnion("action", [
  startSessionSchema,
  endSessionSchema,
  logSetSchema,
  updateSetSchema,
  deleteSetSchema,
  undoLastSetSchema,
  logMealSchema,
  updateFoodLogSchema,
  deleteMealSchema,
  deleteFoodLogSchema,
  saveFoodItemSchema,
  searchFoodItemsSchema,
  deleteFoodItemSchema,
  logWeightSchema,
  getTodayWorkoutSchema,
  getRecentSessionsSchema,
  getExerciseHistorySchema,
  getTodayNutritionSchema,
  getWeightTrendSchema,
  getCoachingContextSchema,
  getActiveSessionSchema,
  getWorkoutSummarySchema,
  getDailyBriefSchema,
  updateAthleteProfileSchema,
  recordCheckInSchema,
  logMeasurementSchema,
  explainExerciseSchema,
]);

export type ValidatedFitnessAction = z.infer<typeof fitnessActionSchema>;
