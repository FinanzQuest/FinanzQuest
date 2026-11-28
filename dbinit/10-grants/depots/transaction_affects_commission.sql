-- =============================================================================
-- GRANTs targeting depots.transaction_affects_commission (function)
-- -----------------------------------------------------------------------------
-- Ledger helper (invoker ledger functions).
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.transaction_affects_commission(depots.transactiontype) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depots.transaction_affects_commission(depots.transactiontype) TO authenticated, service_worker;
