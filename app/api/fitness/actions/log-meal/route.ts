import { NextRequest, NextResponse } from "next/server";
import { corsHeaders, handleActionRequest } from "../auth-helper";

// CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

/**
 * POST /api/fitness/actions/log-meal
 * Log a meal with food items. Action is auto-injected as "log_meal".
 * ChatGPT sees this as a focused tool with required macro fields.
 */
export async function POST(request: NextRequest) {
  return handleActionRequest(request, "log_meal");
}
