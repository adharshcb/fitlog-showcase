-- Coach Core: user-owned profile, recovery check-ins, and habits.

CREATE TABLE IF NOT EXISTS athlete_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  goal TEXT NOT NULL DEFAULT 'hypertrophy',
  calorie_target INTEGER CHECK (calorie_target IS NULL OR calorie_target BETWEEN 500 AND 10000),
  protein_target_g NUMERIC(6,1) CHECK (protein_target_g IS NULL OR protein_target_g BETWEEN 0 AND 1000),
  carbs_target_g NUMERIC(6,1) CHECK (carbs_target_g IS NULL OR carbs_target_g BETWEEN 0 AND 2000),
  fat_target_g NUMERIC(6,1) CHECK (fat_target_g IS NULL OR fat_target_g BETWEEN 0 AND 1000),
  training_days_per_week SMALLINT CHECK (training_days_per_week IS NULL OR training_days_per_week BETWEEN 1 AND 7),
  equipment_notes TEXT,
  dietary_preferences TEXT[] NOT NULL DEFAULT '{}',
  injuries_or_limitations TEXT,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS daily_check_ins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  check_in_date DATE NOT NULL DEFAULT CURRENT_DATE,
  sleep_hours NUMERIC(3,1) CHECK (sleep_hours IS NULL OR sleep_hours BETWEEN 0 AND 24),
  energy SMALLINT CHECK (energy IS NULL OR energy BETWEEN 1 AND 5),
  soreness SMALLINT CHECK (soreness IS NULL OR soreness BETWEEN 1 AND 5),
  stress SMALLINT CHECK (stress IS NULL OR stress BETWEEN 1 AND 5),
  pain_notes TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, check_in_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_check_ins_user_date ON daily_check_ins (user_id, check_in_date DESC);

ALTER TABLE athlete_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_check_ins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own athlete profile" ON athlete_profiles
  FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can manage own daily check-ins" ON daily_check_ins
  FOR ALL TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON athlete_profiles, daily_check_ins TO authenticated;
