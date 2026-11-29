-- =============================================================================
-- depots.get_scenario_result(p_run_id)
-- Depends on: depots.read_scenario_result, auth.uid()
-- -----------------------------------------------------------------------------
-- Client RPC: result screen data of an own finished run (final value, return,
-- buy-and-hold benchmark, per-rule feedback, value series, rewards).
-- See read_scenario_result.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.get_scenario_result(p_run_id bigint)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT depots.read_scenario_result(auth.uid(), p_run_id);
$$;
