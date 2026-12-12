import { SupabaseClient } from "@supabase/supabase-js";
import { getCoachingContext } from "./context";

export interface AthleteProfile {
  user_id: string;
  goal: string;
  calorie_target: number | null;
  protein_target_g: number | null;
  carbs_target_g: number | null;
  fat_target_g: number | null;
  training_days_per_week: number | null;
  equipment_notes: string | null;
  dietary_preferences: string[];
  injuries_or_limitations: string | null;
  timezone: string;
}

export interface DailyCheckIn {
  id: string;
  user_id: string;
  check_in_date: string;
  sleep_hours: number | null;
  energy: number | null;
  soreness: number | null;
  stress: number | null;
  pain_notes: string | null;
  notes: string | null;
}

export async function getAthleteProfile(supabase: SupabaseClient, userId: string): Promise<AthleteProfile | null> {
  const { data, error } = await supabase.from("athlete_profiles").select("*").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(`Failed to get athlete profile: ${error.message}`);
  return data as AthleteProfile | null;
}

export async function saveAthleteProfile(
  supabase: SupabaseClient,
  userId: string,
  profile: Partial<Omit<AthleteProfile, "user_id">>
): Promise<AthleteProfile> {
  const { data, error } = await supabase
    .from("athlete_profiles")
    .upsert({ user_id: userId, ...profile, updated_at: new Date().toISOString() }, { onConflict: "user_id" })
    .select("*")
    .single();
  if (error) throw new Error(`Failed to save athlete profile: ${error.message}`);
  return data as AthleteProfile;
}

export async function getDailyCheckIn(supabase: SupabaseClient, userId: string, date: string): Promise<DailyCheckIn | null> {
  const { data, error } = await supabase
    .from("daily_check_ins")
    .select("*")
    .eq("user_id", userId)
    .eq("check_in_date", date)
    .maybeSingle();
  if (error) throw new Error(`Failed to get daily check-in: ${error.message}`);
  return data as DailyCheckIn | null;
}

export async function saveDailyCheckIn(
  supabase: SupabaseClient,
  userId: string,
  checkIn: Partial<Omit<DailyCheckIn, "id" | "user_id">> & { check_in_date: string }
): Promise<DailyCheckIn> {
  const { data, error } = await supabase
    .from("daily_check_ins")
    .upsert({ user_id: userId, ...checkIn, updated_at: new Date().toISOString() }, { onConflict: "user_id,check_in_date" })
    .select("*")
    .single();
  if (error) throw new Error(`Failed to save daily check-in: ${error.message}`);
  return data as DailyCheckIn;
}

export async function getDailyBrief(supabase: SupabaseClient, userId: string) {
  const context = await getCoachingContext(supabase, userId);
  const profile = await getAthleteProfile(supabase, userId);
  const checkIn = await getDailyCheckIn(supabase, userId, context.today.date);
  const targets = {
    calories: profile?.calorie_target ?? 2400,
    protein_g: profile?.protein_target_g ?? 160,
    carbs_g: profile?.carbs_target_g ?? 250,
    fat_g: profile?.fat_target_g ?? 70,
  };
  const nutrition = context.today.nutrition;
  const painFlag = Boolean(checkIn?.pain_notes?.trim());
  const recoveryFlag = Boolean(checkIn && ((checkIn.energy !== null && checkIn.energy <= 2) || (checkIn.soreness !== null && checkIn.soreness >= 4) || (checkIn.sleep_hours !== null && checkIn.sleep_hours < 6)));
  const recommendation = painFlag
    ? "Do not prescribe through pain. Use a pain-free alternative or seek qualified clinical advice."
    : recoveryFlag
      ? "Recovery looks limited today. Reduce load or volume and keep effort conservative."
      : `Train ${context.training_context.suggested_next_workout_type} if it is a training day; otherwise prioritize recovery and nutrition.`;

  return {
    generated_at: new Date().toISOString(),
    profile,
    check_in: checkIn,
    training: context.training_context,
    today: context.today,
    targets,
    remaining: {
      calories: Math.max(0, targets.calories - nutrition.total_calories),
      protein_g: Math.max(0, targets.protein_g - nutrition.total_protein_g),
      carbs_g: Math.max(0, targets.carbs_g - nutrition.total_carbs_g),
      fat_g: Math.max(0, targets.fat_g - nutrition.total_fat_g),
    },
    safety: { pain_flag: painFlag, recovery_flag: recoveryFlag },
    recommendation,
  };
}
