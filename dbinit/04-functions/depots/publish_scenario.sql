-- =============================================================================
-- depots.publish_scenario(p_scenario_id)
-- Depends on: depots.scenarios, scenario_days, scenario_rules, api.asset_prices,
--             users.has_role
-- -----------------------------------------------------------------------------
-- Admin RPC. Validates a draft (>= 20 price rows in the date range, rules
-- inside the range), snapshots the daily closes into depots.scenario_days and
-- sets status = 'published'. Returns the number of days. Errors: 42501 not an
-- admin, 22023 unknown / not a draft / invalid.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.publish_scenario(p_scenario_id bigint)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_sc depots.scenarios%ROWTYPE;
  v_n  integer;
BEGIN
  IF NOT users.has_role('admin') THEN
    RAISE EXCEPTION 'admin only' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_sc FROM depots.scenarios WHERE id = p_scenario_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'unknown scenario %', p_scenario_id USING ERRCODE = '22023';
  END IF;
  IF v_sc.status <> 'draft' THEN
    RAISE EXCEPTION 'scenario % is already %', p_scenario_id, v_sc.status USING ERRCODE = '22023';
  END IF;

  SELECT count(*) INTO v_n
  FROM api.asset_prices
  WHERE asset_id = v_sc.asset_id
    AND tstamp BETWEEN v_sc.start_date AND v_sc.end_date
    AND close IS NOT NULL AND close > 0;
  IF v_n < 20 THEN
    RAISE EXCEPTION 'only % price rows for asset % between % and % (need at least 20)',
      v_n, v_sc.asset_id, v_sc.start_date, v_sc.end_date USING ERRCODE = '22023';
  END IF;

  IF EXISTS (
    SELECT 1 FROM depots.scenario_rules r
    WHERE r.scenario_id = p_scenario_id
      AND (r.from_date < v_sc.start_date OR r.to_date > v_sc.end_date)
  ) THEN
    RAISE EXCEPTION 'a rule lies outside % .. %', v_sc.start_date, v_sc.end_date USING ERRCODE = '22023';
  END IF;

  DELETE FROM depots.scenario_days WHERE scenario_id = p_scenario_id;
  INSERT INTO depots.scenario_days (scenario_id, day_index, tstamp, close)
  SELECT p_scenario_id,
         (row_number() OVER (ORDER BY tstamp) - 1)::integer,
         tstamp,
         close::numeric
  FROM api.asset_prices
  WHERE asset_id = v_sc.asset_id
    AND tstamp BETWEEN v_sc.start_date AND v_sc.end_date
    AND close IS NOT NULL AND close > 0;

  UPDATE depots.scenarios
  SET status = 'published', published_at = now()
  WHERE id = p_scenario_id;

  RETURN v_n;
END;
$$;
