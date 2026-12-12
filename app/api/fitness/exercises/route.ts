import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import {
  listExercises,
  findOrCreateExercise,
  getExerciseHistory,
} from "@/lib/services/fitness/exercises";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const exerciseName = searchParams.get("name");
  const limit = parseInt(searchParams.get("limit") || "30", 10);

  try {
    if (exerciseName) {
      const history = await getExerciseHistory(supabase, user.id, exerciseName, limit);
      return NextResponse.json(history);
    }

    const exercises = await listExercises(supabase, user.id);
    return NextResponse.json(exercises);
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
    const { name, muscle_group } = body;

    if (!name || !name.trim()) {
      return NextResponse.json(
        { error: "name is required" },
        { status: 400 }
      );
    }

    const exercise = await findOrCreateExercise(
      supabase,
      user.id,
      name,
      muscle_group
    );

    return NextResponse.json(exercise, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to create exercise";
    return NextResponse.json({ error: errorMsg }, { status: 400 });
  }
}
