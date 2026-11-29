-- =============================================================================
-- GRANTs targeting depots.transaction_expense (function)
-- -----------------------------------------------------------------------------
-- Ledger helper (invoker ledger functions).
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.transaction_expense(depots.transactiontype, numeric, numeric) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depots.transaction_expense(depots.transactiontype, numeric, numeric) TO authenticated, service_worker;
