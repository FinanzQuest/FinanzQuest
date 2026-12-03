-- =============================================================================
-- depots.read_scenario_state(p_user_id, p_run_id, p_after_index, p_at)
-- Depends on: depots.scenario_runs, scenario_days, scenario_trades,
--             depots.scenario_run_day
-- -----------------------------------------------------------------------------
-- Internal worker behind depots.get_scenario_state. No EXECUTE for clients.
-- * Not logged in or run of another user -> 42501. Unknown run -> 22023.
-- * Locks the run. A running run that reached the last day is set to
--   'finished' here (lazily; final_value = cash + units x last close, clock
--   frozen, no payout).
-- * Returns jsonb {run, days, trades, events}; events are the scenario_events with
--   event_date <= the current day's date (all of them, not only new ones),
--   each with its translations ({"en": {title, body}}, German fallback).
--   (Formerly {run, days, trades}.) days holds only days with
--   p_after_index < day_index <= current day (NULL = from the start): the
--   future is never sent. trades lists all trades of the run. run.day_index is
--   the current day, run.next_day_in the seconds until the next one (NULL when
--   paused or at the end).
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.read_scenario_state(
  p_user_id     uuid,
  p_run_id      bigint,
  p_after_index integer,
  p_at          timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_run    depots.scenario_runs%ROWTYPE;
  v_last   integer;
  v_day    integer;
  v_close  numeric;
  v_next   numeric;
  v_days   jsonb;
  v_trades jsonb;
  v_events jsonb;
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

  SELECT max(d.day_index) INTO v_last FROM depots.scenario_days d WHERE d.scenario_id = v_run.scenario_id;

  IF v_run.status = 'running' THEN
    v_day := depots.scenario_run_day(p_run_id, p_at);
    IF v_day >= v_last THEN
      SELECT d.close INTO v_close FROM depots.scenario_days d
      WHERE d.scenario_id = v_run.scenario_id AND d.day_index = v_last;
      UPDATE depots.scenario_runs r
      SET status = 'finished', finished_at = p_at, resumed_at = NULL,
          elapsed_seconds = r.elapsed_seconds
                            + GREATEST(COALESCE(extract(epoch FROM p_at - r.resumed_at), 0), 0),
          final_value = r.virtual_cash + r.units * v_close
      WHERE r.id = p_run_id
      RETURNING * INTO v_run;
    END IF;
  ELSE
    -- finished/abandoned: the clock is frozen at its last reading
    v_day := LEAST(v_last, floor(v_run.elapsed_seconds / v_run.seconds_per_day)::integer);
  END IF;

  SELECT d.close INTO v_close FROM depots.scenario_days d
  WHERE d.scenario_id = v_run.scenario_id AND d.day_index = v_day;

  IF v_run.status = 'running' AND v_run.resumed_at IS NOT NULL AND v_day < v_last THEN
    v_next := (v_day + 1) * v_run.seconds_per_day - v_run.elapsed_seconds
              - GREATEST(extract(epoch FROM p_at - v_run.resumed_at), 0);
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('day_index', d.day_index, 'tstamp', d.tstamp, 'close', d.close)
                            ORDER BY d.day_index), '[]'::jsonb)
  INTO v_days
  FROM depots.scenario_days d
  WHERE d.scenario_id = v_run.scenario_id
    AND d.day_index > COALESCE(p_after_index, -1) AND d.day_index <= v_day;

  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', t.id, 'day_index', t.day_index, 'side', t.side,
                                               'units', t.units, 'price', t.price, 'created_at', t.created_at)
                            ORDER BY t.id), '[]'::jsonb)
  INTO v_trades
  FROM depots.scenario_trades t WHERE t.run_id = p_run_id;

  -- events up to the current day's date only (never future news)
  SELECT COALESCE(jsonb_agg(jsonb_build_object('id', e.id, 'event_date', e.event_date, 'title', e.title,
                                               'body', e.body, 'source_url', e.source_url, 'kind', e.kind,
                                               'translations', e.translations)
                            ORDER BY e.event_date, e.id), '[]'::jsonb)
  INTO v_events
  FROM depots.scenario_events e
  WHERE e.scenario_id = v_run.scenario_id
    AND e.event_date <= (SELECT d.tstamp FROM depots.scenario_days d
                         WHERE d.scenario_id = v_run.scenario_id AND d.day_index = v_day);

  RETURN jsonb_build_object(
    'run', jsonb_build_object(
      'id', v_run.id, 'scenario_id', v_run.scenario_id, 'status', v_run.status,
      'paused', v_run.status = 'running' AND v_run.resumed_at IS NULL,
      'day_index', v_day, 'last_day_index', v_last, 'seconds_per_day', v_run.seconds_per_day,
      'next_day_in', v_next, 'virtual_cash', v_run.virtual_cash, 'units', v_run.units,
      'close', v_close, 'portfolio_value', v_run.virtual_cash + v_run.units * v_close,
      'started_at', v_run.started_at, 'finished_at', v_run.finished_at,
      'final_value', v_run.final_value, 'server_time', p_at),
    'days', v_days,
    'trades', v_trades,
    'events', v_events);
END;
$$;
