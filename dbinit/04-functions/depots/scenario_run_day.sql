-- =============================================================================
-- depots.scenario_run_day(p_run_id, p_at)
-- Depends on: depots.scenario_runs, depots.scenario_days
-- -----------------------------------------------------------------------------
-- Server clock of a run: the current day index at time p_at.
--   LEAST(last_day, floor((elapsed_seconds + seconds since resumed_at) / seconds_per_day))
-- resumed_at NULL means paused (frozen at elapsed_seconds). p_at before
-- resumed_at counts as 0 seconds. NULL for an unknown run. Internal helper:
-- no EXECUTE for clients.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.scenario_run_day(p_run_id bigint, p_at timestamptz)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT LEAST(
           (SELECT max(d.day_index) FROM depots.scenario_days d WHERE d.scenario_id = r.scenario_id),
           floor((r.elapsed_seconds
                  + GREATEST(COALESCE(extract(epoch FROM p_at - r.resumed_at), 0), 0))
                 / r.seconds_per_day)::integer)
  FROM depots.scenario_runs r
  WHERE r.id = p_run_id;
$$;
