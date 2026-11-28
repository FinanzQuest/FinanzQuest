-- =============================================================================
-- GRANTs targeting depots.sp_to_per_month (function)
-- -----------------------------------------------------------------------------
-- Used by depots.savings_plans_budget_overview (security_invoker view).
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.sp_to_per_month(savingsperiod) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depots.sp_to_per_month(savingsperiod) TO authenticated;
