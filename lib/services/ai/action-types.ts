// ── AI Action Types ──────────────────────────────────────────────────────
// Discriminated union of all supported structured actions from ChatGPT or in-app chatbot

export interface FoodItemAction {
  food_name: string;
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

export type FitnessAction =
  | {
      action: "start_session";
      workout_type?: string;
      notes?: string;
      started_at?: string;
    }
  | {
      action: "end_session";
      session_id?: string;
    }
  | {
      action: "log_set";
      exercise: string;
      weight_kg?: number | null;
      reps?: number | null;
      rir?: number | null;
      rpe?: number | null;
      duration_seconds?: number | null;
      notes?: string | null;
      session_id?: string;
      workout_type?: string;
      raw_input?: string;
    }
  | {
      action: "update_set";
      set_id: string;
      weight_kg?: number | null;
      reps?: number | null;
      rir?: number | null;
      rpe?: number | null;
      notes?: string | null;
    }
  | {
      action: "delete_set";
      set_id: string;
    }
  | {
      action: "undo_last_set";
      session_id?: string;
    }
  | {
      action: "log_meal";
      meal_type: string;
      foods: FoodItemAction[];
      raw_input?: string;
      notes?: string;
      logged_at?: string;
    }
  | {
      action: "update_food_log";
      food_log_id: string;
      food_name?: string;
      quantity?: number | null;
      unit?: string | null;
      calories?: number | null;
      protein_g?: number | null;
      carbs_g?: number | null;
      fat_g?: number | null;
      fibre_g?: number | null;
      is_estimated?: boolean;
      notes?: string | null;
    }
  | {
      action: "delete_meal";
      meal_id: string;
    }
  | {
      action: "delete_food_log";
      food_log_id: string;
    }
  | {
      action: "log_weight";
      value: number;
      notes?: string;
      measured_at?: string;
    }
  | {
      action: "get_today_workout";
    }
  | {
      action: "get_active_session";
    }
  | {
      action: "get_workout_summary";
      session_id: string;
    }
  | {
      action: "get_recent_sessions";
      limit?: number;
    }
  | {
      action: "get_exercise_history";
      exercise: string;
      limit?: number;
    }
  | {
      action: "get_today_nutrition";
      date?: string;
    }
  | {
      action: "get_weight_trend";
      days?: number;
    }
  | {
      action: "get_coaching_context";
    }
  | {
      action: "get_daily_brief";
    }
  | {
      action: "update_athlete_profile";
      goal?: string;
      calorie_target?: number | null;
      protein_target_g?: number | null;
      carbs_target_g?: number | null;
      fat_target_g?: number | null;
      training_days_per_week?: number | null;
      equipment_notes?: string | null;
      dietary_preferences?: string[];
      injuries_or_limitations?: string | null;
      timezone?: string;
    }
  | {
      action: "record_check_in";
      check_in_date: string;
      sleep_hours?: number | null;
      energy?: number | null;
      soreness?: number | null;
      stress?: number | null;
      pain_notes?: string | null;
      notes?: string | null;
    }
  | {
      action: "log_measurement";
      metric_type: string;
      value: number;
      notes?: string;
      measured_at?: string;
    }
  | {
      action: "explain_exercise";
      exercise: string;
      cues?: string[];
    };

export interface ActionResult<T = unknown> {
  success: boolean;
  action: string;
  message: string;
  data?: T;
  error?: string;
}
