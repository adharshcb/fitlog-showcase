import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import {
  createSession,
  getActiveSessionStatus,
  getRecentSessions,
  getTodaySessions,
} from "@/lib/services/fitness/sessions";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const todayOnly = searchParams.get("today") === "true";
  const activeOnly = searchParams.get("active") === "true";
  const limit = parseInt(searchParams.get("limit") || "20", 10);

  try {
    if (todayOnly) {
      const data = await getTodaySessions(supabase, user.id);
      return NextResponse.json(data);
    }
    if (activeOnly) {
      return NextResponse.json(await getActiveSessionStatus(supabase, user.id));
    }
    const data = await getRecentSessions(supabase, user.id, limit);
    return NextResponse.json(data);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const session = await createSession(supabase, user.id, body);
    return NextResponse.json(session, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 400 });
  }
}
