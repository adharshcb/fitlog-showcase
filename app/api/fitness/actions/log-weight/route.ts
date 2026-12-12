import { NextRequest, NextResponse } from "next/server";
import { corsHeaders, handleActionRequest } from "../auth-helper";

// CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

/**
 * POST /api/fitness/actions/log-weight
 * Log a bodyweight reading. Action is auto-injected as "log_weight".
 */
export async function POST(request: NextRequest) {
  return handleActionRequest(request, "log_weight");
}
