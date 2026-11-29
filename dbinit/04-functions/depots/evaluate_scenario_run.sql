-- =============================================================================
-- depots.evaluate_scenario_run(p_run_id)
-- Depends on: depots.scenarios, scenario_days, scenario_rules, scenario_runs,
--             scenario_trades
-- -----------------------------------------------------------------------------
-- Pure evaluation of a run over the WHOLE scenario (all days; call it only for
-- a run that reached the end). Internal helper: takes any run id, so no EXECUTE
-- for clients. NULL for an unknown run.
-- * Daily series (window functions over the trades): cash, units, EOD value
--   cash + units x close, exposure units x close / value. Trades fill at the
--   close of their day, so they are part of that day's EOD state.
-- * Benchmark: virtual_start_cash fully invested at the day-0 close, held.
-- * Rule compliance (0..1), window = from_date..to_date by scenario_days.tstamp:
--     exposure_band  share of window days with exposure in [min,max]
--                    (no day in the window -> 1)
--     net_buy        1 if net buy value in the window (buys - sells, incl. the
--                    day-0 start_exposure buy) >= min_value x portfolio value at
--                    the end of the day before the window (start cash if none)
--     no_sell        1 if no sell in the window
--   A rule counts as passed (feedback_ok) at compliance >= 0.8.
-- * strategy_score = sum(weight x compliance) / sum(weight); 0 without rules.
-- Returns jsonb {run_id, scenario_id, start_cash, final_value, return,
--   benchmark_final_value, benchmark_return, strategy_score,
--   rules [{rule_id, kind, from_date, to_date, weight, compliance, passed,
--   feedback}], series [{day_index, tstamp, close, value, benchmark}]}.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.evaluate_scenario_run(p_run_id bigint)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH run AS (
    SELECT r.id AS run_id, r.scenario_id, s.virtual_start_cash AS start_cash
    FROM depots.scenario_runs r
    JOIN depots.scenarios s ON s.id = r.scenario_id
    WHERE r.id = p_run_id
  ), tr AS (
    SELECT t.day_index,
           sum(CASE WHEN t.side = 'buy' THEN t.units * t.price ELSE -(t.units * t.price) END) AS net_buy_value,
           sum(CASE WHEN t.side = 'buy' THEN t.units ELSE -t.units END)                       AS net_units,
           bool_or(t.side = 'sell')                                                           AS sold
    FROM depots.scenario_trades t
    WHERE t.run_id = p_run_id
    GROUP BY t.day_index
  ), cum AS (
    SELECT d.day_index, d.tstamp, d.close, run.start_cash,
           run.start_cash - COALESCE(sum(tr.net_buy_value) OVER w, 0) AS cash,
           COALESCE(sum(tr.net_units) OVER w, 0)                      AS units,
           first_value(d.close) OVER w                                AS close0
    FROM run
    JOIN depots.scenario_days d ON d.scenario_id = run.scenario_id
    LEFT JOIN tr ON tr.day_index = d.day_index
    WINDOW w AS (ORDER BY d.day_index)
  ), series AS (
    SELECT c.day_index, c.tstamp, c.close, c.start_cash, c.cash, c.units,
           c.cash + c.units * c.close        AS value,
           c.start_cash / c.close0 * c.close AS benchmark
    FROM cum c
  ), rules AS (
    SELECT ru.id, ru.kind, ru.from_date, ru.to_date, ru.weight, ru.feedback_ok, ru.feedback_fail,
           CASE ru.kind
             WHEN 'exposure_band' THEN COALESCE((
               SELECT avg(CASE WHEN se.value > 0
                                AND se.units * se.close / se.value BETWEEN ru.min_value AND ru.max_value
                               THEN 1 ELSE 0 END)
               FROM series se WHERE se.tstamp BETWEEN ru.from_date AND ru.to_date), 1)
             WHEN 'net_buy' THEN CASE WHEN (
               SELECT COALESCE(sum(tr.net_buy_value), 0)
               FROM tr JOIN series se ON se.day_index = tr.day_index
               WHERE se.tstamp BETWEEN ru.from_date AND ru.to_date)
               >= ru.min_value * COALESCE((
                    SELECT se.value FROM series se WHERE se.tstamp < ru.from_date
                    ORDER BY se.tstamp DESC LIMIT 1), (SELECT start_cash FROM run))
               THEN 1 ELSE 0 END
             ELSE CASE WHEN EXISTS (
               SELECT 1 FROM tr JOIN series se ON se.day_index = tr.day_index
               WHERE tr.sold AND se.tstamp BETWEEN ru.from_date AND ru.to_date)
               THEN 0 ELSE 1 END
           END::numeric AS compliance
    FROM run JOIN depots.scenario_rules ru ON ru.scenario_id = run.scenario_id
  ), last_day AS (
    SELECT * FROM series ORDER BY day_index DESC LIMIT 1
  )
  SELECT jsonb_build_object(
    'run_id', run.run_id,
    'scenario_id', run.scenario_id,
    'start_cash', run.start_cash,
    'final_value', ld.value,
    'return', ld.value / run.start_cash - 1,
    'benchmark_final_value', ld.benchmark,
    'benchmark_return', ld.benchmark / run.start_cash - 1,
    'strategy_score', COALESCE((SELECT sum(r.weight * r.compliance) / sum(r.weight) FROM rules r), 0),
    'rules', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
               'rule_id', r.id, 'kind', r.kind, 'from_date', r.from_date, 'to_date', r.to_date,
               'weight', r.weight, 'compliance', r.compliance, 'passed', r.compliance >= 0.8,
               'feedback', CASE WHEN r.compliance >= 0.8 THEN r.feedback_ok ELSE r.feedback_fail END)
             ORDER BY r.id)
      FROM rules r), '[]'::jsonb),
    'series', (SELECT jsonb_agg(jsonb_build_object(
                        'day_index', se.day_index, 'tstamp', se.tstamp, 'close', se.close,
                        'value', se.value, 'benchmark', se.benchmark) ORDER BY se.day_index)
               FROM series se))
  FROM run, last_day ld;
$$;
