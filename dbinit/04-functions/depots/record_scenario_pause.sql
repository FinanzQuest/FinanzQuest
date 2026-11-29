-- =============================================================================
-- depots.record_scenario_pause(p_user_id, p_run_id, p_paused, p_at)
-- Depends on: depots.scenario_runs
-- -----------------------------------------------------------------------------
-- Internal worker behind depots.set_scenario_paused. No EXECUTE for clients.
-- Pausing adds the time since resumed_at to elapsed_seconds and clears
-- resumed_at (the clock freezes); resuming sets resumed_at = p_at. Repeating
-- the current state changes nothing. Not logged in / foreign run -> 42501,
-- unknown or not running run, or clock at/past the last day -> 22023.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.record_scenario_pause(
  p_user_id uuid,
  p_run_id  bigint,
  p_paused  boolean,
  p_at      timestamptz
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_run depots.scenario_runs%ROWTYPE;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  IF p_paused IS NULL THEN
    RAISE EXCEPTION 'p_paused must not be null' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_run FROM depots.scenario_runs r WHERE r.id = p_run_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown run %', p_run_id USING ERRCODE = '22023';
  END IF;
  IF v_run.user_id <> p_user_id THEN
    RAISE EXCEPTION 'Run % belongs to another user', p_run_id USING ERRCODE = '42501';
  END IF;
  IF v_run.status <> 'running' THEN
    RAISE EXCEPTION 'Run % is not running', p_run_id USING ERRCODE = '22023';
  END IF;
  IF depots.scenario_run_day(p_run_id, p_at)
       >= (SELECT max(d.day_index) FROM depots.scenario_days d WHERE d.scenario_id = v_run.scenario_id) THEN
    -- (the rollback leaves marking the run finished to the next get_scenario_state)
    RAISE EXCEPTION 'Run % reached its last day', p_run_id USING ERRCODE = '22023';
  END IF;

  IF p_paused AND v_run.resumed_at IS NOT NULL THEN
    UPDATE depots.scenario_runs r
    SET elapsed_seconds = r.elapsed_seconds + GREATEST(extract(epoch FROM p_at - r.resumed_at), 0),
        resumed_at = NULL
    WHERE r.id = p_run_id;
  ELSIF NOT p_paused AND v_run.resumed_at IS NULL THEN
    UPDATE depots.scenario_runs r SET resumed_at = p_at WHERE r.id = p_run_id;
  END IF;
END;
$$;
