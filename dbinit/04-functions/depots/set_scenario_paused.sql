-- =============================================================================
-- depots.set_scenario_paused(p_run_id, p_paused)
-- Depends on: depots.record_scenario_pause, auth.uid()
-- -----------------------------------------------------------------------------
-- Client RPC: pause (true) or resume (false) an own running run. The clock is
-- server-side, so a paused run does not advance.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.set_scenario_paused(p_run_id bigint, p_paused boolean)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT depots.record_scenario_pause(auth.uid(), p_run_id, p_paused, now());
$$;
