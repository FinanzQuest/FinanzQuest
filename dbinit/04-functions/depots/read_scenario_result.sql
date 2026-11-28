-- =============================================================================
-- depots.read_scenario_result(p_user_id, p_run_id)
-- Depends on: depots.scenario_runs, scenario_rewards, depots.evaluate_scenario_run
-- -----------------------------------------------------------------------------
-- Internal worker behind depots.get_scenario_result. No EXECUTE for clients.
-- Not logged in / foreign run -> 42501; unknown run or run not finished
-- (running, abandoned) -> 22023. Read-only (STABLE). Returns the evaluation
-- (see evaluate_scenario_run: final value, return, buy-and-hold benchmark,
-- strategy_score, per-rule feedback, user vs benchmark series) plus
-- rewards [{kind, virtual_amount, run_id, depot_id, paid_at}] of the user for
-- this scenario (pending ones have paid_at NULL).
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.read_scenario_result(p_user_id uuid, p_run_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_run depots.scenario_runs%ROWTYPE;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_run FROM depots.scenario_runs r WHERE r.id = p_run_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown run %', p_run_id USING ERRCODE = '22023';
  END IF;
  IF v_run.user_id <> p_user_id THEN
    RAISE EXCEPTION 'Run % belongs to another user', p_run_id USING ERRCODE = '42501';
  END IF;
  IF v_run.status <> 'finished' THEN
    RAISE EXCEPTION 'Run % is not finished', p_run_id USING ERRCODE = '22023';
  END IF;

  RETURN depots.evaluate_scenario_run(p_run_id) || jsonb_build_object(
    'rewards', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('kind', w.kind, 'virtual_amount', w.virtual_amount,
                                          'run_id', w.run_id, 'depot_id', w.depot_id, 'paid_at', w.paid_at)
                       ORDER BY w.kind)
      FROM depots.scenario_rewards w
      WHERE w.user_id = p_user_id AND w.scenario_id = v_run.scenario_id), '[]'::jsonb));
END;
$$;
