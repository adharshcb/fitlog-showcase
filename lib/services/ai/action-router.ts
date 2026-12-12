import { SupabaseClient } from "@supabase/supabase-js";
import { ActionResult } from "./action-types";
import { fitnessActionSchema } from "./validators";
import {
  createSession,
  endSession,
  getRecentSessions,
  getActiveSession,
  getActiveSessionStatus,
  getWorkoutSummary,
} from "../fitness/sessions";
import { logSet, undoLastSet, updateSet, deleteSet } from "../fitness/sets";
import { getExerciseHistory } from "../fitness/exercises";
import { logMeal, deleteMeal } from "../fitness/meals";
import { logFoodItems, updateFoodLog, deleteFoodLog } from "../fitness/food-logs";
import { saveFoodItem, getFoodItems, deleteFoodItem } from "../fitness/food-items";
import { logBodyMetric, logWeight, getWeightTrend } from "../fitness/body-metrics";
import { getDailyBrief, saveAthleteProfile, saveDailyCheckIn } from "../fitness/coach";
import {
  getTodayWorkout,
  getTodayNutrition,
  getCoachingContext,
} from "../fitness/context";

/**
 * Route any AI-structured action to the corresponding fitness service.
 * Used identically by external ChatGPT actions or future in-app chatbots.
 */
