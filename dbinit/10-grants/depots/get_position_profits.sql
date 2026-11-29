-- =============================================================================
-- GRANTs targeting depots.get_position_profits (function)
-- -----------------------------------------------------------------------------
-- Invoker function (RLS applies); also used by get_transactions_with_position.
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.get_position_profits(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depots.get_position_profits(bigint) TO authenticated;
