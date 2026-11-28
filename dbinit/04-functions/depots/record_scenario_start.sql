-- =============================================================================
-- depots.record_scenario_start(p_user_id, p_scenario_id, p_at)
-- Depends on: depots.scenarios, depots.scenario_days, depots.scenario_runs,
--             depots.scenario_trades, users.learner_stats
-- -----------------------------------------------------------------------------
-- Internal worker behind depots.start_scenario_run (auth.uid(), now()). No
-- EXECUTE for clients; p_at lets tests control time.
-- * Not logged in -> 42501. Unknown or unpublished scenario -> 22023.
-- * Takes the per-user learner_stats lock (like record_lesson_start), so two
--   parallel starts cannot create two runs.
-- * A running run of this user and scenario is returned unchanged.
-- * Otherwise at most 20 new runs per user and Europe/Berlin day -> 54000.
-- * New run: own virtual_start_cash, clock starts at p_at, start_exposure of
--   the cash is bought at the day-0 close (stored as a day-0 buy trade).
-- Returns the run id.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.record_scenario_start(
  p_user_id     uuid,
  p_scenario_id bigint,
  p_at          timestamptz
)
RETURNS bigint
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_sc     depots.scenarios%ROWTYPE;
  v_day    date := (p_at AT TIME ZONE 'Europe/Berlin')::date;
  v_close  numeric;
  v_spend  numeric;
  v_id     bigint;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_sc FROM depots.scenarios s WHERE s.id = p_scenario_id AND s.status = 'published';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown scenario %', p_scenario_id USING ERRCODE = '22023';
  END IF;

  INSERT INTO users.learner_stats (user_id) VALUES (p_user_id) ON CONFLICT (user_id) DO NOTHING;
  PERFORM 1 FROM users.learner_stats s WHERE s.user_id = p_user_id FOR UPDATE;

  SELECT r.id INTO v_id FROM depots.scenario_runs r
  WHERE r.user_id = p_user_id AND r.scenario_id = p_scenario_id AND r.status = 'running';
  IF FOUND THEN
    RETURN v_id;
  END IF;

  IF (SELECT count(*) FROM depots.scenario_runs r
      WHERE r.user_id = p_user_id AND (r.started_at AT TIME ZONE 'Europe/Berlin')::date = v_day) >= 20 THEN
    RAISE EXCEPTION 'Daily scenario limit reached' USING ERRCODE = '54000';
  END IF;

  SELECT d.close INTO v_close FROM depots.scenario_days d
  WHERE d.scenario_id = p_scenario_id AND d.day_index = 0;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Scenario % has no price days', p_scenario_id USING ERRCODE = '22023';
  END IF;

  v_spend := v_sc.virtual_start_cash * v_sc.start_exposure;
  INSERT INTO depots.scenario_runs (
    scenario_id, user_id, seconds_per_day, started_at, resumed_at, virtual_cash, units
  ) VALUES (
    p_scenario_id, p_user_id, v_sc.seconds_per_day, p_at, p_at,
    v_sc.virtual_start_cash - v_spend, v_spend / v_close
  ) RETURNING id INTO v_id;

  IF v_spend > 0 THEN
    INSERT INTO depots.scenario_trades (run_id, day_index, side, units, price, created_at)
    VALUES (v_id, 0, 'buy', v_spend / v_close, v_close, p_at);
  END IF;
  RETURN v_id;
END;
$$;
