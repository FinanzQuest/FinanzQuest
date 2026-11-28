-- =============================================================================
-- depots.get_scenario_state(p_run_id, p_after_index)
-- Depends on: depots.read_scenario_state, auth.uid()
-- -----------------------------------------------------------------------------
-- Client RPC (polled by the scenario player): jsonb {run, days, trades, events} for
-- an own run, days only up to the current one and after p_after_index. May set
-- a run that reached its end to 'finished'. See read_scenario_state.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.get_scenario_state(p_run_id bigint, p_after_index integer DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT depots.read_scenario_state(auth.uid(), p_run_id, p_after_index, now());
$$;
