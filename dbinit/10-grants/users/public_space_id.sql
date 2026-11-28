-- =============================================================================
-- GRANTs targeting users.public_space_id (function)
-- -----------------------------------------------------------------------------
-- Not secret, and the column default of depots.depots.space_id: every role
-- that may insert a depot needs it (authenticated, service_worker, auth_admin). No PUBLIC
-- EXECUTE (10-grants/function_execute_defaults.sql); anon never inserts.
-- =============================================================================

REVOKE EXECUTE ON FUNCTION users.public_space_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION users.public_space_id() TO authenticated, service_worker, auth_admin;
