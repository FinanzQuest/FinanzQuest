-- =============================================================================
-- depots.abandon_scenario_run(p_run_id)
-- Depends on: depots.record_scenario_abandon, auth.uid()
-- -----------------------------------------------------------------------------
-- Client RPC: gives up an own running run (a new one can be started after).
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.abandon_scenario_run(p_run_id bigint)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT depots.record_scenario_abandon(auth.uid(), p_run_id, now());
$$;
