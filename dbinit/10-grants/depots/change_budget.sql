-- =============================================================================
-- GRANTs targeting depots.change_budget (function)
-- -----------------------------------------------------------------------------
-- Frontend RPC; the function checks the caller.
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.change_budget(bigint, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depots.change_budget(bigint, integer) TO authenticated;
