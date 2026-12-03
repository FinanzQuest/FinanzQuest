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
-- this scenario (pending ones have paid_at NULL). Each rule additionally gets
-- translations {"en": {"feedback"}} (the translated feedback_ok or
-- feedback_fail matching "passed"; {} when there is none, German fallback).
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.read_scenario_result(p_user_id uuid, p_run_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_run  depots.scenario_runs%ROWTYPE;
  v_eval jsonb;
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

  v_eval := depots.evaluate_scenario_run(p_run_id);

  -- translated feedback per rule, chosen like evaluate_scenario_run's "feedback"
  v_eval := jsonb_set(v_eval, '{rules}', COALESCE((
    SELECT jsonb_agg(f || jsonb_build_object('translations',
             CASE WHEN COALESCE(tr.feedback, '') = '' THEN '{}'::jsonb
                  ELSE jsonb_build_object('en', jsonb_build_object('feedback', tr.feedback)) END)
           ORDER BY o)
    FROM jsonb_array_elements(v_eval -> 'rules') WITH ORDINALITY AS t(f, o)
    LEFT JOIN depots.scenario_rules ru ON ru.id = (f ->> 'rule_id')::bigint
    LEFT JOIN LATERAL (SELECT ru.translations -> 'en' ->> CASE WHEN (f ->> 'passed')::boolean
                                                         THEN 'feedback_ok' ELSE 'feedback_fail' END
                       AS feedback) tr ON true), '[]'::jsonb));

  RETURN v_eval || jsonb_build_object(
    'rewards', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('kind', w.kind, 'virtual_amount', w.virtual_amount,
                                          'run_id', w.run_id, 'depot_id', w.depot_id, 'paid_at', w.paid_at)
                       ORDER BY w.kind)
      FROM depots.scenario_rewards w
      WHERE w.user_id = p_user_id AND w.scenario_id = v_run.scenario_id), '[]'::jsonb));
END;
$$;
