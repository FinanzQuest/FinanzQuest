-- =============================================================================
-- GRANTs targeting depots.sp_to_interval (function)
-- -----------------------------------------------------------------------------
-- Savings plan helper.
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.sp_to_interval(savingsperiod) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depots.sp_to_interval(savingsperiod) TO authenticated;
