-- =============================================================================
-- depots.grant_reward(p_depot_id, p_amount)
-- Depends on: depots.can_manage_depot, users.is_superuser_session,
--             depots.depots, depots.transactions
-- -----------------------------------------------------------------------------
-- A manager of the depot's space (space admin, platform admin) credits (or,
-- with a negative amount, debits) virtual cash to a depot. Logged as a
-- 'movement' in the ledger; the ledger trigger updates depots.cash, holdings
-- and values. SECURITY DEFINER because clients cannot write the ledger; the
-- check below is the gate.
-- =============================================================================

CREATE OR REPLACE FUNCTION depots.grant_reward(p_depot_id bigint, p_amount int)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT (depots.can_manage_depot(p_depot_id) OR users.is_superuser_session()) THEN
    RAISE EXCEPTION 'Unauthorized: you do not manage this depot''s space' USING ERRCODE = '42501';
  END IF;

  IF p_amount IS NULL OR p_amount = 0 THEN
    RAISE EXCEPTION 'Amount must not be zero' USING ERRCODE = '22023';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM depots.depots d WHERE d.id = p_depot_id) THEN
    RAISE EXCEPTION 'Depot with id % not found', p_depot_id;
  END IF;

  INSERT INTO depots.transactions (depot_id, user_id, asset_id, amount, price, commission, type)
  VALUES (p_depot_id, auth.uid(), NULL, p_amount, NULL, 0, 'movement');
END;
$$;
