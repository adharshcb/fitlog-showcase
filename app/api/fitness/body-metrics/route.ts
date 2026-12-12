import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import {
  logBodyMetric,
  getWeightTrend,
  getLatestWeight,
  getAllBodyMetrics,
  getMeasurementSummaries,
} from "@/lib/services/fitness/body-metrics";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const days = parseInt(searchParams.get("days") || "90", 10);
  const latestOnly = searchParams.get("latest") === "true";
  const type = searchParams.get("type"); // 'summary' | 'all' | 'trend'

  try {
    if (type === "summary") {
      const summaries = await getMeasurementSummaries(supabase, user.id);
      return NextResponse.json(summaries);
    }

    if (type === "all") {
      const all = await getAllBodyMetrics(supabase, user.id);
      return NextResponse.json(all);
    }

    if (latestOnly) {
      const latest = await getLatestWeight(supabase, user.id);
      return NextResponse.json(latest);
    }

    const trend = await getWeightTrend(supabase, user.id, days);
    return NextResponse.json(trend);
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
    const { metric_type, value, notes, measured_at } = body;

    if (value === undefined || isNaN(parseFloat(value))) {
      return NextResponse.json(
        { error: "Valid numeric value is required" },
        { status: 400 }
      );
    }

    const metric = await logBodyMetric(supabase, user.id, {
      metric_type: metric_type || "weight_kg",
      value: parseFloat(value),
      notes,
      measured_at,
    });

    return NextResponse.json(metric, { status: 201 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Failed to log metric";
    return NextResponse.json({ error: errorMsg }, { status: 400 });
  }
}
