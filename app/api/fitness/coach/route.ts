import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getDailyBrief, saveAthleteProfile, saveDailyCheckIn } from "@/lib/services/fitness/coach";

async function getAuthenticatedClient() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function GET() {
  const { supabase, user } = await getAuthenticatedClient();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await getDailyBrief(supabase, user.id));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load coach brief" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const { supabase, user } = await getAuthenticatedClient();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json();
    const profile = await saveAthleteProfile(supabase, user.id, body);
    return NextResponse.json(profile);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to save profile" }, { status: 400 });
  }
}

export async function POST(request: NextRequest) {
  const { supabase, user } = await getAuthenticatedClient();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await request.json();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.check_in_date || "")) {
      return NextResponse.json({ error: "check_in_date must be YYYY-MM-DD" }, { status: 400 });
    }
    const checkIn = await saveDailyCheckIn(supabase, user.id, body);
    return NextResponse.json(checkIn, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to save check-in" }, { status: 400 });
  }
}
