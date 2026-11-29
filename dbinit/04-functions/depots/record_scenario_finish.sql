-- =============================================================================
-- depots.record_scenario_finish(p_user_id, p_run_id, p_depot_id, p_at)
-- Depends on: depots.scenario_runs, scenarios, scenario_days, scenario_rewards,
--             depots.depots, depots.transactions, depots.scenario_run_day,
--             depots.evaluate_scenario_run
-- -----------------------------------------------------------------------------
-- Internal worker behind depots.finish_scenario_run (auth.uid(), now()). No
-- EXECUTE for clients; p_at lets tests control time. Locks the run (FOR UPDATE).
-- * Not logged in, foreign run, or a depot p_user_id is not a member -> 42501.
-- * Unknown run, abandoned run, or a running run whose clock has not reached
--   the last day -> 22023. A running run at the last day is finished here
--   (like the lazy finish in read_scenario_state); an already finished run may
--   be finished again (idempotent, can still pay pending rewards).
-- * Sets strategy_score (and final_value) from depots.evaluate_scenario_run.
-- * Rewards, each at most once per user/scenario/kind (PK + ON CONFLICT):
--     base  if return > scenarios.min_return (strict) and, when start_exposure
--           is 0, the user made at least one trade of their own (the automatic
--           day-0 start purchase does not count: doing nothing earns nothing)
--           (reward_virtual_cash)
--     bonus if strategy_score >= min_bonus_score (> 0) and the scenario has
--           at least one rule                            (bonus_virtual_cash)
-- * With p_depot_id every pending reward of the user (paid_at NULL, amount > 0)
--   is credited to that depot as one 'movement' transaction per reward (single
--   INSERT, ledger trigger runs once, like users.record_lesson_completion) and
--   marked paid. Without a depot rewards stay pending.
-- Returns jsonb {final_value, return, strategy_score, earned [{kind, amount}],
--   paid_amount, pending_amount}; earned = rewards newly earned by this call.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.record_scenario_finish(
  p_user_id  uuid,
  p_run_id   bigint,
  p_depot_id bigint,
  p_at       timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_run     depots.scenario_runs%ROWTYPE;
  v_sc      depots.scenarios%ROWTYPE;
  v_last    integer;
  v_eval    jsonb;
  v_return  numeric;
  v_score   numeric;
  v_earned  jsonb;
  v_paid    numeric := 0;
  v_pending numeric;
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
  IF p_depot_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM depots.depots d WHERE d.id = p_depot_id AND p_user_id = ANY (d.users)
  ) THEN
    RAISE EXCEPTION 'Not a member of depot %', p_depot_id USING ERRCODE = '42501';
  END IF;
  IF v_run.status = 'abandoned' THEN
    RAISE EXCEPTION 'Run % was abandoned', p_run_id USING ERRCODE = '22023';
  END IF;

  SELECT max(d.day_index) INTO v_last FROM depots.scenario_days d WHERE d.scenario_id = v_run.scenario_id;
  IF v_run.status = 'running' THEN
    IF depots.scenario_run_day(p_run_id, p_at) < v_last THEN
      RAISE EXCEPTION 'Run % has not reached its last day', p_run_id USING ERRCODE = '22023';
    END IF;
    UPDATE depots.scenario_runs r
    SET status = 'finished', finished_at = p_at, resumed_at = NULL,
        elapsed_seconds = r.elapsed_seconds
                          + GREATEST(COALESCE(extract(epoch FROM p_at - r.resumed_at), 0), 0)
    WHERE r.id = p_run_id;
  END IF;

  SELECT * INTO v_sc FROM depots.scenarios s WHERE s.id = v_run.scenario_id;
  v_eval   := depots.evaluate_scenario_run(p_run_id);
  v_return := (v_eval ->> 'return')::numeric;
  v_score  := (v_eval ->> 'strategy_score')::numeric;

  UPDATE depots.scenario_runs r
  SET final_value = (v_eval ->> 'final_value')::numeric, strategy_score = v_score
  WHERE r.id = p_run_id;

  WITH ins AS (
    INSERT INTO depots.scenario_rewards (user_id, scenario_id, kind, run_id, virtual_amount)
    SELECT p_user_id, v_sc.id, k.kind, p_run_id, k.amount
    FROM (VALUES ('base',  v_sc.reward_virtual_cash,
                   v_return > v_sc.min_return
                   AND (v_sc.start_exposure > 0
                        OR EXISTS (SELECT 1 FROM depots.scenario_trades t WHERE t.run_id = p_run_id))),
                 ('bonus', v_sc.bonus_virtual_cash,
                   v_score >= v_sc.min_bonus_score
                   AND EXISTS (SELECT 1 FROM depots.scenario_rules ru WHERE ru.scenario_id = v_sc.id))
          ) AS k(kind, amount, earned)
    WHERE k.earned
    ON CONFLICT (user_id, scenario_id, kind) DO NOTHING
    RETURNING kind, virtual_amount
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object('kind', i.kind, 'amount', i.virtual_amount) ORDER BY i.kind), '[]'::jsonb)
  INTO v_earned FROM ins i;

  IF p_depot_id IS NOT NULL THEN
    WITH pending AS MATERIALIZED (
      SELECT w.scenario_id, w.kind, w.virtual_amount,
             nextval(pg_catalog.pg_get_serial_sequence('depots.transactions', 'id')) AS tx_id
      FROM depots.scenario_rewards w
      WHERE w.user_id = p_user_id AND w.paid_at IS NULL AND w.virtual_amount > 0
      FOR UPDATE
    ), ledger AS (
      INSERT INTO depots.transactions (id, depot_id, user_id, asset_id, amount, price, commission, type)
      SELECT pe.tx_id, p_depot_id, p_user_id, NULL, pe.virtual_amount, NULL, 0, 'movement'
      FROM pending pe
      RETURNING 1
    ), paid AS (
      UPDATE depots.scenario_rewards w
      SET paid_at = p_at, depot_id = p_depot_id, transaction_id = pe.tx_id
      FROM pending pe
      WHERE w.user_id = p_user_id AND w.scenario_id = pe.scenario_id AND w.kind = pe.kind
      RETURNING pe.virtual_amount
    )
    -- (data-modifying CTEs always run, referenced or not)
    SELECT COALESCE(sum(pd.virtual_amount), 0) INTO v_paid FROM paid pd;
  END IF;

  SELECT COALESCE(sum(w.virtual_amount), 0) INTO v_pending
  FROM depots.scenario_rewards w
  WHERE w.user_id = p_user_id AND w.paid_at IS NULL AND w.virtual_amount > 0;

  RETURN jsonb_build_object(
    'final_value', (v_eval ->> 'final_value')::numeric, 'return', v_return, 'strategy_score', v_score,
    'earned', v_earned, 'paid_amount', v_paid, 'pending_amount', v_pending);
END;
$$;
