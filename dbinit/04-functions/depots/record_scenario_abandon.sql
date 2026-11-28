-- =============================================================================
-- depots.record_scenario_abandon(p_user_id, p_run_id, p_at)
-- Depends on: depots.scenario_runs
-- -----------------------------------------------------------------------------
-- Internal worker behind depots.abandon_scenario_run. No EXECUTE for clients.
-- Ends an own running run (status 'abandoned', clock frozen). Not logged in /
-- foreign run -> 42501; unknown or not running run -> 22023.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.record_scenario_abandon(
  p_user_id uuid,
  p_run_id  bigint,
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
  UPDATE depots.scenario_runs r
  SET status = 'abandoned', finished_at = p_at,
      elapsed_seconds = r.elapsed_seconds + GREATEST(COALESCE(extract(epoch FROM p_at - r.resumed_at), 0), 0),
      resumed_at = NULL
  WHERE r.id = p_run_id;
END;
$$;
