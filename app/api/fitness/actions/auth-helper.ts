import { NextRequest, NextResponse } from "next/server";
import { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/utils/supabase/admin";
import { createClient as createServerClient } from "@/utils/supabase/server";
import { validateApiKey } from "@/lib/services/auth/api-keys";
import { routeAction } from "@/lib/services/ai/action-router";

// CORS headers for ChatGPT GPT Actions
export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export interface AuthContext {
  supabase: SupabaseClient;
  userId: string;
}

/**
 * Resolve auth from request headers (API key, JWT, or cookie session).
 * Shared across all fitness action sub-routes.
 */
export async function resolveAuthContext(
  request: NextRequest
): Promise<AuthContext | null> {
  const authHeader = request.headers.get("Authorization");
  const configuredApiKey = process.env.FITNESS_API_KEY;
  const defaultUserId = process.env.FITNESS_DEFAULT_USER_ID;

  let supabase: SupabaseClient | null = null;
  let userId: string | null = null;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.replace("Bearer ", "").trim();
    const adminSupabase = createAdminClient();

    // 1. User-specific API key (fit_usr_*)
    if (token.startsWith("fit_usr_")) {
      const resolvedUserId = await validateApiKey(adminSupabase, token);
      if (resolvedUserId) {
        supabase = adminSupabase;
        userId = resolvedUserId;
      }
    }
    // 2. Legacy global API key fallback
    else if (configuredApiKey && defaultUserId && token === configuredApiKey) {
      supabase = adminSupabase;
      userId = defaultUserId;
    }
    // 3. Supabase Auth JWT token
    else {
      const {
        data: { user },
      } = await adminSupabase.auth.getUser(token);
      if (user) {
        supabase = adminSupabase;
        userId = user.id;
      }
    }
  }

  // Fallback 4: check standard cookie session (e.g. from dashboard UI)
  if (!userId) {
    const serverSupabase = await createServerClient();
    const {
      data: { user },
    } = await serverSupabase.auth.getUser();

    if (user) {
      supabase = serverSupabase;
      userId = user.id;
    }
  }

  if (!userId || !supabase) return null;
  return { supabase, userId };
}

/**
 * Handle a fitness action request: authenticate, inject action field, route.
 * Used by all focused sub-route handlers.
 */
export async function handleActionRequest(
  request: NextRequest,
  actionOverride?: string
): Promise<NextResponse> {
  try {
    const auth = await resolveAuthContext(request);
    if (!auth) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized: Invalid or missing API key / session",
        },
        { status: 401, headers: corsHeaders }
      );
    }

    const payload = await request.json();

    // Inject the action field if this is a single-action endpoint
    const finalPayload = actionOverride
      ? { ...payload, action: actionOverride }
      : payload;

    const result = await routeAction(auth.supabase, auth.userId, finalPayload);

    return NextResponse.json(result, {
      status: result.success ? 200 : 400,
      headers: corsHeaders,
    });
  } catch (err: unknown) {
    const errorMessage =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json(
      {
        success: false,
        error: errorMessage,
      },
      { status: 500, headers: corsHeaders }
    );
  }
}
