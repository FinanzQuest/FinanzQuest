-- =============================================================================
-- depots.record_scenario_trade(p_user_id, p_run_id, p_side, p_virtual_amount, p_units, p_at)
-- Depends on: depots.scenario_runs, scenario_days, scenario_trades,
--             depots.scenario_run_day
-- -----------------------------------------------------------------------------
-- Internal worker behind depots.trade_scenario. No EXECUTE for clients.
-- Locks the run (FOR UPDATE). Fills at the close of the current day (also
-- while paused), no commission, fractional units.
-- * buy: p_virtual_amount in virtual EUR (NULL = all cash), p_units must be NULL.
-- * sell: p_units (NULL = all units), p_virtual_amount must be NULL.
-- Errors: not logged in / foreign run 42501; unknown run, side not buy|sell,
-- run not running or its clock at/past the last day, amount/units <= 0, more than the cash or the
-- units held, nothing to buy/sell -> 22023.
-- Returns jsonb {trade_id, day_index, side, units, price, amount,
-- virtual_cash, units_held}.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.record_scenario_trade(
  p_user_id        uuid,
  p_run_id         bigint,
  p_side           text,
  p_virtual_amount numeric,
  p_units          numeric,
  p_at             timestamptz
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_run    depots.scenario_runs%ROWTYPE;
  v_day    integer;
  v_price  numeric;
  v_units  numeric;
  v_amount numeric;
  v_id     bigint;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;
  IF p_side IS NULL OR p_side NOT IN ('buy', 'sell') THEN
    RAISE EXCEPTION 'Side must be buy or sell' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO v_run FROM depots.scenario_runs r WHERE r.id = p_run_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown run %', p_run_id USING ERRCODE = '22023';
  END IF;
  IF v_run.user_id <> p_user_id THEN
    RAISE EXCEPTION 'Run % belongs to another user', p_run_id USING ERRCODE = '42501';
  END IF;
  IF v_run.status <> 'running' THEN
    RAISE EXCEPTION 'Run % is not running', p_run_id USING ERRCODE = '22023';
  END IF;

  -- A paused run may trade (pausing is how users stop to think): the fill is
  -- the close of the day shown on screen. A clock at/past the last day rejects.
  v_day := depots.scenario_run_day(p_run_id, p_at);
  IF v_day >= (SELECT max(d.day_index) FROM depots.scenario_days d WHERE d.scenario_id = v_run.scenario_id) THEN
    -- (raising rolls this transaction back, so the run is marked finished by
    -- the next depots.get_scenario_state / finish_scenario_run call)
    RAISE EXCEPTION 'Run % reached its last day', p_run_id USING ERRCODE = '22023';
  END IF;
  SELECT d.close INTO v_price FROM depots.scenario_days d
  WHERE d.scenario_id = v_run.scenario_id AND d.day_index = v_day;

  IF p_side = 'buy' THEN
    IF p_units IS NOT NULL THEN
      RAISE EXCEPTION 'A buy takes an amount, not units' USING ERRCODE = '22023';
    END IF;
    v_amount := COALESCE(p_virtual_amount, v_run.virtual_cash);
    IF v_amount <= 0 THEN
      RAISE EXCEPTION 'Nothing to buy' USING ERRCODE = '22023';
    END IF;
    IF v_amount > v_run.virtual_cash THEN
      RAISE EXCEPTION 'Not enough virtual cash' USING ERRCODE = '22023';
    END IF;
    v_units := v_amount / v_price;
    UPDATE depots.scenario_runs r
    SET virtual_cash = r.virtual_cash - v_amount, units = r.units + v_units
    WHERE r.id = p_run_id RETURNING * INTO v_run;
  ELSE
    IF p_virtual_amount IS NOT NULL THEN
      RAISE EXCEPTION 'A sell takes units, not an amount' USING ERRCODE = '22023';
    END IF;
    v_units := COALESCE(p_units, v_run.units);
    IF v_units <= 0 THEN
      RAISE EXCEPTION 'Nothing to sell' USING ERRCODE = '22023';
    END IF;
    IF v_units > v_run.units THEN
      RAISE EXCEPTION 'Not enough units' USING ERRCODE = '22023';
    END IF;
    v_amount := v_units * v_price;
    UPDATE depots.scenario_runs r
    SET virtual_cash = r.virtual_cash + v_amount, units = r.units - v_units
    WHERE r.id = p_run_id RETURNING * INTO v_run;
  END IF;

  INSERT INTO depots.scenario_trades (run_id, day_index, side, units, price, created_at)
  VALUES (p_run_id, v_day, p_side, v_units, v_price, p_at)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('trade_id', v_id, 'day_index', v_day, 'side', p_side, 'units', v_units,
                            'price', v_price, 'amount', v_amount,
                            'virtual_cash', v_run.virtual_cash, 'units_held', v_run.units);
END;
$$;
