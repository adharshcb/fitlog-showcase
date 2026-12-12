import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getFoodItems, saveFoodItem } from "@/lib/services/fitness/food-items";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query") || undefined;
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!) : 50;

    const items = await getFoodItems(supabase, user.id, query, limit);
    return NextResponse.json(items);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    if (!body.name || body.calories_per_serving === undefined) {
      return NextResponse.json(
        { error: "Product name and calories_per_serving are required" },
        { status: 400 }
      );
    }

    const item = await saveFoodItem(supabase, user.id, {
      name: body.name,
      brand: body.brand,
      serving_size: body.serving_size !== undefined ? Number(body.serving_size) : undefined,
      serving_unit: body.serving_unit,
      calories_per_serving: Number(body.calories_per_serving),
      protein_per_serving: body.protein_per_serving !== undefined ? Number(body.protein_per_serving) : undefined,
      carbs_per_serving: body.carbs_per_serving !== undefined ? Number(body.carbs_per_serving) : undefined,
      fat_per_serving: body.fat_per_serving !== undefined ? Number(body.fat_per_serving) : undefined,
      fibre_per_serving: body.fibre_per_serving !== undefined ? Number(body.fibre_per_serving) : undefined,
      aliases: body.aliases,
      barcode: body.barcode,
      notes: body.notes,
    });

    return NextResponse.json({ success: true, item });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
