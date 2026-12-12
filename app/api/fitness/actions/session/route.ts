import { NextRequest, NextResponse } from "next/server";
import { corsHeaders, handleActionRequest } from "../auth-helper";

// CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

/**
 * POST /api/fitness/actions/session
 * Manage workout sessions.
 * Body must include `action`: "start_session" | "end_session"
 */
export async function POST(request: NextRequest) {
  return handleActionRequest(request);
}
