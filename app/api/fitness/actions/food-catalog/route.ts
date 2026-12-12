import { NextRequest, NextResponse } from "next/server";
import { corsHeaders, handleActionRequest } from "../auth-helper";

// CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

/**
 * POST /api/fitness/actions/food-catalog
 * Manage the master food/product catalog.
 * Body must include `action`: "save_food_item" | "search_food_items" | "delete_food_item"
 */
export async function POST(request: NextRequest) {
  return handleActionRequest(request);
}
