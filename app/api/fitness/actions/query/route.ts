import { NextRequest, NextResponse } from "next/server";
import { corsHeaders, handleActionRequest } from "../auth-helper";

// CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

/**
 * POST /api/fitness/actions/query
 * Query training context, nutrition, exercise history, weight trends,
 * and handle corrections/deletions.
 *
 * Body must include `action`:
 *   "get_coaching_context" | "get_today_nutrition" | "get_exercise_history" |
 *   "get_today_workout" | "get_recent_sessions" | "get_weight_trend" |
 *   "explain_exercise" | "update_set" | "delete_set" |
 *   "update_food_log" | "delete_food_log" | "delete_meal"
 */
export async function POST(request: NextRequest) {
  return handleActionRequest(request);
}
