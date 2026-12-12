import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { logMeal, getMealsByDate } from "@/lib/services/fitness/meals";
import { logFoodItems, FoodLog } from "@/lib/services/fitness/food-logs";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const date = searchParams.get("date") || undefined;

  try {
    const meals = await getMealsByDate(supabase, user.id, date);
    return NextResponse.json(meals);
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
    const { meal_type, raw_input, notes, logged_at, foods } = body;

    if (!Array.isArray(foods) || foods.length === 0) {
      return NextResponse.json({ error: "At least one food item is required" }, { status: 400 });
    }
    const incompleteFood = foods.some((food: Record<string, unknown>) =>
      !food.food_name || ["calories", "protein_g", "carbs_g", "fat_g"].some((key) =>
        typeof food[key] !== "number" || !Number.isFinite(food[key]) || Number(food[key]) < 0
      )
    );
    if (incompleteFood) {
      return NextResponse.json({ error: "Each food item requires non-negative calories, protein_g, carbs_g, and fat_g" }, { status: 400 });
    }

    const meal = await logMeal(supabase, user.id, {
      meal_type,
      raw_input,
      notes,
      logged_at,
    });

    const foodLogs: FoodLog[] = await logFoodItems(supabase, user.id, meal.id, foods);

    return NextResponse.json({ meal, food_logs: foodLogs }, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to log meal";
    return NextResponse.json({ error: errorMsg }, { status: 400 });
  }
}
