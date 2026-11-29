-- =============================================================================
-- depots.start_scenario_run(p_scenario_id)
-- Depends on: depots.record_scenario_start, auth.uid()
-- -----------------------------------------------------------------------------
-- Client RPC: starts a run of a published scenario, or returns the caller's
-- running run of it. Returns the run id. Errors: 22023 unknown scenario,
-- 42501 not logged in, 54000 more than 20 starts today (Berlin).
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.start_scenario_run(p_scenario_id bigint)
RETURNS bigint
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT depots.record_scenario_start(auth.uid(), p_scenario_id, now());
$$;
