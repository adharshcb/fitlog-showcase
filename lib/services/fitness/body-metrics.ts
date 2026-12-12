import { SupabaseClient } from "@supabase/supabase-js";

// ── Types ────────────────────────────────────────────────────────────────

export interface BodyMetric {
  id: string;
  user_id: string;
  metric_type: string;
  value: number;
  measured_at: string;
  notes: string | null;
  created_at: string;
}

export interface LogMetricParams {
  metric_type?: string;
  value: number;
  measured_at?: string;
  notes?: string;
}

export interface MeasurementSummary {
  metric_type: string;
  label: string;
  unit: string;
  category: "composition" | "upper_body" | "lower_body" | "mobility";
  latest_value: number;
  latest_date: string;
  baseline_value: number;
  baseline_date: string;
  change: number;
  notes: string | null;
}

export const METRIC_CONFIG: Record<
  string,
  { label: string; unit: string; category: "composition" | "upper_body" | "lower_body" | "mobility" }
> = {
  weight_kg: { label: "Weight", unit: "kg", category: "composition" },
  height_cm: { label: "Height", unit: "cm", category: "composition" },
  waist_cm: { label: "Waist / Belly", unit: "cm", category: "composition" },
  neck_cm: { label: "Neck", unit: "cm", category: "upper_body" },
  chest_cm: { label: "Chest", unit: "cm", category: "upper_body" },
  shoulders_cm: { label: "Shoulders", unit: "cm", category: "upper_body" },
  biceps_lower_cm: { label: "Biceps (Lower)", unit: "cm", category: "upper_body" },
  biceps_flexed_cm: { label: "Biceps + Triceps", unit: "cm", category: "upper_body" },
  forearm_cm: { label: "Forearm", unit: "cm", category: "upper_body" },
  wrist_cm: { label: "Wrist", unit: "cm", category: "upper_body" },
  thigh_cm: { label: "Thigh", unit: "cm", category: "lower_body" },
  calf_upper_cm: { label: "Upper Calf", unit: "cm", category: "lower_body" },
  elbow_extension_deg: { label: "Elbow Extension Angle", unit: "°", category: "mobility" },
};

// ── Service Functions ────────────────────────────────────────────────────

export async function logBodyMetric(
  supabase: SupabaseClient,
  userId: string,
  params: LogMetricParams
): Promise<BodyMetric> {
  const { data, error } = await supabase
    .from("body_metrics")
    .insert({
      user_id: userId,
      metric_type: params.metric_type ?? "weight_kg",
      value: params.value,
      measured_at: params.measured_at ?? new Date().toISOString(),
      notes: params.notes ?? null,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to log body metric: ${error.message}`);
  return data;
}

export async function logWeight(
  supabase: SupabaseClient,
  userId: string,
  value: number,
  notes?: string,
  measuredAt?: string
): Promise<BodyMetric> {
  return logBodyMetric(supabase, userId, {
    metric_type: "weight_kg",
    value,
    notes,
    measured_at: measuredAt,
  });
}

export async function getWeightTrend(
  supabase: SupabaseClient,
  userId: string,
  days: number = 90
): Promise<BodyMetric[]> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const { data, error } = await supabase
    .from("body_metrics")
    .select("*")
    .eq("user_id", userId)
    .eq("metric_type", "weight_kg")
    .gte("measured_at", startDate.toISOString())
    .order("measured_at", { ascending: true });

  if (error) throw new Error(`Failed to get weight trend: ${error.message}`);
  return data ?? [];
}

export async function getLatestWeight(
  supabase: SupabaseClient,
  userId: string
): Promise<BodyMetric | null> {
  const { data, error } = await supabase
    .from("body_metrics")
    .select("*")
    .eq("user_id", userId)
    .eq("metric_type", "weight_kg")
    .order("measured_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Failed to get latest weight: ${error.message}`);
  return data;
}

export async function getAllBodyMetrics(
  supabase: SupabaseClient,
  userId: string
): Promise<BodyMetric[]> {
  const { data, error } = await supabase
    .from("body_metrics")
    .select("*")
    .eq("user_id", userId)
    .order("measured_at", { ascending: false });

  if (error) throw new Error(`Failed to get body metrics: ${error.message}`);
  return data ?? [];
}

export async function getMeasurementSummaries(
  supabase: SupabaseClient,
  userId: string
): Promise<MeasurementSummary[]> {
  const { data, error } = await supabase
    .from("body_metrics")
    .select("*")
    .eq("user_id", userId)
    .order("measured_at", { ascending: true });

  if (error) throw new Error(`Failed to get measurements: ${error.message}`);
  const rows: BodyMetric[] = data ?? [];

  // Group by metric_type
  const grouped: Record<string, BodyMetric[]> = {};
  for (const row of rows) {
    if (!grouped[row.metric_type]) {
      grouped[row.metric_type] = [];
    }
    grouped[row.metric_type].push(row);
  }

  const summaries: MeasurementSummary[] = [];

  for (const [metricType, list] of Object.entries(grouped)) {
    const config = METRIC_CONFIG[metricType] || {
      label: metricType.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
      unit: "",
      category: "composition",
    };

    const baseline = list[0];
    const latest = list[list.length - 1];
    const change = Math.round((latest.value - baseline.value) * 100) / 100;

    summaries.push({
      metric_type: metricType,
      label: config.label,
      unit: config.unit,
      category: config.category,
      latest_value: latest.value,
      latest_date: latest.measured_at,
      baseline_value: baseline.value,
      baseline_date: baseline.measured_at,
      change,
      notes: latest.notes,
    });
  }

  return summaries;
}

export async function deleteBodyMetric(
  supabase: SupabaseClient,
  userId: string,
  id: string
): Promise<void> {
  const { error } = await supabase
    .from("body_metrics")
    .delete()
    .eq("id", id)
    .eq("user_id", userId);

  if (error) throw new Error(`Failed to delete body metric: ${error.message}`);
}
