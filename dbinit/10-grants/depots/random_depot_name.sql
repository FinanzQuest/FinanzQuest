-- =============================================================================
-- GRANTs targeting depots.random_depot_name (function)
-- -----------------------------------------------------------------------------
-- Column default of depots.depots.name (evaluated with the inserter's rights;
-- auth_admin: the GoTrue fork inserts depots).
-- No PUBLIC EXECUTE (10-grants/function_execute_defaults.sql).
-- =============================================================================

REVOKE EXECUTE ON FUNCTION depots.random_depot_name() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION depots.random_depot_name() TO authenticated, service_worker, auth_admin;
