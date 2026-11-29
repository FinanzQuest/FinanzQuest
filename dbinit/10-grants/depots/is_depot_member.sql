-- =============================================================================
-- GRANTs targeting depots.is_depot_member (function)
-- -----------------------------------------------------------------------------
-- Used in RLS policies of the depot tables (evaluated with the caller's rights).
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.is_depot_member(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depots.is_depot_member(bigint) TO authenticated;
