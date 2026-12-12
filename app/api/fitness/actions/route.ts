import { NextRequest, NextResponse } from "next/server";
import { corsHeaders, handleActionRequest } from "./auth-helper";

// CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

/**
 * Catch-all fitness action endpoint (backwards compatible).
 * The in-app chatbot and existing integrations still use this.
 * Payload must include `action` field in body.
 */
export async function POST(request: NextRequest) {
  return handleActionRequest(request);
}
