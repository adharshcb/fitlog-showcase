-- Workout API v2: atomically resolve one active session per user and retain
-- the athlete's local workout date independently from its timestamp.

ALTER TABLE workout_sessions ADD COLUMN IF NOT EXISTS workout_date DATE;

UPDATE workout_sessions
SET workout_date = (started_at AT TIME ZONE 'UTC')::date
WHERE workout_date IS NULL;

ALTER TABLE workout_sessions
  ALTER COLUMN workout_date SET DEFAULT CURRENT_DATE,
  ALTER COLUMN workout_date SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_sessions_user_active
  ON workout_sessions (user_id, started_at DESC)
  WHERE ended_at IS NULL;

CREATE OR REPLACE FUNCTION public.get_or_create_active_workout_session(
  p_user_id UUID,
  p_workout_type TEXT DEFAULT NULL,
  p_workout_date DATE DEFAULT CURRENT_DATE,
  p_started_at TIMESTAMPTZ DEFAULT now(),
  p_notes TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  user_id UUID,
  workout_type TEXT,
  workout_date DATE,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ,
  was_created BOOLEAN
)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  active_session workout_sessions%ROWTYPE;
BEGIN
  -- Serialize only this athlete's session resolution. This prevents duplicate
  -- sessions without globally blocking unrelated athletes.
  PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  SELECT * INTO active_session
  FROM workout_sessions
  WHERE workout_sessions.user_id = p_user_id
    AND workout_sessions.ended_at IS NULL
  ORDER BY workout_sessions.started_at DESC
  LIMIT 1
  FOR UPDATE;

  IF FOUND THEN
    IF active_session.workout_date = p_workout_date
       AND (p_workout_type IS NULL OR COALESCE(active_session.workout_type, '') = p_workout_type) THEN
      RETURN QUERY SELECT active_session.id, active_session.user_id, active_session.workout_type,
        active_session.workout_date, active_session.started_at, active_session.ended_at,
        active_session.notes, active_session.created_at, false;
      RETURN;
    END IF;

    RAISE EXCEPTION 'SESSION_INCOMPATIBLE'
      USING ERRCODE = 'P0001',
            DETAIL = format('Active session %s is %s on %s.', active_session.id, active_session.workout_type, active_session.workout_date),
            HINT = 'End the active session or explicitly select a historical session.';
  END IF;

  INSERT INTO workout_sessions (user_id, workout_type, workout_date, started_at, notes)
  VALUES (p_user_id, p_workout_type, p_workout_date, p_started_at, p_notes)
  RETURNING * INTO active_session;

  RETURN QUERY SELECT active_session.id, active_session.user_id, active_session.workout_type,
    active_session.workout_date, active_session.started_at, active_session.ended_at,
    active_session.notes, active_session.created_at, true;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_or_create_active_workout_session(UUID, TEXT, DATE, TIMESTAMPTZ, TEXT) TO authenticated;
