-- =============================================================================
-- depots.trade_scenario(p_run_id, p_side, p_virtual_amount, p_units)
-- Depends on: depots.record_scenario_trade, auth.uid()
-- -----------------------------------------------------------------------------
-- Client RPC: buy (by virtual EUR amount, NULL = all cash) or sell (by units,
-- NULL = all) in an own running run (paused is fine), at the current day's close.
-- Returns the fill as jsonb. See record_scenario_trade for the errors.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.trade_scenario(
  p_run_id         bigint,
  p_side           text,
  p_virtual_amount numeric DEFAULT NULL,
  p_units          numeric DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT depots.record_scenario_trade(auth.uid(), p_run_id, p_side, p_virtual_amount, p_units, now());
$$;
