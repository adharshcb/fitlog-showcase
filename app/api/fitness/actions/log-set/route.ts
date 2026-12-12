import { NextRequest, NextResponse } from "next/server";
import { corsHeaders, handleActionRequest } from "../auth-helper";

// CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

/**
 * POST /api/fitness/actions/log-set
 * Log a completed workout set. Action is auto-injected as "log_set".
 */
export async function POST(request: NextRequest) {
  return handleActionRequest(request, "log_set");
}