export async function routeAction(
  supabase: SupabaseClient,
  userId: string,
  rawPayload: unknown
): Promise<ActionResult> {
  const parsed = fitnessActionSchema.safeParse(rawPayload);

  if (!parsed.success) {
    const errorDetails = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    const actionName =
      typeof rawPayload === "object" && rawPayload !== null && "action" in rawPayload
        ? String((rawPayload as { action: unknown }).action)
        : "unknown";
    return {
      success: false,
      action: actionName,
      message: `Validation failed: ${errorDetails}`,
      error: errorDetails,
    };
  }

  const action = parsed.data;

  try {
    switch (action.action) {
      // ── Sessions ─────────────────────────────────────────────────────────
      case "start_session": {
        const session = await createSession(supabase, userId, {
          workout_type: action.workout_type,
          notes: action.notes,
          started_at: action.started_at,
        });
        return {
          success: true,
          action: action.action,
          message: `Started ${session.workout_type || "workout"} session`,
          data: session,
        };
      }

      case "end_session": {
        let sessionId = action.session_id;
        if (!sessionId) {
          const active = await getActiveSession(supabase, userId);
          if (!active) {
            return {
              success: false,
              action: action.action,
              message: "No active workout session found to end",
            };
          }
          sessionId = active.id;
        }
        const session = await endSession(supabase, userId, sessionId);
        return {
          success: true,
          action: action.action,
          message: "Workout session ended",
          data: session,
        };
      }

      // ── Sets ─────────────────────────────────────────────────────────────
      case "log_set": {
        const result = await logSet(supabase, userId, {
          exercise: action.exercise,
          weight_kg: action.weight_kg ?? undefined,
          reps: action.reps ?? undefined,
          rir: action.rir ?? undefined,
          rpe: action.rpe ?? undefined,
          duration_seconds: action.duration_seconds ?? undefined,
          notes: action.notes ?? undefined,
          session_id: action.session_id,
          workout_type: action.workout_type,
          raw_input: action.raw_input,
        });

        const details = [
          result.exercise_name,
          result.set.weight_kg !== null ? `${result.set.weight_kg}kg` : null,
          result.set.reps !== null ? `${result.set.reps} reps` : null,
          result.set.rir !== null ? `RIR ${result.set.rir}` : null,
        ]
          .filter(Boolean)
          .join(" × ");

        return {
          success: true,
          action: action.action,
          message: `Logged set: ${details}`,
          data: result,
        };
      }

      case "update_set": {
        const updated = await updateSet(supabase, userId, action.set_id, {
          weight_kg: action.weight_kg ?? undefined,
          reps: action.reps ?? undefined,
          rir: action.rir ?? undefined,
          rpe: action.rpe ?? undefined,
          notes: action.notes ?? undefined,
        });
        return {
          success: true,
          action: action.action,
          message: "Set updated successfully",
          data: updated,
        };
      }

      case "delete_set": {
        await deleteSet(supabase, userId, action.set_id);
        return {
          success: true,
          action: action.action,
          message: "Set deleted successfully",
        };
      }

      case "undo_last_set": {
        const undone = await undoLastSet(supabase, userId, action.session_id);
        return { success: true, action: action.action, message: "Undid the most recent set", data: undone };
      }

      // ── Meals & Food ─────────────────────────────────────────────────────
      case "log_meal": {
        const meal = await logMeal(supabase, userId, {
          meal_type: action.meal_type,
          raw_input: action.raw_input,
          notes: action.notes,
          logged_at: action.logged_at,
        });

        const foods = await logFoodItems(supabase, userId, meal.id, action.foods);

        const totalCalories = foods.reduce((acc, f) => acc + (f.calories || 0), 0);
        const totalProtein = foods.reduce((acc, f) => acc + (f.protein_g || 0), 0);

        return {
          success: true,
          action: action.action,
          message: `Logged ${action.meal_type}: ${foods.length} items (${Math.round(totalCalories)} kcal, ${Math.round(totalProtein)}g protein)`,
          data: { meal, food_logs: foods },
        };
      }

      case "update_food_log": {
        const updated = await updateFoodLog(supabase, userId, action.food_log_id, {
          food_name: action.food_name,
          quantity: action.quantity ?? undefined,
          unit: action.unit ?? undefined,
          calories: action.calories ?? undefined,
          protein_g: action.protein_g ?? undefined,
          carbs_g: action.carbs_g ?? undefined,
          fat_g: action.fat_g ?? undefined,
          fibre_g: action.fibre_g ?? undefined,
          is_estimated: action.is_estimated,
          notes: action.notes ?? undefined,
        });
        return {
          success: true,
          action: action.action,
          message: `Updated food entry: ${updated.food_name}`,
          data: updated,
        };
      }

      case "delete_meal": {
        await deleteMeal(supabase, userId, action.meal_id);
        return {
          success: true,
          action: action.action,
          message: "Meal and food items deleted",
        };
      }

      case "delete_food_log": {
        await deleteFoodLog(supabase, userId, action.food_log_id);
        return {
          success: true,
          action: action.action,
          message: "Food item deleted",
        };
      }

      // ── Food Items & Products Catalog ────────────────────────────────────
      case "save_food_item": {
        const item = await saveFoodItem(supabase, userId, {
          name: action.name,
          brand: action.brand,
          serving_size: action.serving_size,
          serving_unit: action.serving_unit,
          calories_per_serving: action.calories_per_serving,
          protein_per_serving: action.protein_per_serving,
          carbs_per_serving: action.carbs_per_serving,
          fat_per_serving: action.fat_per_serving,
          fibre_per_serving: action.fibre_per_serving,
          aliases: action.aliases,
          barcode: action.barcode,
          notes: action.notes,
        });

        const sUnit = item.serving_unit || "g";
        const sSize = item.serving_size || 100;
        return {
          success: true,
          action: action.action,
          message: `Saved product '${item.name}': ${item.calories_per_serving} kcal, ${item.protein_per_serving}g protein per ${sSize}${sUnit}`,
          data: item,
        };
      }

      case "search_food_items": {
        const items = await getFoodItems(supabase, userId, action.query);
        return {
          success: true,
          action: action.action,
          message: `Found ${items.length} product(s) in catalog`,
          data: items,
        };
      }

      case "delete_food_item": {
        await deleteFoodItem(supabase, userId, action.food_item_id);
        return {
          success: true,
          action: action.action,
          message: "Product removed from catalog",
        };
      }

      // ── Body Metrics ─────────────────────────────────────────────────────
      case "log_weight": {
        const metric = await logWeight(
          supabase,
          userId,
          action.value,
          action.notes,
          action.measured_at
        );
        return {
          success: true,
          action: action.action,
          message: `Logged bodyweight: ${metric.value} kg`,
          data: metric,
        };
      }

      case "log_measurement": {
        const metric = await logBodyMetric(supabase, userId, {
          metric_type: action.metric_type,
          value: action.value,
          notes: action.notes,
          measured_at: action.measured_at,
        });
        return { success: true, action: action.action, message: `Logged ${metric.metric_type}: ${metric.value}`, data: metric };
      }

      // ── Queries & Coaching Context ───────────────────────────────────────
      case "get_today_workout": {
        const todaySessions = await getTodayWorkout(supabase, userId);
        return {
          success: true,
          action: action.action,
          message: `Retrieved ${todaySessions.length} session(s) today`,
          data: todaySessions,
        };
      }

      case "get_active_session": {
        const active = await getActiveSessionStatus(supabase, userId);
        return { success: true, action: action.action, message: active ? "Retrieved active session" : "No active session", data: active };
      }

      case "get_workout_summary": {
        const summary = await getWorkoutSummary(supabase, userId, action.session_id);
        return { success: true, action: action.action, message: "Retrieved workout summary", data: summary };
      }

      case "get_recent_sessions": {
        const sessions = await getRecentSessions(supabase, userId, action.limit);
        return {
          success: true,
          action: action.action,
          message: `Retrieved ${sessions.length} recent session(s)`,
          data: sessions,
        };
      }

      case "get_exercise_history": {
        const history = await getExerciseHistory(
          supabase,
          userId,
          action.exercise,
          action.limit
        );
        return {
          success: true,
          action: action.action,
          message: `Retrieved history for ${history.exercise.name} (${history.sets.length} sets)`,
          data: history,
        };
      }

      case "get_today_nutrition": {
        const nutrition = await getTodayNutrition(supabase, userId, action.date);
        return {
          success: true,
          action: action.action,
          message: `Today's nutrition: ${nutrition.total_calories} kcal, ${nutrition.total_protein_g}g P, ${nutrition.total_carbs_g}g C, ${nutrition.total_fat_g}g F across ${nutrition.meal_count} meal(s)`,
          data: nutrition,
        };
      }

      case "get_weight_trend": {
        const trend = await getWeightTrend(supabase, userId, action.days);
        return {
          success: true,
          action: action.action,
          message: `Retrieved ${trend.length} weight readings over ${action.days} days`,
          data: trend,
        };
      }

      case "get_coaching_context": {
        const context = await getCoachingContext(supabase, userId);
        return {
          success: true,
          action: action.action,
          message: "Retrieved comprehensive coaching context",
          data: context,
        };
      }

      case "get_daily_brief": {
        const brief = await getDailyBrief(supabase, userId);
        return { success: true, action: action.action, message: "Retrieved daily coaching brief", data: brief };
      }

      case "update_athlete_profile": {
        const { action: _action, ...profileInput } = action;
        void _action;
        const profile = await saveAthleteProfile(supabase, userId, profileInput);
        return { success: true, action: action.action, message: "Updated athlete profile and coaching targets", data: profile };
      }

      case "record_check_in": {
        const { action: _action, ...checkInInput } = action;
        void _action;
        const checkIn = await saveDailyCheckIn(supabase, userId, checkInInput);
        return { success: true, action: action.action, message: "Saved daily recovery check-in", data: checkIn };
      }

      case "explain_exercise": {
        return {
          success: true,
          action: action.action,
          message: `Generated biomechanics and technique guide for ${action.exercise}`,
          data: {
            exercise: action.exercise,
            cues: action.cues || [
              "Maintain steady 2-3s eccentric control",
              "Keep joint aligned in active plane of motion",
              "Execute full range of motion with smooth turnaround",
            ],
          },
        };
      }

      default: {
        const unknownAction = action as { action: string };
        return {
          success: false,
          action: unknownAction.action || "unknown",
          message: `Unknown action: ${unknownAction.action}`,
        };
      }
    }
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to execute action";
    return {
      success: false,
      action: action.action,
      message: errorMsg,
      error: errorMsg,
    };
  }
}
