import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getCoachingContext, getTodayNutrition } from "@/lib/services/fitness/context";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");

  try {
    if (type === "nutrition") {
      const date = searchParams.get("date") || undefined;
      const data = await getTodayNutrition(supabase, user.id, date);
      return NextResponse.json(data);
    }

    const context = await getCoachingContext(supabase, user.id);
    return NextResponse.json(context);
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
