-- =============================================================================
-- depots.finish_scenario_run(p_run_id, p_depot_id)
-- Depends on: depots.record_scenario_finish, auth.uid()
-- -----------------------------------------------------------------------------
-- Client RPC: finishes an own run that reached the last day, scores it and
-- pays earned/pending scenario rewards into p_depot_id (NULL = they stay
-- pending). Returns jsonb {final_value, return, strategy_score, earned,
-- paid_amount, pending_amount}. See record_scenario_finish for the errors.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.finish_scenario_run(p_run_id bigint, p_depot_id bigint DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT depots.record_scenario_finish(auth.uid(), p_run_id, p_depot_id, now());
$$;
