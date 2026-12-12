import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getWorkoutSummary } from "@/lib/services/fitness/sessions";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { id } = await context.params;
    return NextResponse.json(await getWorkoutSummary(supabase, user.id, id));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to load workout summary" }, { status: 400 });
  }
}
