-- Migration 002: Create fitness tables
-- All tables use user_id = auth.uid() for RLS

-- ══════════════════════════════════════════════════════════════════════════
-- WORKOUT TYPES (configurable per user)
-- ══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS workout_types (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  sort_order  SMALLINT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (user_id, name)
);

ALTER TABLE workout_types ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own workout_types" ON workout_types
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own workout_types" ON workout_types
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own workout_types" ON workout_types
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can delete own workout_types" ON workout_types
  FOR DELETE TO authenticated USING (user_id = auth.uid());


-- ══════════════════════════════════════════════════════════════════════════
-- EXERCISES (canonical exercise definitions per user)
-- ══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS exercises (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  aliases       TEXT[] DEFAULT '{}',
  muscle_group  TEXT,
  created_at    TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_exercises_user ON exercises (user_id);

ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own exercises" ON exercises
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own exercises" ON exercises
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own exercises" ON exercises
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can delete own exercises" ON exercises
  FOR DELETE TO authenticated USING (user_id = auth.uid());


-- ══════════════════════════════════════════════════════════════════════════
-- WORKOUT SESSIONS (one per workout)
-- ══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS workout_sessions (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workout_type  TEXT,
  started_at    TIMESTAMPTZ DEFAULT now() NOT NULL,
  ended_at      TIMESTAMPTZ,
  notes         TEXT,
  created_at    TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_date ON workout_sessions (user_id, started_at DESC);

ALTER TABLE workout_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own sessions" ON workout_sessions
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own sessions" ON workout_sessions
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own sessions" ON workout_sessions
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can delete own sessions" ON workout_sessions
  FOR DELETE TO authenticated USING (user_id = auth.uid());


-- ══════════════════════════════════════════════════════════════════════════
-- WORKOUT SETS (individual sets within a session)
-- ══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS workout_sets (
  id                UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id        UUID NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
  exercise_id       UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
  set_order         SMALLINT NOT NULL DEFAULT 1,
  weight_kg         NUMERIC(6,2),
  reps              SMALLINT,
  rir               SMALLINT,
  rpe               NUMERIC(3,1),
  duration_seconds  INT,
  notes             TEXT,
  raw_input         TEXT,
  created_at        TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at        TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sets_session ON workout_sets (session_id, set_order);
CREATE INDEX IF NOT EXISTS idx_sets_exercise ON workout_sets (exercise_id, created_at DESC);

ALTER TABLE workout_sets ENABLE ROW LEVEL SECURITY;

-- RLS via parent session's user_id
CREATE POLICY "Users can read own sets" ON workout_sets
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM workout_sessions s
    WHERE s.id = workout_sets.session_id AND s.user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own sets" ON workout_sets
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM workout_sessions s
    WHERE s.id = workout_sets.session_id AND s.user_id = auth.uid()
  ));

CREATE POLICY "Users can update own sets" ON workout_sets
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM workout_sessions s
    WHERE s.id = workout_sets.session_id AND s.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM workout_sessions s
    WHERE s.id = workout_sets.session_id AND s.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete own sets" ON workout_sets
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM workout_sessions s
    WHERE s.id = workout_sets.session_id AND s.user_id = auth.uid()
  ));


-- ══════════════════════════════════════════════════════════════════════════
-- MEALS (meal containers)
-- ══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS meals (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  meal_type   TEXT NOT NULL,
  logged_at   TIMESTAMPTZ DEFAULT now() NOT NULL,
  raw_input   TEXT,
  notes       TEXT,
  created_at  TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_meals_user_date ON meals (user_id, logged_at DESC);

ALTER TABLE meals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own meals" ON meals
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own meals" ON meals
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own meals" ON meals
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can delete own meals" ON meals
  FOR DELETE TO authenticated USING (user_id = auth.uid());


-- ══════════════════════════════════════════════════════════════════════════
-- FOOD LOGS (individual food items within a meal)
-- ══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS food_logs (
  id                  UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  meal_id             UUID NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  food_name           TEXT NOT NULL,
  quantity            NUMERIC(8,2),
  unit                TEXT,
  calories            NUMERIC(8,2),
  protein_g           NUMERIC(8,2),
  carbs_g             NUMERIC(8,2),
  fat_g               NUMERIC(8,2),
  fibre_g             NUMERIC(8,2),
  is_estimated        BOOLEAN DEFAULT true,
  estimation_source   TEXT,
  notes               TEXT,
  created_at          TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_food_logs_meal ON food_logs (meal_id);

ALTER TABLE food_logs ENABLE ROW LEVEL SECURITY;

-- RLS via parent meal's user_id
CREATE POLICY "Users can read own food_logs" ON food_logs
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM meals m WHERE m.id = food_logs.meal_id AND m.user_id = auth.uid()
  ));

CREATE POLICY "Users can insert own food_logs" ON food_logs
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM meals m WHERE m.id = food_logs.meal_id AND m.user_id = auth.uid()
  ));

CREATE POLICY "Users can update own food_logs" ON food_logs
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM meals m WHERE m.id = food_logs.meal_id AND m.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM meals m WHERE m.id = food_logs.meal_id AND m.user_id = auth.uid()
  ));

CREATE POLICY "Users can delete own food_logs" ON food_logs
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM meals m WHERE m.id = food_logs.meal_id AND m.user_id = auth.uid()
  ));


-- ══════════════════════════════════════════════════════════════════════════
-- BODY METRICS (extensible key-value measurements)
-- ══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS body_metrics (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  metric_type  TEXT NOT NULL DEFAULT 'weight_kg',
  value        NUMERIC(8,2) NOT NULL,
  measured_at  TIMESTAMPTZ DEFAULT now() NOT NULL,
  notes        TEXT,
  created_at   TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_body_metrics_user ON body_metrics (user_id, metric_type, measured_at DESC);

ALTER TABLE body_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own body_metrics" ON body_metrics
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users can insert own body_metrics" ON body_metrics
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can update own body_metrics" ON body_metrics
  FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "Users can delete own body_metrics" ON body_metrics
  FOR DELETE TO authenticated USING (user_id = auth.uid());
