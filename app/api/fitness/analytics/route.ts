import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getHypertrophyAnalytics } from "@/lib/services/fitness/analytics";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const analytics = await getHypertrophyAnalytics(supabase, user.id);
    return NextResponse.json(analytics);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to load analytics";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
